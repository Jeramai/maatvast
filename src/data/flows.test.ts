import { describe, expect, test } from 'bun:test';

import { FLOW_BARS, fitLine, flowBars, flowLines, flows } from './flows';

describe('flows', () => {
  test('every example fits its own pattern', () => {
    flows.forEach((f) => expect(fitLine(f.example, f)).not.toBeNull());
  });

  test('every rhyme slot lands on the snare of beat 4', () => {
    flows.forEach((f) => expect(f.slots.at(-1)).toBe(12));
  });
});

describe('fitLine', () => {
  const flow = flows[0];

  test('puts the syllables on the slots of the pattern', () => {
    const bar = fitLine('Ik kom binnen, zet het neer', flow);
    expect(bar?.syllables.map((s) => [s.text, s.step])).toEqual([
      ['Ik', 0],
      ['kom', 2],
      ['bin', 4],
      ['nen', 6],
      ['zet', 8],
      ['het', 10],
      ['neer', 12],
    ]);
  });

  test('refuses a line with too few or too many syllables', () => {
    expect(fitLine('Ik kom binnen', flow)).toBeNull();
    expect(fitLine('Ik kom binnen en ik zet het neer', flow)).toBeNull();
  });
});

describe('flowLines', () => {
  test('starts with the example and keeps what the player wrote', () => {
    expect(flowLines(undefined, flows[0])).toEqual([flows[0].example, '', '', '']);
    expect(flowLines(['', 'mijn regel'], flows[0])).toEqual(['', 'mijn regel', '', '']);
  });
});

describe('flowBars', () => {
  test('repeats the fitting lines to fill the take and skips the rest', () => {
    const bars = flowBars(['Ik kom binnen, zet het neer', 'te kort', ''], flows[0]);
    expect(bars).toHaveLength(FLOW_BARS);
    expect(new Set(bars.map((b) => b.text))).toEqual(new Set(['Ik kom binnen, zet het neer']));
    expect(flowBars(['te kort'], flows[0])).toEqual([]);
  });
});
