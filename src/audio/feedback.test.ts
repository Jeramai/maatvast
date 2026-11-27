import { describe, expect, test } from 'bun:test';

import { breathTip, rows, tipFor } from './feedback';
import { tally } from './scoring';

describe('rows', () => {
  test('writes each mark at its bar and step', () => {
    expect(rows([{ bar: 1, step: 4, mark: 'late', delta: 0.05 }], 2)).toEqual(['----------------', '----l-----------']);
  });
});

describe('tipFor', () => {
  test('names the beat where the rapper is late', () => {
    const marks = [
      { bar: 0, step: 12, mark: 'late' as const, delta: 0.05 },
      { bar: 1, step: 12, mark: 'late' as const, delta: 0.06 },
      { bar: 1, step: 0, mark: 'hit' as const, delta: 0 },
    ];
    const tip = tipFor(marks, tally(marks.map((m) => m.mark)));
    expect(tip.text).toContain('te laat op tel 4');
  });

  test('asks for more volume when nothing was heard', () => {
    expect(tipFor([], tally([])).text).toContain('niets');
  });

  test('talks about taps in quiet mode', () => {
    const marks = [{ bar: 0, step: 4, mark: 'miss' as const, delta: null }];
    expect(tipFor(marks, tally(['miss']), 'tap').text).toContain('tikken');
  });
});

describe('breathTip', () => {
  test('names the line after which the rapper fell silent', () => {
    expect(breathTip([2])?.text).toContain('regel 3');
    expect(breathTip([])).toBeNull();
  });
});
