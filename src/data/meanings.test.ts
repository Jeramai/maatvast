import { describe, expect, test } from 'bun:test';

import { meaning } from './meanings';

describe('meaning', () => {
  test('gives the meaning of a base word', () => {
    expect(meaning('kaart')).toEqual({ text: 'card; map; menu', base: null });
  });

  test('gives an inflected form the meaning of its base form', () => {
    expect(meaning('dacht')).toEqual({ text: 'to think', base: 'denken' });
    expect(meaning('Aanvaardt')?.base).toBe('aanvaarden');
  });

  test('returns null for a word without a meaning', () => {
    expect(meaning('xqzv')).toBeNull();
  });
});
