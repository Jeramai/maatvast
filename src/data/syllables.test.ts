import { describe, expect, test } from 'bun:test';

import { countSyllables, lastWord } from './syllables';

describe('countSyllables', () => {
  test('counts Dutch double vowels as one syllable', () => {
    expect(countSyllables('Koffie in de trein')).toBe(5);
    expect(countSyllables('de baas van de sfeer')).toBe(5);
  });

  test('splits a vowel pair that belongs to two syllables', () => {
    expect(countSyllables('mooie')).toBe(2);
  });
});

describe('lastWord', () => {
  test('ignores punctuation at the end of a line', () => {
    expect(lastWord('ik doe het weer!')).toBe('weer');
  });
});
