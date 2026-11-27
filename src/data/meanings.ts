import source from './meanings-nl.json';

export type Meaning = { text: string; base: string | null };

const meanings = source.meanings as Record<string, string>;
const bases = source.bases as Record<string, string>;

const NEW_PER_ROUND = 5;

/** The rarest words of a ranked list that have a meaning, to put on the learn list after a round. */
export function newWords(ranked: string[]): string[] {
  return ranked.filter((w) => meaning(w)).slice(-NEW_PER_ROUND);
}

/** English meaning from Wiktionary; an inflected form gives the meaning of its base form. */
export function meaning(word: string): Meaning | null {
  const w = word.toLowerCase();
  if (meanings[w]) return { text: meanings[w], base: null };
  const base = bases[w];
  return base && meanings[base] ? { text: meanings[base], base } : null;
}
