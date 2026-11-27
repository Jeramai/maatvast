import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { audio, headphonesConnected, Session } from '@/audio/engine';
import { barSeconds } from '@/audio/synth';
import { blockedFor } from '@/data/blocks';
import { addOutcome, buildRound, LANE, type LaneWord, type Outcome, passed, type Score, tapOutcome } from '@/data/lane';
import { newWords } from '@/data/meanings';
import { getState, learnAdd, type Tempo, update } from '@/store/store';

export type LanePhase = 'ready' | 'running' | 'done';

const emptyScore: Score = { points: 0, combo: 0, best: 0 };

function feel(outcome: Outcome) {
  if (outcome === 'wrong') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  else if (outcome === 'hit' || outcome === 'early' || outcome === 'late') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function useLane(tempo: Tempo) {
  useKeepAwake();
  const [phase, setPhase] = useState<LanePhase>('ready');
  const [words, setWords] = useState<LaneWord[]>([]);
  const [done, setDone] = useState<(Outcome | undefined)[]>([]);
  const [score, setScore] = useState<Score>(emptyScore);
  const [last, setLast] = useState<{ outcome: Outcome; at: number } | null>(null);
  const [muted, setMuted] = useState(false);
  const [record, setRecord] = useState(false);
  const time = useSharedValue(-10);
  const session = useRef<Session | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const state = useRef({ words: [] as LaneWord[], done: [] as (Outcome | undefined)[], score: emptyScore });

  const apply = useCallback((list: { index: number; outcome: Outcome }[]) => {
    if (list.length === 0) return;
    const s = state.current;
    list.forEach(({ index, outcome }) => {
      s.done[index] = outcome;
      s.score = addOutcome(s.score, outcome);
    });
    const shown = list.at(-1);
    if (shown && shown.outcome !== 'let') setLast({ outcome: shown.outcome, at: Date.now() });
    setDone([...s.done]);
    setScore(s.score);
  }, []);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    session.current?.cancel();
    session.current = null;
  }, []);

  const end = useCallback(() => {
    stop();
    const points = state.current.score.points;
    const beaten = points > getState().laneBest;
    if (beaten) update({ laneBest: points });
    learnAdd(newWords(state.current.words.filter((_, i) => state.current.done[i] === 'missed').map((w) => w.word)));
    setRecord(beaten);
    setPhase('done');
  }, [stop]);

  const onTap = useCallback(
    (at: number) => {
      const s = session.current;
      if (!s) return;
      const hit = tapOutcome(state.current.words, state.current.done, at - s.start);
      if (!hit) return;
      feel(hit.outcome);
      apply([hit]);
    },
    [apply],
  );

  const start = useCallback(async () => {
    const { noRhyme, tapLatencyMs } = getState();
    const round = buildRound(tempo.bpm, Math.random, (target) => blockedFor(noRhyme, target));
    const silent = !(await headphonesConnected());
    state.current = { words: round, done: [], score: emptyScore };
    setWords(round);
    setDone([]);
    setScore(emptyScore);
    setLast(null);
    setMuted(silent);
    const s = new Session({
      backing: { beatId: tempo.beatId, bpm: tempo.bpm, tick: false, countIn: true, bars: LANE.bars, muted: silent },
      latency: (tapLatencyMs ?? 0) / 1000,
      listen: false,
      onOnset: onTap,
    });
    session.current = s;
    await s.begin();
    const from = audio().currentTime - s.start;
    const until = LANE.bars * barSeconds(tempo.bpm) + LANE.window;
    time.set(from);
    time.set(withTiming(until, { duration: (until - from) * 1000, easing: Easing.linear }));
    setPhase('running');
    timer.current = setInterval(() => {
      const now = audio().currentTime - s.start;
      apply(passed(state.current.words, state.current.done, now));
      if (now > until) end();
    }, 40);
  }, [apply, end, onTap, tempo.beatId, tempo.bpm, time]);

  const tap = useCallback((touchedAt?: number) => session.current?.tap(touchedAt), []);

  useEffect(() => stop, [stop]);

  return { phase, words, done, score, last, muted, record, time, start, tap, stop };
}
