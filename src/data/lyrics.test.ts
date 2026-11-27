import { describe, expect, test } from 'bun:test';

import { parseBar, scoredSyllables } from './lyrics';

describe('parseBar', () => {
  test('puts the last word of the verse line on the snare of beat 4', () => {
    const bar = parseBar("Ik kom bin-nen en ze kij-ken, ja ik doe het weer . (let's) (go!)");
    const weer = bar.syllables.find((s) => s.text === 'weer');
    expect(weer?.step).toBe(12);
    expect(bar.text).toBe('Ik kom binnen en ze kijken, ja ik doe het weer');
  });

  test('marks syllables inside a word as not ending the word', () => {
    const bar = parseBar('bin-nen');
    expect(bar.syllables.map((s) => s.wordEnd)).toEqual([false, true]);
  });

  test('skips rests and leaves ad-libs out of scoring', () => {
    const bar = parseBar('. . . . klap . . (yeah)');
    expect(bar.syllables[0].step).toBe(4);
    expect(scoredSyllables(bar)).toHaveLength(1);
  });

  test('rejects a bar longer than 16 steps', () => {
    expect(() => parseBar('a b c d e f g h i j k l m n o p q')).toThrow();
  });
});
