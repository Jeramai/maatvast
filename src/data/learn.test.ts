import { describe, expect, test } from 'bun:test';

import { addWords, dueWords, LEARN, markAgain, markKnown } from './learn';

const now = new Date('2026-11-27T10:00:00Z');

describe('addWords', () => {
  test('adds new words in lower case and skips words already in the list', () => {
    const list = addWords([], ['Kaart', 'kaart', 'borgtocht'], now);
    expect(list.map((l) => l.word)).toEqual(['kaart', 'borgtocht']);
    expect(addWords(list, ['kaart'], now)).toBe(list);
  });

  test('keeps the list under the cap', () => {
    const many = Array.from({ length: LEARN.cap + 5 }, (_, i) => `w${i}`);
    expect(addWords([], many, now)).toHaveLength(LEARN.cap);
  });
});

describe('markKnown', () => {
  test('counts each day once and drops the word after enough days', () => {
    let list = addWords([], ['kaart'], now);
    list = markKnown(list, 'kaart', '2026-11-27');
    list = markKnown(list, 'kaart', '2026-11-27');
    expect(list[0].known).toEqual(['2026-11-27']);
    list = markKnown(list, 'kaart', '2026-11-28');
    list = markKnown(list, 'kaart', '2026-11-29');
    expect(list).toEqual([]);
  });
});

describe('markAgain', () => {
  test('starts the count over', () => {
    const list = markKnown(addWords([], ['kaart'], now), 'kaart', '2026-11-27');
    expect(markAgain(list, 'kaart')[0].known).toEqual([]);
  });
});

describe('dueWords', () => {
  test('skips words known today and puts the least known first', () => {
    let list = addWords([], ['a', 'b', 'c'], now);
    list = markKnown(list, 'a', '2026-11-26');
    list = markKnown(list, 'b', '2026-11-27');
    expect(dueWords(list, '2026-11-27').map((l) => l.word)).toEqual(['c', 'a']);
  });
});
