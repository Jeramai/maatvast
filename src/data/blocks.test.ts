import { describe, expect, test } from 'bun:test';

import { blockedFor, pairKey } from './blocks';

describe('blockedFor', () => {
  test('finds a marked pair from both sides', () => {
    const pairs = [pairKey('Blik', 'monnik')];
    expect(blockedFor(pairs, 'blik')).toEqual(new Set(['monnik']));
    expect(blockedFor(pairs, 'monnik')).toEqual(new Set(['blik']));
    expect(blockedFor(pairs, 'dik').size).toBe(0);
  });
});
