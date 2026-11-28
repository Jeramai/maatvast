import type { Mark, Tally } from './scoring';
import { weakestBeat } from './scoring';
import type { SyllableMark } from './take';

export type TipTone = 'late' | 'early' | 'good';

export type Tip = { text: string; tone: TipTone };

const markChars: Record<Mark, string> = { hit: 'h', early: 'e', late: 'l', off: 'o', miss: 'm' };

export function rows(marks: SyllableMark[], bars: number): string[] {
  const grid = Array.from({ length: bars }, () => Array<string>(16).fill('-'));
  marks.forEach((m) => {
    if (m.bar >= 0 && m.bar < bars) grid[m.bar][m.step] = markChars[m.mark];
  });
  return grid.map((r) => r.join(''));
}

const silence = {
  voice: 'Ik hoorde niets. Zet het geluid van je mic hoger of rap iets harder.',
  tap: 'Ik zag geen tikken. Tik op de grote knop onder de tekst.',
};

const missing = {
  voice: 'Je mist veel lettergrepen. Spreek elke lettergreep kort en hard uit.',
  tap: 'Je mist veel lettergrepen. Geef elke lettergreep een eigen tik.',
};

export function tipFor(marks: SyllableMark[], tally: Tally, input: 'voice' | 'tap' = 'voice'): Tip {
  const weak = weakestBeat(marks);
  const total = tally.hit + tally.early + tally.late + tally.off + tally.miss;
  if (total === 0 || tally.miss === total) return { text: silence[input], tone: 'late' };
  if (tally.miss * 3 > total) return { text: missing[input], tone: 'late' };
  if (tally.off * 4 > total) return { text: 'Je zit vaak ver naast de tel. Tel eerst een maat mee en zet dan pas in.', tone: 'late' };
  if (weak?.mark === 'late') return { text: `Je bent vaak te laat op tel ${weak.beat}. Zet het woord iets eerder in.`, tone: 'late' };
  if (weak?.mark === 'early') return { text: `Je bent vaak te vroeg op tel ${weak.beat}. Wacht iets langer met inzetten.`, tone: 'early' };
  if (tally.pct >= 80) return { text: 'Strak op de tel. Zet het tempo 5 BPM hoger.', tone: 'good' };
  return { text: 'Luister terug en let op de snare op tel 2 en 4.', tone: 'good' };
}

export function breathTip(breathBars: number[]): Tip | null {
  if (breathBars.length === 0) return null;
  return { text: `Na regel ${breathBars[0] + 1} viel je stil. Pak een korte adem op de laatste tel en ga door.`, tone: 'late' };
}
