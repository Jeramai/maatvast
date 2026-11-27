import { describe, expect, test } from 'bun:test';

import { currentLevel, levelCount, sprintCount, todaySession, unlocked } from './progress';

const level1 = { 'klap-24': 90, 'tel-mee': 80, achtsten: 70 };

describe('unlocked', () => {
  test('opens Pocket only after all Beat-gevoel drills pass', () => {
    expect(unlocked({ 'klap-24': 90 }, 2)).toBe(false);
    expect(unlocked(level1, 2)).toBe(true);
  });

  test('opens rhyme from the start and keeps 4 and 5 behind Pocket', () => {
    expect(unlocked({}, 3)).toBe(true);
    expect(unlocked(level1, 4)).toBe(false);
  });
});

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
