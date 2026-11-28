import { useKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';

import { audio, type Backing, headphonesConnected, micAllowed, Session } from '@/audio/engine';
import { breathTip, rows, tipFor } from '@/audio/feedback';
import { type Mark, markFor, timing } from '@/audio/scoring';
import { breaths, scoreDrill, scoreFree, stepSeconds, syllableTimes } from '@/audio/take';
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

type Live = { marks: Record<number, Mark>; hit: number; early: number; late: number };

const emptyLive: Live = { marks: {}, hit: 0, early: 0, late: 0 };

function bump(live: Live, mark: Mark): Live {
  if (mark === 'miss') return live;
  return { ...live, [mark]: live[mark] + 1 };
}

export function useRun(config: RunConfig) {
  useKeepAwake();
  const [phase, setPhase] = useState<Phase>('idle');
  const [pos, setPos] = useState(-1);
  const [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState<Live>(emptyLive);
  const session = useRef<Session | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const expected = useRef<{ time: number }[]>([]);
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const clear = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const handleOnset = useCallback((time: number) => {
    const s = session.current;
    if (!s || s.start === 0) return;
    const step = stepSeconds(configRef.current.backing.bpm);
    const { tolerance, window } = timing(step);
    if (configRef.current.lyrics) {
      setLive((prev) => {
        let best = -1;
        let bestDelta = Number.POSITIVE_INFINITY;
        expected.current.forEach((e, i) => {
          const delta = time - e.time;
          if (prev.marks[i] || Math.abs(delta) > window) return;
          if (Math.abs(delta) < Math.abs(bestDelta)) {
            best = i;
            bestDelta = delta;
          }
        });
        if (best < 0) return prev;
        const mark = markFor(bestDelta, tolerance);
        return bump({ ...prev, marks: { ...prev.marks, [best]: mark } }, mark);
      });
      return;
    }
    if (time < s.start - step / 2 || time > s.end) return;
    const steps = (time - s.start) / step;
    const mark = markFor((steps - Math.round(steps)) * step, tolerance);
    setLive((prev) => bump(prev, mark));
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
    const score = cfg.lyrics ? scoreDrill(cfg.lyrics, result.onsets, grid) : scoreFree(result.onsets, grid, bars);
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
      rows: rows(score.marks, bars),
      tip: tip.text,
      tipTone: tip.tone,
      breaths: silent,
      path: result.path,
      input,
      backing: cfg.backing,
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
      backing: cfg.backing,
      latency: ((quiet ? tapLatencyMs : latencyMs) ?? 0) / 1000,
      fileName: quiet ? undefined : `take-${Date.now()}`,
      listen: !quiet,
      onOnset: handleOnset,
    });
    session.current = s;
    await s.begin();
    expected.current = cfg.lyrics ? syllableTimes(cfg.lyrics, { start: s.start, bpm: cfg.backing.bpm }) : [];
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
