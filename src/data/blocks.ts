export function pairKey(a: string, b: string): string {
  return [a.toLowerCase(), b.toLowerCase()].sort().join('|');
}

/** The words the player marked as no rhyme for this word. */
export function blockedFor(pairs: string[], word: string): Set<string> {
  const w = word.toLowerCase();
  const out = new Set<string>();
  pairs.forEach((p) => {
    const [a, b] = p.split('|');
    if (a === w) out.add(b);
    else if (b === w) out.add(a);
  });
  return out;
}
