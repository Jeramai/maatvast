import type { Bar } from './lyrics';
import { splitLine } from './syllables';

export type Flow = { id: string; title: string; slots: number[]; example: string };

export const FLOW_LINES = 4;
export const FLOW_TEMPO = { beatId: 'bounce', bpm: 140 };
export const FLOW_BARS = 8;

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const flows: Flow[] = [
  { id: 'flow-recht', title: 'Recht op de tel', slots: [0, 2, 4, 6, 8, 10, 12], example: 'Ik kom binnen, zet het neer' },
  { id: 'flow-na', title: 'Na de tel', slots: [2, 3, 4, 6, 7, 8, 10, 11, 12], example: 'Ik ben snel, ik ben scherp, op de tel' },
  { id: 'flow-stop', title: 'Stop en ga', slots: [...range(0, 4), ...range(8, 12)], example: 'Kijk naar mij, ik ben er, ja ik blijf hier' },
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
  return { text: line.trim(), syllables: pieces.map((p, i) => ({ text: p.text, step: flow.slots[i], wordEnd: p.wordEnd, adlib: false })) };
}

/** The lines that fit, repeated to fill the take. */
export function flowBars(lines: string[], flow: Flow): Bar[] {
  const bars = lines.flatMap((l) => fitLine(l, flow) ?? []);
  if (bars.length === 0) return [];
  return Array.from({ length: FLOW_BARS }, (_, i) => bars[i % bars.length]);
}

/** Syllables per beat the pattern asks for. */
export function flowSpeed(flow: Flow): number {
  return flow.slots.length / 4;
}
