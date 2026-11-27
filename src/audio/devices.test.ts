import { describe, expect, test } from 'bun:test';

import { isHeadphones } from './devices';

describe('isHeadphones', () => {
  test('accepts wired and Bluetooth headphones but not the phone speaker', () => {
    expect(isHeadphones('Wired Headphones')).toBe(true);
    expect(isHeadphones('Bluetooth A2DP')).toBe(true);
    expect(isHeadphones('Built-in Speaker')).toBe(false);
    expect(isHeadphones('Built-in Earpiece')).toBe(false);
  });
});
