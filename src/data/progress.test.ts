import { describe, expect, test } from 'bun:test';

import { currentLevel, levelCount, sprintCount, todaySession } from './progress';

const level1 = { 'klap-24': 90, 'tel-mee': 80, achtsten: 70 };

describe('sprintCount', () => {
  test('counts sprints with 8 or more rhymes, up to 5', () => {
    expect(sprintCount([3, 8, 12])).toEqual({ done: 2, total: 5 });
    expect(sprintCount([9, 9, 9, 9, 9, 9])).toEqual({ done: 5, total: 5 });
  });
});

describe('levelCount', () => {
  test('counts passed drills per level', () => {
    expect(levelCount({ ...level1, 'op-de-snare': 65 }, 2)).toEqual({ done: 1, total: 5 });
  });
});

describe('todaySession', () => {
  test('starts a new player on the first drills', () => {
    expect(todaySession({}, 4).map((d) => d.id)).toEqual(['klap-24', 'tel-mee']);
  });

  test('warms up with the last passed drill', () => {
    const ids = todaySession(level1, 10).map((d) => d.id);
    expect(ids[0]).toBe('achtsten');
    expect(ids[1]).toBe('op-de-snare');
    expect(currentLevel(level1)).toBe(2);
  });
});
