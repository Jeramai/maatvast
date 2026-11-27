import { describe, expect, test } from 'bun:test';

import { fromIpa } from './ipa';

describe('fromIpa', () => {
  test('rhymes from the vowel with the primary stress', () => {
    expect(fromIpa('/ɦoːˈtɛl/')?.key).toBe('El');
    expect(fromIpa('/ˈmɔ.nɪk/')?.key).toBe('OnIk');
  });

  test('uses the same codes as the spelling rules', () => {
    expect(fromIpa('/ˈloːpə(n)/')?.key).toBe('OOp@');
    expect(fromIpa('/ɣɛlt/')?.key).toBe('Elt');
  });

  test('keeps a sound in brackets except a final n after a schwa', () => {
    expect(fromIpa('/dɑx(t)/')?.key).toBe('Agt');
  });

  test('moves the stress when asked, for the last part of a compound', () => {
    expect(fromIpa('/ˈvliɣ.vɛlt/', 1)?.key).toBe('Elt');
  });
});
