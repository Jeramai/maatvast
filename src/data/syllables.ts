import { nuclei } from './rhyme';

export const BAR_FIT = { min: 10, max: 14 };

export function countSyllables(line: string): number {
  return (line.toLowerCase().match(/[a-zà-ÿ]+/g) ?? []).reduce((sum, word) => sum + Math.max(1, nuclei(word).length), 0);
}

export function lastWord(line: string): string {
  const words = line.toLowerCase().match(/[a-zà-ÿ]+/g);
  return words ? words[words.length - 1] : '';
}
