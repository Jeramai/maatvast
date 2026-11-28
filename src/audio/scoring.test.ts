import { describe, expect, test } from 'bun:test';

import { gridDeltas, markFor, matchOnsets, median, reaches, tally, timing, weakestBeat } from './scoring';

describe('matchOnsets', () => {
  test('pairs each syllable with its nearest onset only once', () => {
    const deltas = matchOnsets([1, 1.1, 1.2], [1.01, 1.095, 1.5], 0.05);
    expect(deltas[0]).toBeCloseTo(0.01);
    expect(deltas[1]).toBeCloseTo(-0.005);
    expect(deltas[2]).toBeNull();
  });
});

describe('markFor', () => {
  test('classifies a delta as hit, early, late or miss', () => {
    expect(markFor(0.02, 0.03)).toBe('hit');
    expect(markFor(-0.05, 0.03)).toBe('early');
    expect(markFor(0.05, 0.03)).toBe('late');
    expect(markFor(null, 0.03)).toBe('miss');
    expect(markFor(-0.2, 0.03, 0.08)).toBe('off');
    expect(markFor(0.2, 0.03, 0.08)).toBe('off');
  });
});

describe('timing', () => {
  test('caps the hit tolerance at 40 ms for slow tempos', () => {
    expect(timing(60 / 70 / 4).tolerance).toBe(0.04);
    expect(timing(60 / 160 / 4).tolerance).toBeCloseTo(0.028, 3);
  });
});

describe('tally', () => {
  test('gives the hit share as a whole percentage', () => {
    expect(tally(['hit', 'hit', 'late', 'miss'])).toEqual({ hit: 2, early: 0, late: 1, off: 0, miss: 1, pct: 50 });
  });
});

describe('gridDeltas', () => {
  test('measures each onset against the nearest 16th', () => {
    const step = 0.1;
    const deltas = gridDeltas([1.02, 1.19], 1, step);
    expect(deltas[0]).toBeCloseTo(0.02);
    expect(deltas[1]).toBeCloseTo(-0.01);
  });
});

describe('median', () => {
  test('returns the middle value and null for no values', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([])).toBeNull();
  });
});

describe('weakestBeat', () => {
  test('finds the beat where late syllables pile up', () => {
    const marks = [
      { step: 12, mark: 'late' as const },
      { step: 13, mark: 'late' as const },
      { step: 2, mark: 'early' as const },
    ];
    expect(weakestBeat(marks)).toEqual({ beat: 4, mark: 'late' });
  });
});

describe('reaches', () => {
  test('looks half way to each neighbour, between the limits', () => {
    expect(reaches([0, 1, 1.5], 0.05, 0.3)).toEqual([0.3, 0.25, 0.25]);
    expect(reaches([0, 1, 1.05], 0.05, 0.3).at(-1)).toBe(0.05);
    expect(reaches([0, 0.4, 1], 0.05, 0.3)).toEqual([0.2, 0.2, 0.3]);
  });
});
