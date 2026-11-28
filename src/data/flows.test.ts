import { describe, expect, test } from 'bun:test';

import { FLOW_BARS, SWITCH_BARS, fitLine, flowBars, flowById, flowLines, flowSpeed, flowTake, flows, speedGoal, switchBars, switchMissing, switchTitle, switches } from './flows';
import { scoredSyllables } from './lyrics';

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

describe('switches', () => {
  const examples = (f: { example: string }) => [f.example];
  const onlyFirst = (f: { id: string; example: string }) => (f.id === switches[0].parts[0] ? [f.example] : []);

  test('every part is a known pattern', () => {
    switches.forEach((s) => s.parts.forEach((id) => expect(flowById(id)).toBeDefined()));
  });

  test('plays four bars of the first pattern, then four of the second', () => {
    const [a, b] = switches[0].parts.map((id) => flowById(id)?.example);
    const bars = switchBars(switches[0], examples);
    expect(bars.map((x) => x.text)).toEqual([...Array(SWITCH_BARS).fill(a), ...Array(SWITCH_BARS).fill(b)]);
  });

  test('waits for a line in both patterns', () => {
    expect(switchBars(switches[0], onlyFirst)).toEqual([]);
    expect(switchMissing(switches[0], onlyFirst)?.id).toBe(switches[0].parts[1]);
    expect(switchMissing(switches[0], examples)).toBeUndefined();
  });

  test('names both patterns in order', () => {
    expect(switchTitle(switches[0])).toBe('Recht op de tel > Na de tel');
  });
});

describe('speedGoal', () => {
  test('uses the pattern speed, or the mean of a switch', () => {
    expect(speedGoal('flow-recht')).toBe(flowSpeed(flows[0]));
    expect(speedGoal('switch-recht-na')).toBe((flowSpeed(flows[0]) + flowSpeed(flows[1])) / 2);
    expect(speedGoal('nope')).toBeUndefined();
  });
});

describe('flowTake', () => {
  const examples = (f: { example: string }) => [f.example];

  test('resolves a pattern, a switch, or nothing', () => {
    expect(flowTake('flow-recht', examples)?.bars).toHaveLength(FLOW_BARS);
    expect(flowTake('switch-recht-na', examples)?.parts.map((f) => f.id)).toEqual(['flow-recht', 'flow-na']);
    expect(flowTake('nope', examples)).toBeUndefined();
  });

  test('names the pattern that still needs a line', () => {
    expect(flowTake('flow-recht', () => [])?.missing?.id).toBe('flow-recht');
    expect(flowTake('switch-recht-na', () => [])?.missing?.id).toBe('flow-recht');
  });
});

describe('ad-lib cues', () => {
  const flow = flowById('flow-adlib');

  test('sit in the gaps and count as scored syllables', () => {
    const bar = flow && fitLine(flow.example, flow);
    expect(bar?.syllables.filter((x) => x.cue).map((x) => [x.text, x.step])).toEqual([
      ['uh', 6],
      ['ha', 14],
    ]);
    expect(bar && scoredSyllables(bar)).toHaveLength(12);
    expect(bar?.text).toBe(flow?.example);
  });

  test('raise the target speed', () => {
    expect(flow && flowSpeed(flow)).toBe(3);
  });
});
