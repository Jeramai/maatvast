import { describe, expect, test } from 'bun:test';

import { countSyllables, lastWord, splitLine, splitWord } from './syllables';

describe('countSyllables', () => {
  test('counts Dutch double vowels as one syllable', () => {
    expect(countSyllables('Koffie in de trein')).toBe(5);
    expect(countSyllables('de baas van de sfeer')).toBe(5);
  });

  test('splits a vowel pair that belongs to two syllables', () => {
    expect(countSyllables('mooie')).toBe(2);
  });
});

describe('splitWord', () => {
  test('cuts before one consonant and inside a cluster', () => {
    expect(splitWord('kijken')).toEqual(['kij', 'ken']);
    expect(splitWord('binnen')).toEqual(['bin', 'nen']);
    expect(splitWord('telefoon')).toEqual(['te', 'le', 'foon']);
    expect(splitWord('appels')).toEqual(['ap', 'pels']);
  });

  test('keeps ch together', () => {
    expect(splitWord('lachen')).toEqual(['la', 'chen']);
    expect(splitWord('achter')).toEqual(['ach', 'ter']);
  });
});

describe('splitLine', () => {
  test("counts a word without a vowel such as m'n as one syllable", () => {
    expect(splitLine("Koffie in m'n hand").map((p) => p.text)).toEqual(['Kof', 'fie', 'in', "m'n", 'hand']);
    expect(splitLine('ja ik').map((p) => p.wordEnd)).toEqual([true, true]);
  });
});

describe('lastWord', () => {
  test('ignores punctuation at the end of a line', () => {
    expect(lastWord('ik doe het weer!')).toBe('weer');
  });
});
