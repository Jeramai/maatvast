import { describe, expect, test } from 'bun:test';

import { streak, week } from './days';

const friday = new Date(2026, 10, 27);

describe('streak', () => {
  test('counts back from today', () => {
    expect(streak(['2026-11-25', '2026-11-26', '2026-11-27'], friday)).toBe(3);
  });

  test('keeps yesterday\'s streak while today is still open', () => {
    expect(streak(['2026-11-25', '2026-11-26'], friday)).toBe(2);
  });

  test('stops at a missed day', () => {
    expect(streak(['2026-11-24', '2026-11-26'], friday)).toBe(1);
  });
});

describe('week', () => {
  test('starts on Monday and marks today', () => {
    const days = week(['2026-11-23'], friday);
    expect(days[0]).toMatchObject({ key: '2026-11-23', done: true });
    expect(days[4].today).toBe(true);
    expect(days[5].future).toBe(true);
  });
});
