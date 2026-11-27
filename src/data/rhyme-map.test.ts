import { describe, expect, test } from 'bun:test';

import { rhymeMap } from './rhyme-map';

const marked = (lines: string[]) => rhymeMap(lines).map((row) => row.filter((s) => s.group !== null).map((s) => s.text));

describe('rhymeMap', () => {
  test('marks the stressed vowel of words that rhyme across two lines', () => {
    expect(marked(['zie de nacht', 'heb de kracht'])).toEqual([['acht'], ['acht']]);
  });

  test('leaves a vowel that does not come back unmarked', () => {
    expect(marked(['koffie', 'straat'])).toEqual([[], []]);
  });

  test('gives one group to two vowels that come back together', () => {
    const rows = rhymeMap(['zware tas', 'mooie zware tas']);
    const groups = rows.map((r) => r.filter((s) => s.group !== null).map((s) => s.group));
    expect(groups[0]).toEqual([groups[0][0], groups[0][0]]);
    expect(groups[1].slice(-2)).toEqual(groups[0]);
  });

  test('skips pronouns inside a line but keeps one that ends it', () => {
    expect(marked(['ik zie de nacht', 'ik heb de kracht'])).toEqual([['acht'], ['acht']]);
    expect(marked(['kom bij mij', 'ik ben vrij'])).toEqual([['ij', 'ij'], ['ij']]);
  });

  test('keeps the full line text', () => {
    const line = "Koffie in m'n hand, ik ben de baas";
    expect(rhymeMap([line])[0].map((s) => s.text).join('')).toBe(line);
  });

  test('does not mark lines further apart than the window', () => {
    expect(marked(['nacht', 'koffie', 'trein', 'kracht'])).toEqual([[], [], [], []]);
  });
});
