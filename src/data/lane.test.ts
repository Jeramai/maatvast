import { describe, expect, test } from 'bun:test';

import { accuracy, addOutcome, buildRound, LANE, type LaneWord, passed, tapOutcome } from './lane';
import { analyzeWord } from './words';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

describe('buildRound', () => {
  const words = buildRound(140, seeded(7));
  const step = 60 / 140 / 4;

  test('puts one word on every snare of the round', () => {
    expect(words).toHaveLength(LANE.bars * 2);
    expect(words.map((w) => Math.round(w.time / step) % 16)).toEqual(words.map((_, i) => (i % 2 === 0 ? 4 : 12)));
  });

  test('marks a word as rhyme only when it rhymes with its target', () => {
    words.forEach((w) => expect(w.rhyme).toBe(analyzeWord(w.word).key === analyzeWord(w.target).key));
  });

  test('mixes rhymes with other words and never repeats a word', () => {
    const rhymes = words.filter((w) => w.rhyme).length;
    expect(rhymes).toBeGreaterThan(8);
    expect(rhymes).toBeLessThan(24);
    expect(new Set(words.map((w) => w.word)).size).toBe(words.length);
  });

  test('keeps to short, common words', () => {
    words.forEach((w) => expect(w.word.length).toBeLessThanOrEqual(9));
  });

  test('changes the target halfway', () => {
    expect(words[0].target).not.toBe(words[words.length - 1].target);
  });

  test('leaves out words the player marked as no rhyme', () => {
    const blocked = new Set(words.filter((w) => w.rhyme).map((w) => w.word));
    const again = buildRound(140, seeded(7), () => blocked);
    again.filter((w) => w.rhyme).forEach((w) => expect(blocked.has(w.word)).toBe(false));
  });
});

const lane: LaneWord[] = [
  { word: 'dacht', target: 'nacht', rhyme: true, time: 1, lane: 0 },
  { word: 'boom', target: 'nacht', rhyme: false, time: 2, lane: 1 },
];

describe('tapOutcome', () => {
  test('scores a tap on a rhyme by its timing', () => {
    expect(tapOutcome(lane, [], 1.02)).toEqual({ index: 0, outcome: 'hit' });
    expect(tapOutcome(lane, [], 0.9)).toEqual({ index: 0, outcome: 'early' });
    expect(tapOutcome(lane, [], 1.1)).toEqual({ index: 0, outcome: 'late' });
  });

  test('calls a tap on a word that does not rhyme wrong', () => {
    expect(tapOutcome(lane, [], 2)).toEqual({ index: 1, outcome: 'wrong' });
  });

  test('ignores taps between words and on words already judged', () => {
    expect(tapOutcome(lane, [], 1.5)).toBeNull();
    expect(tapOutcome(lane, ['hit'], 1)).toBeNull();
  });
});

describe('passed', () => {
  test('misses a rhyme and lets other words go once they pass the line', () => {
    expect(passed(lane, [], 1.1)).toEqual([]);
    expect(passed(lane, [], 2.5)).toEqual([
      { index: 0, outcome: 'missed' },
      { index: 1, outcome: 'let' },
    ]);
  });
});

describe('addOutcome', () => {
  test('raises the multiplier every four in a row and resets on a mistake', () => {
    let score = { points: 0, combo: 0, best: 0 };
    for (let i = 0; i < 5; i++) score = addOutcome(score, 'hit');
    expect(score.points).toBe(600);
    score = addOutcome(score, 'wrong');
    expect(score).toEqual({ points: 600, combo: 0, best: 5 });
  });
});

describe('accuracy', () => {
  test('counts right calls out of judged words', () => {
    expect(accuracy(['hit', 'let', 'wrong', 'missed', undefined])).toBe(50);
    expect(accuracy([])).toBe(0);
  });
});
