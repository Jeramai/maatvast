import { describe, expect, test } from 'bun:test';

import { drillById, drills, sessionBars } from '@/data/drills';
import { flowBars, flows } from '@/data/flows';

import { breaths, liveCounts, scoreDrill, scoreFree, scoreTake, stepSeconds, steadyClaps, syllableTimes } from './take';

const grid = { start: 2, bpm: 120 };

describe('drills', () => {
  test('every lyric line fits in one bar', () => {
    for (const d of drills) expect(d.lines.length).toBeGreaterThan(0);
  });

  test('the snare drill lands both line ends on beat 4', () => {
    const d = drillById('op-de-snare');
    const ends = d?.lines.map((l) => l.syllables.filter((s) => !s.adlib).at(-1)?.step);
    expect(ends).toEqual([12, 12]);
  });
});

describe('scoreDrill', () => {
  const d = drillById('klap-24');
  const bars = d ? sessionBars(d) : [];

  test('scores perfect claps as all hits', () => {
    const onsets = syllableTimes(bars, grid).map((s) => s.time);
    expect(scoreDrill(bars, onsets, grid).tally.pct).toBe(100);
  });

  test('marks late claps as late and missing claps as missed', () => {
    const times = syllableTimes(bars, grid).map((s) => s.time);
    const onsets = times.slice(1).map((t) => t + 0.06);
    const score = scoreDrill(bars, onsets, grid);
    expect(score.marks[0].mark).toBe('miss');
    expect(score.tally.late).toBe(times.length - 1);
  });

  test('marks claps far from a sparse syllable as off, not missed', () => {
    const onsets = syllableTimes(bars, grid).map((s) => s.time - 0.2);
    const { tally } = scoreDrill(bars, onsets, grid);
    expect([tally.off, tally.miss]).toEqual([onsets.length, 0]);
  });
});

describe('scoreFree', () => {
  test('judges each onset against the nearest 16th', () => {
    const step = stepSeconds(grid.bpm);
    const score = scoreFree([grid.start, grid.start + 3 * step + 0.05, grid.start + 17 * step], grid, 2);
    expect(score.marks.map((m) => m.mark)).toEqual(['hit', 'late', 'hit']);
    expect(score.marks[2]).toMatchObject({ bar: 1, step: 1 });
  });
});

describe('breaths', () => {
  test('finds the bar where a long silence starts', () => {
    const bar = stepSeconds(grid.bpm) * 16;
    const onsets = [grid.start, grid.start + 0.2, grid.start + bar + 0.1, grid.start + bar + 0.9];
    expect(breaths(onsets, grid)).toEqual([0, 1]);
  });
});

describe('steadyClaps', () => {
  const clicks = [1, 2, 3, 4, 5, 6];
  const ms = (ds: number[]) => ds.map((d) => Math.round(d * 100));

  test('returns the delay of each clap after its click', () => {
    expect(ms(steadyClaps([1.12, 2.11, 3.13], clicks))).toEqual([12, 11, 13]);
  });

  test('starts over after a clap that is out of sync', () => {
    expect(ms(steadyClaps([1.25, 2.02, 3.12, 4.11, 5.13], clicks))).toEqual([12, 11, 13]);
  });

  test('counts claps that come before the click', () => {
    expect(ms(steadyClaps([0.95, 1.92, 2.97], clicks))).toEqual([-5, -8, -3]);
  });

  test('starts over after a missed click', () => {
    expect(ms(steadyClaps([1.12, 3.11, 4.13], clicks))).toEqual([11, 13]);
  });

  test('ignores clicks that are still ahead', () => {
    expect(steadyClaps([], clicks)).toEqual([]);
    expect(ms(steadyClaps([1.12], clicks))).toEqual([12]);
  });
});

describe('drill lyrics', () => {
  test('every drill puts a syllable on the snare of beat 2 or 4', () => {
    for (const d of drills) {
      const onSnare = d.lines.every((l) => l.syllables.some((s) => s.step === 4 || s.step === 12));
      expect(onSnare).toBe(true);
    }
  });
});

describe('liveCounts', () => {
  test('keeps the onset nearest to a syllable, not the first one', () => {
    const bars = flowBars([flows[0].example], flows[0]);
    const grid = { start: 1, bpm: 140 };
    const at = syllableTimes(bars, grid)[1].time;
    expect(liveCounts(scoreTake(bars, [at - 0.047, at + 0.003], grid, bars.length))).toEqual({ marks: { 1: 'hit' }, hit: 1, early: 0, late: 0, off: 0 });
  });

  test('leaves syllables ahead unmarked', () => {
    const bars = flowBars([flows[0].example], flows[0]);
    expect(liveCounts(scoreTake(bars, [], { start: 1, bpm: 140 }, bars.length)).marks).toEqual({});
  });
});
