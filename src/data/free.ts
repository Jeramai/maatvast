import type { Tempo } from '@/store/store';

export const FREE_TEMPO: Tempo = { beatId: 'bounce', bpm: 140 };

export const RUNGS = [2, 4, 8, 16];

export function freeLines(lines: string[]): string[] {
  const kept = lines.map((l) => l.trim()).filter(Boolean);
  return kept.length > 0 ? kept : ['Rap op de beat'];
}

export function cycle(lines: string[], count: number): string[] {
  const kept = freeLines(lines);
  return Array.from({ length: count }, (_, i) => kept[i % kept.length]);
}
