import { describe, expect, test } from 'bun:test';

import { analyze, analyzePhrase } from './rhyme';

describe('analyze', () => {
  test('rhymes on the stressed vowel, not the schwa ending', () => {
    expect(analyze('lopen').key).toBe(analyze('kopen').key);
    expect(analyze('lekkere').key).not.toBe(analyze('lekker').key);
    expect(analyze('wekker').key).toBe(analyze('lekker').key);
  });

  test('reads an open syllable as a long vowel', () => {
    expect(analyze('maken').key).toBe(analyze('laken').key);
    expect(analyze('maken').key).not.toBe(analyze('pakken').key);
  });

  test('treats ij and ei as one sound', () => {
    expect(analyze('tijd').key).toBe(analyze('meid').key);
  });

  test('devoices a final d', () => {
    expect(analyze('hond').key).toBe(analyze('kont').key);
  });

  test('reads a French gn at the end as nj', () => {
    expect(analyze('champagne').key).toBe(analyze('oranje').key);
  });

  test('reads French and English loanwords by sound', () => {
    expect(analyze('garage').key).toBe('AAzj@');
    expect(analyze('cadeau').key).toBe('OO');
    expect(analyze('trottoir').key).toBe('AAr');
    expect(analyze('route').key).toBe('OEt@');
    expect(analyze('vakantie').key).toBe('AnsIE');
    expect(analyze('team').key).toBe(analyze('riem').key);
  });

  test('drops the n after a final schwa', () => {
    expect(analyze('lopen').key).toBe(analyze('hope').key);
  });

  test('keeps a vowel in a long word as the vowel before the rhyme', () => {
    expect(analyze('probleem').prev).toBe('O');
    expect(analyze('verkeer').prev).toBeNull();
  });

  test('gives words with the same vowels the same vowel key', () => {
    expect(analyze('lopen').vowels).toBe(analyze('boten').vowels);
  });
});

describe('analyzePhrase', () => {
  test('takes the vowel before the rhyme from the word before', () => {
    expect(analyzePhrase('mijn geld')?.prev).toBe('EI');
    expect(analyzePhrase('')).toBeNull();
  });
});
