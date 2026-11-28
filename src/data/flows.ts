import type { Bar } from './lyrics';
import { splitLine } from './syllables';

export type Adlib = { step: number; text: string };

export type Flow = { id: string; title: string; slots: number[]; example: string; adlibs?: Adlib[] };

export const FLOW_LINES = 4;
export const FLOW_TEMPO = { beatId: 'bounce', bpm: 140 };
export const FLOW_BARS = 8;

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const flows: Flow[] = [
  { id: 'flow-recht', title: 'Recht op de tel', slots: [0, 2, 4, 6, 8, 10, 12], example: 'Ik kom binnen, zet het neer' },
  { id: 'flow-na', title: 'Na de tel', slots: [2, 3, 4, 6, 7, 8, 10, 11, 12], example: 'Ik ben snel, ik ben scherp, op de tel' },
  { id: 'flow-stop', title: 'Stop en ga', slots: [...range(0, 4), ...range(8, 12)], example: 'Kijk naar mij, ik ben er, ja ik blijf hier' },
  {
    id: 'flow-adlib',
    title: 'Ad-lib in het gat',
    slots: [...range(0, 4), ...range(8, 12)],
    adlibs: [
      { step: 6, text: 'uh' },
      { step: 14, text: 'ha' },
    ],
    example: 'Ze praten heel veel, ik doe het gewoon',
  },
  { id: 'flow-drie', title: 'Drie keer drie', slots: [0, 1, 2, 4, 5, 6, 8, 9, 10, 12], example: 'Alles goed, alles rond, alles klaar, check' },
  { id: 'flow-rennen', title: 'Doorrennen', slots: range(0, 12), example: 'Ik ga sneller dan de rest en ik ben op de maat' },
];

export function flowById(id: string): Flow | undefined {
  return flows.find((f) => f.id === id);
}

/** The saved lines, or the example on the first line until the player writes their own. */
export function flowLines(saved: string[] | undefined, flow: Flow): string[] {
  return Array.from({ length: FLOW_LINES }, (_, i) => saved?.[i] ?? (i === 0 && !saved ? flow.example : ''));
}

/** Puts each syllable of the line on the next slot; null when the count does not match. */
export function fitLine(line: string, flow: Flow): Bar | null {
  const pieces = splitLine(line);
  if (pieces.length !== flow.slots.length) return null;
  const words = pieces.map((p, i) => ({ text: p.text, step: flow.slots[i], wordEnd: p.wordEnd, adlib: false }));
  const adlibs = (flow.adlibs ?? []).map((a) => ({ text: a.text, step: a.step, wordEnd: true, adlib: true, cue: true }));
  return { text: line.trim(), syllables: [...words, ...adlibs].sort((a, b) => a.step - b.step) };
}

/** The lines that fit, repeated to fill the take. */
export function flowBars(lines: string[], flow: Flow, count = FLOW_BARS): Bar[] {
  const bars = lines.flatMap((l) => fitLine(l, flow) ?? []);
  if (bars.length === 0) return [];
  return Array.from({ length: count }, (_, i) => bars[i % bars.length]);
}

/** Syllables per beat the pattern asks for. */
export function flowSpeed(flow: Flow): number {
  return (flow.slots.length + (flow.adlibs?.length ?? 0)) / 4;
}

export type Switch = { id: string; parts: [string, string] };

export const SWITCH_BARS = 4;

export const switches: Switch[] = [
  { id: 'switch-recht-na', parts: ['flow-recht', 'flow-na'] },
  { id: 'switch-stop-rennen', parts: ['flow-stop', 'flow-rennen'] },
  { id: 'switch-drie-recht', parts: ['flow-drie', 'flow-recht'] },
];

export function switchById(id: string): Switch | undefined {
  return switches.find((s) => s.id === id);
}

export function switchFlows(s: Switch): Flow[] {
  return s.parts.flatMap((id) => flowById(id) ?? []);
}

export function switchTitle(s: Switch): string {
  return switchFlows(s)
    .map((f) => f.title)
    .join(' > ');
}

/** Four bars of each pattern in a row; empty when a pattern has no line that fits yet. */
export function switchBars(s: Switch, linesOf: (flow: Flow) => string[]): Bar[] {
  const parts = switchFlows(s).map((f) => flowBars(linesOf(f), f, SWITCH_BARS));
  return parts.some((p) => p.length === 0) ? [] : parts.flat();
}

/** The first pattern of a switch that still needs a line that fits. */
export function switchMissing(s: Switch, linesOf: (flow: Flow) => string[]): Flow | undefined {
  return switchFlows(s).find((f) => flowBars(linesOf(f), f).length === 0);
}

/** Target speed of a pattern, or the mean of the two patterns of a switch. */
export function speedGoal(id: string): number | undefined {
  const flow = flowById(id);
  if (flow) return flowSpeed(flow);
  const swap = switchById(id);
  if (!swap) return undefined;
  const parts = switchFlows(swap);
  return parts.reduce((n, f) => n + flowSpeed(f), 0) / parts.length;
}

export type FlowTake = { title: string; bars: Bar[]; parts: Flow[]; missing?: Flow };

/** What to rap for a pattern or switch id; missing names the pattern that needs a line first. */
export function flowTake(id: string, linesOf: (flow: Flow) => string[]): FlowTake | undefined {
  const flow = flowById(id);
  if (flow) {
    const bars = flowBars(linesOf(flow), flow);
    return { title: flow.title, bars, parts: [flow], missing: bars.length === 0 ? flow : undefined };
  }
  const swap = switchById(id);
  if (!swap) return undefined;
  return { title: switchTitle(swap), bars: switchBars(swap, linesOf), parts: switchFlows(swap), missing: switchMissing(swap, linesOf) };
}
