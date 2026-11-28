import { type Bar, scoredSyllables } from '@/data/lyrics';

import { gridDeltas, type Mark, markFor, matchOnsets, median, reaches, type Tally, tally, timing } from './scoring';

export type Grid = {
  /** Context time of the first scored bar, after the count-in. */
  start: number;
  bpm: number;
};

export type SyllableMark = { bar: number; step: number; mark: Mark; delta: number | null };

export type DrillScore = { marks: SyllableMark[]; tally: Tally };

export function stepSeconds(bpm: number): number {
  return 60 / bpm / 4;
}

export function syllableTimes(bars: Bar[], grid: Grid) {
  const step = stepSeconds(grid.bpm);
  return bars.flatMap((bar, b) =>
    scoredSyllables(bar).map((s) => ({ bar: b, step: s.step, time: grid.start + (b * 16 + s.step) * step })),
  );
}

export function scoreDrill(bars: Bar[], onsets: number[], grid: Grid): DrillScore {
  const { tolerance, window, reach } = timing(stepSeconds(grid.bpm));
  const expected = syllableTimes(bars, grid);
  const times = expected.map((e) => e.time);
  const deltas = matchOnsets(times, onsets, reaches(times, window, reach));
  const marks = expected.map((e, i) => ({ bar: e.bar, step: e.step, delta: deltas[i], mark: markFor(deltas[i], tolerance, window) }));
  return { marks, tally: tally(marks.map((m) => m.mark)) };
}

/** For free rapping: every onset is judged against the nearest 16th, so nothing counts as missed. */
export function scoreFree(onsets: number[], grid: Grid, bars: number): DrillScore {
  const step = stepSeconds(grid.bpm);
  const end = grid.start + bars * 16 * step;
  const inside = onsets.filter((o) => o < end + step / 2);
  const { tolerance } = timing(step);
  const deltas = gridDeltas(inside, grid.start, step);
  const kept = inside.filter((o) => o >= grid.start - step / 2);
  const marks = kept.map((o, i) => {
    const pos = Math.round((o - grid.start) / step);
    return { bar: Math.floor(pos / 16), step: ((pos % 16) + 16) % 16, delta: deltas[i], mark: markFor(deltas[i], tolerance) };
  });
  return { marks, tally: tally(marks.map((m) => m.mark)) };
}

/** Silences of at least `minGap` seconds between onsets, as the bar index the silence starts in. */
export function breaths(onsets: number[], grid: Grid, minGap = 0.4): number[] {
  const bar = stepSeconds(grid.bpm) * 16;
  const found: number[] = [];
  for (let i = 1; i < onsets.length; i++) {
    if (onsets[i] - onsets[i - 1] >= minGap) found.push(Math.floor((onsets[i - 1] - grid.start) / bar));
  }
  return found;
}

/** Delays of the latest claps in a row that agree within `spread`; a missed or stray click starts over. */
export function steadyClaps(onsets: number[], clicks: number[], spread = 0.08): number[] {
  const last = onsets.at(-1);
  if (last === undefined) return [];
  const heard = clicks.filter((c) => c <= last + 0.3);
  let run: number[] = [];
  matchOnsets(heard, onsets, 0.3).forEach((d) => {
    if (d === null) run = [];
    else if (run.length > 0 && Math.abs(d - (median(run) ?? d)) > spread) run = [d];
    else run = [...run, d];
  });
  return run;
}

export function scoreTake(lyrics: Bar[] | null, onsets: number[], grid: Grid, bars: number): DrillScore {
  return lyrics ? scoreDrill(lyrics, onsets, grid) : scoreFree(onsets, grid, bars);
}

export type LiveCounts = { marks: Record<number, Mark>; hit: number; early: number; late: number; off: number };

/** The counts shown during a take; syllables still ahead stay unmarked instead of missed. */
export function liveCounts(score: DrillScore): LiveCounts {
  const marks: Record<number, Mark> = {};
  score.marks.forEach((m, i) => {
    if (m.mark !== 'miss') marks[i] = m.mark;
  });
  return { marks, hit: score.tally.hit, early: score.tally.early, late: score.tally.late, off: score.tally.off };
}
