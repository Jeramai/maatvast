import { nuclei } from './rhyme';

export const BAR_FIT = { min: 10, max: 14 };

export function countSyllables(line: string): number {
  return splitLine(line).length;
}

/** Spelling syllables, cut before a single consonant and in the middle of a cluster; ch stays whole. */
export function splitWord(word: string): string[] {
  const list = nuclei(word.toLowerCase());
  if (list.length <= 1) return [word];
  const cuts = list.slice(0, -1).map((n, i) => {
    const gap = word.slice(n.end, list[i + 1].start).toLowerCase();
    if (gap.startsWith('ch')) return n.end + (gap.length > 2 ? 2 : 0);
    return gap.length <= 1 ? n.end : n.end + Math.floor(gap.length / 2);
  });
  return [0, ...cuts].map((start, i) => word.slice(start, cuts[i] ?? word.length));
}

export type Piece = { text: string; wordEnd: boolean };

export function splitLine(line: string): Piece[] {
  return (line.match(/[a-zà-ÿ']+/gi) ?? []).flatMap((word) => {
    const parts = splitWord(word);
    return parts.map((text, i) => ({ text, wordEnd: i === parts.length - 1 }));
  });
}

export function lastWord(line: string): string {
  const words = line.toLowerCase().match(/[a-zà-ÿ]+/g);
  return words ? words[words.length - 1] : '';
}
