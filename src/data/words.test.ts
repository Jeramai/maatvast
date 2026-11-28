import { describe, expect, test } from 'bun:test';

import { analyzeWord, findRhymes, judge, sprintWord } from './words';

describe('findRhymes', () => {
  test('lists common perfect rhymes first', () => {
    expect(findRhymes('nacht').perfect.slice(0, 3)).toEqual(['dacht', 'wacht', 'acht']);
  });

  test('leaves out compounds of the word itself', () => {
    expect(findRhymes('keer').perfect).not.toContain('verkeer');
  });

  test('lists a compound only when its last part is not listed yet', () => {
    const list = findRhymes('probleem').perfect;
    expect(list).toContain('systeem');
    expect(list).not.toContain('immuunsysteem');
  });

  test('finds rhymes over two syllables for a phrase', () => {
    expect(findRhymes('mijn geld').double).toContain('twijfelt');
  });

  test('leaves out words the player marked as no rhyme', () => {
    expect(findRhymes('blik', 80, new Set(['dik'])).perfect).not.toContain('dik');
    expect(judge('blik', 'dik', [], new Set(['dik']))).toBe('miss');
  });

  test('finds words with the same vowels', () => {
    expect(findRhymes('lopen').vowel.slice(0, 5)).toContain('komen');
  });
});

describe('judge', () => {
  test('accepts a rhyme and rejects the rest', () => {
    expect(judge('nacht', 'kracht', [])).toBe('rhyme');
    expect(judge('nacht', 'kracht', ['kracht'])).toBe('used');
    expect(judge('nacht', 'dag', [])).toBe('miss');
    expect(judge('nacht', 'xqacht', [])).toBe('unknown');
    expect(judge('nacht', 'middernacht', [])).toBe('same');
    expect(judge('blik', 'ik', [])).toBe('rhyme');
  });

  test('accepts a near rhyme with one sound different', () => {
    expect(judge('jongen', 'dronken', [])).toBe('near');
    expect(judge('jongen', 'zonder', [])).toBe('miss');
    expect(judge('jongen', 'wonen', [])).toBe('miss');
  });

  test('accepts the same full last syllable when the stress differs', () => {
    expect(judge('verklaart', 'spanjaard', [])).toBe('near');
    expect(judge('spanjaard', 'paard', [])).toBe('near');
    expect(judge('lopen', 'jongen', [])).toBe('miss');
  });

  test('marks a rhyme over two syllables', () => {
    expect(judge('moment', 'procent', [])).toBe('double');
  });
});

describe('sprintWord', () => {
  test('picks a word with at least 15 rhymes', () => {
    const word = sprintWord(() => 0.5);
    expect(findRhymes(word).perfect.length).toBeGreaterThanOrEqual(15);
  });
});

describe('analyzeWord', () => {
  test('prefers the Wiktionary pronunciation', () => {
    expect(analyzeWord('hotel').key).toBe('El');
    expect(analyzeWord('cadeau').key).toBe('OO');
  });

  test('rhymes a compound on its last part', () => {
    expect(analyzeWord('omlopen').key).toBe(analyzeWord('lopen').key);
  });
});
