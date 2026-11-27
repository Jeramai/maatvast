export type LearnWord = { word: string; added: string; known: string[] };

export const LEARN = { days: 3, cap: 300, session: 10 };

export function addWords(list: LearnWord[], words: string[], now: Date): LearnWord[] {
  const fresh = [...new Set(words.map((w) => w.toLowerCase()))].filter((w) => !list.some((l) => l.word === w));
  if (fresh.length === 0) return list;
  return [...fresh.map((word) => ({ word, added: now.toISOString(), known: [] })), ...list].slice(0, LEARN.cap);
}

/** A word leaves the list once it is known on enough different days. */
export function markKnown(list: LearnWord[], word: string, day: string): LearnWord[] {
  return list.flatMap((l) => {
    if (l.word !== word) return [l];
    const known = l.known.includes(day) ? l.known : [...l.known, day];
    return known.length >= LEARN.days ? [] : [{ ...l, known }];
  });
}

export function markAgain(list: LearnWord[], word: string): LearnWord[] {
  return list.map((l) => (l.word === word ? { ...l, known: [] } : l));
}

/** Words not yet known today, least known and oldest first. */
export function dueWords(list: LearnWord[], day: string, count = LEARN.session): LearnWord[] {
  return list
    .filter((l) => !l.known.includes(day))
    .sort((a, b) => a.known.length - b.known.length || a.added.localeCompare(b.added))
    .slice(0, count);
}
