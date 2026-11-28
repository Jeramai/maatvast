import { useKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';

import { audio, type Backing, headphonesConnected, micAllowed, Session } from '@/audio/engine';
import { breathTip, rows, tipFor } from '@/audio/feedback';
import { breaths, type LiveCounts, liveCounts, scoreTake, stepSeconds } from '@/audio/take';
import { RUNGS } from '@/data/free';
import type { Bar } from '@/data/lyrics';
import { addTake, getState, type TakeKind, update } from '@/store/store';

export type RunConfig = {
  kind: TakeKind;
  refId: string;
  title: string;
  backing: Backing;
  /** Syllables to score against; null scores every onset against the grid. */
  lyrics: Bar[] | null;
  onSaved: (takeId: string) => void;
};

export type Phase = 'idle' | 'running' | 'saving' | 'denied' | 'noHeadphones';

/** The beat plays one bar past the last line, so a take does not cut off right after the last word. */
const OUTRO_BARS = 1;

function withOutro(b: Backing): Backing {
  return b.bars > 0 ? { ...b, bars: b.bars + OUTRO_BARS } : b;
}

const emptyLive: LiveCounts = { marks: {}, hit: 0, early: 0, late: 0, off: 0 };

export function useRun(config: RunConfig) {
  useKeepAwake();
  const [phase, setPhase] = useState<Phase>('idle');
  const [pos, setPos] = useState(-1);
  const [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState<LiveCounts>(emptyLive);
  const session = useRef<Session | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const clear = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const handleOnset = useCallback(() => {
    const s = session.current;
    if (!s || s.start === 0) return;
    const { lyrics, backing } = configRef.current;
    setLive(liveCounts(scoreTake(lyrics, s.onsets, { start: s.start, bpm: backing.bpm }, backing.bars)));
  }, []);

  const finish = useCallback(async () => {
    const s = session.current;
    if (!s) return;
    clear();
    session.current = null;
    setPhase('saving');
    const cfg = configRef.current;
    const result = await s.finish();
    const grid = { start: result.start, bpm: cfg.backing.bpm };
    const bars = cfg.backing.bars;
    const score = scoreTake(cfg.lyrics, result.onsets, grid, bars);
    const inside = result.onsets.filter((o) => o >= grid.start && o <= grid.start + bars * 16 * stepSeconds(grid.bpm));
    const silent = cfg.kind === 'breath' ? breaths(inside, grid).filter((b) => b < bars - 1) : [];
    const input = result.path === null && getState().quiet ? 'tap' : 'voice';
    const tip = breathTip(silent) ?? tipFor(score.marks, score.tally, input);
    const id = `${Date.now()}`;
    addTake({
      id,
      kind: cfg.kind,
      refId: cfg.refId,
      title: cfg.title,
      date: new Date().toISOString(),
      duration: result.duration,
      pct: score.tally.pct,
      hit: score.tally.hit,
      early: score.tally.early,
      late: score.tally.late,
      miss: score.tally.miss,
      off: score.tally.off,
      rows: rows(score.marks, bars),
      tip: tip.text,
      tipTone: tip.tone,
      breaths: silent,
      path: result.path,
      input,
      backing: withOutro(cfg.backing),
      backingAt: result.backingAt,
      speed: Math.round((inside.length / (bars * 4)) * 10) / 10,
    });
    if (cfg.kind === 'breath' && silent.length === 0 && inside.length >= bars * 4) {
      const rung = RUNGS.indexOf(bars);
      if (rung >= getState().breathRung) update({ breathRung: Math.min(RUNGS.length - 1, rung + 1) });
    }
    setPhase('idle');
    cfg.onSaved(id);
  }, [clear]);

  const start = useCallback(async (force = false) => {
    const { quiet, latencyMs, tapLatencyMs } = getState();
    if (quiet && !force && !(await headphonesConnected())) {
      setPhase('noHeadphones');
      return;
    }
    if (!quiet && !(await micAllowed())) {
      setPhase('denied');
      return;
    }
    const cfg = configRef.current;
    setLive(emptyLive);
    setPos(-1);
    setElapsed(0);
    const s = new Session({
      backing: withOutro(cfg.backing),
      latency: ((quiet ? tapLatencyMs : latencyMs) ?? 0) / 1000,
      fileName: quiet ? undefined : `take-${Date.now()}`,
      listen: !quiet,
      onOnset: handleOnset,
    });
    session.current = s;
    await s.begin();
    setPhase('running');
    const step = stepSeconds(cfg.backing.bpm);
    const began = audio().currentTime;
    timer.current = setInterval(() => {
      const now = audio().currentTime;
      setPos(Math.floor((now - s.start) / step));
      setElapsed(Math.floor(now - began));
      if (now > s.end + 0.3) finish();
    }, 30);
  }, [finish, handleOnset]);

  const tap = useCallback((touchedAt?: number) => session.current?.tap(touchedAt), []);

  const cancel = useCallback(async () => {
    clear();
    const s = session.current;
    session.current = null;
    setPhase('idle');
    await s?.cancel();
  }, [clear]);

  useEffect(
    () => () => {
      clear();
      session.current?.cancel();
    },
    [clear],
  );

  return { phase, pos, elapsed, live, start, finish, cancel, tap };
}
