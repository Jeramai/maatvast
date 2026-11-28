export type Mark = 'hit' | 'early' | 'late' | 'off' | 'miss';

export type Tally = { hit: number; early: number; late: number; off: number; miss: number; pct: number };

/** Hit within `tolerance`, early or late within `window`, off up to half a beat. */
export function timing(stepSeconds: number) {
  return { tolerance: Math.min(0.04, stepSeconds * 0.3), window: stepSeconds * 0.5, reach: stepSeconds * 2 };
}

/** How far each expected time looks for an onset: half the gap to its neighbours, between `min` and `max`. */
export function reaches(expected: number[], min: number, max: number): number[] {
  return expected.map((t, i) => {
    const gaps = [t - (expected[i - 1] ?? Number.NEGATIVE_INFINITY), (expected[i + 1] ?? Number.POSITIVE_INFINITY) - t];
    return Math.max(min, Math.min(max, ...gaps.map((g) => g / 2)));
  });
}

/** Pairs each expected time with the nearest unused onset inside its window; null means missed. */
export function matchOnsets(expected: number[], onsets: number[], window: number | number[]): (number | null)[] {
  const used = new Set<number>();
  return expected.map((t, i) => {
    const limit = typeof window === 'number' ? window : window[i];
    let best = -1;
    let bestDelta = Number.POSITIVE_INFINITY;
    onsets.forEach((o, j) => {
      const delta = o - t;
      if (used.has(j) || Math.abs(delta) > limit) return;
      if (Math.abs(delta) < Math.abs(bestDelta)) {
        best = j;
        bestDelta = delta;
      }
    });
    if (best < 0) return null;
    used.add(best);
    return bestDelta;
  });
}

export function markFor(delta: number | null, tolerance: number, window = Number.POSITIVE_INFINITY): Mark {
  if (delta === null) return 'miss';
  if (Math.abs(delta) <= tolerance) return 'hit';
  if (Math.abs(delta) > window) return 'off';
  return delta < 0 ? 'early' : 'late';
}

export function tally(marks: Mark[]): Tally {
  const t = { hit: 0, early: 0, late: 0, off: 0, miss: 0 };
  marks.forEach((m) => {
    t[m] += 1;
  });
  const pct = marks.length === 0 ? 0 : Math.round((t.hit / marks.length) * 100);
  return { ...t, pct };
}

/** Delta from each onset to the nearest 16th step, for free rapping without a fixed text. */
export function gridDeltas(onsets: number[], start: number, stepSeconds: number): number[] {
  return onsets
    .filter((o) => o >= start - stepSeconds / 2)
    .map((o) => {
      const steps = (o - start) / stepSeconds;
      return (steps - Math.round(steps)) * stepSeconds;
    });
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/** The beat (1-4) where late or early marks pile up, if one clearly stands out. */
export function weakestBeat(marks: { step: number; mark: Mark }[]): { beat: number; mark: 'early' | 'late' } | null {
  const counts = new Map<string, number>();
  marks.forEach(({ step, mark }) => {
    if (mark !== 'early' && mark !== 'late') return;
    const key = `${Math.floor(step / 4) + 1}:${mark}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  let bestKey = '';
  let bestCount = 0;
  counts.forEach((count, key) => {
    if (count > bestCount) {
      bestKey = key;
      bestCount = count;
    }
  });
  if (bestCount < 2) return null;
  const [beat, mark] = bestKey.split(':');
  return { beat: Number(beat), mark: mark as 'early' | 'late' };
}
