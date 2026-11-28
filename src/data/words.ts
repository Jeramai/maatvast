import { type Analysis, analyze, analyzePhrase, nuclei, type Span, syllableSpan } from './rhyme';
import source from './words-nl.json';

let pron: Map<string, Omit<Analysis, 'word'>> | null = null;

function pronunciations(): Map<string, Omit<Analysis, 'word'>> {
  if (pron) return pron;
  pron = new Map(
    Object.entries(source.pron as Record<string, string>).map(([word, v]) => {
      const [key, vowels, prev, stress, syllables] = v.split('|');
      return [word, { key, vowels, prev: prev || null, stress: Number(stress), syllables: Number(syllables) }];
    }),
  );
  return pron;
}

/** Wiktionary pronunciation where the word has one, spelling rules otherwise. */
export function analyzeWord(word: string): Analysis {
  const w = word.toLowerCase();
  const p = pronunciations().get(w);
  return p ? { word: w, ...p } : analyze(w);
}

export function stressSpan(word: string): Span | null {
  const p = pronunciations().get(word);
  if (!p || nuclei(word).length !== p.syllables) return syllableSpan(word);
  const span = syllableSpan(word, p.stress);
  return span && { ...span, sound: p.vowels.split('.')[0] };
}

type Index = {
  words: Analysis[];
  rank: Map<string, number>;
  byKey: Map<string, number[]>;
  byVowels: Map<string, number[]>;
};

let index: Index | null = null;

function push(map: Map<string, number[]>, key: string, i: number) {
  const list = map.get(key);
  if (list) list.push(i);
  else map.set(key, [i]);
}

function load(): Index {
  if (index) return index;
  const words = source.words.split(' ').map(analyzeWord);
  const rank = new Map<string, number>();
  const byKey = new Map<string, number[]>();
  const byVowels = new Map<string, number[]>();
  words.forEach((a, i) => {
    rank.set(a.word, i);
    push(byKey, a.key, i);
    push(byVowels, a.vowels, i);
  });
  index = { words, rank, byKey, byVowels };
  return index;
}

export function warmUp() {
  load();
}

export function isWord(word: string): boolean {
  return load().rank.has(word.toLowerCase());
}

/** Compounds of the target ("keer" and "verkeer") repeat the word instead of rhyming on it. */
export function sameWord(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short === long) return true;
  return short.length >= 3 && long.length - short.length >= 3 && long.endsWith(short);
}

export type Rhymes = { perfect: string[]; double: string[]; vowel: string[] };

export function findRhymes(phrase: string, limit = 80, blocked: Set<string> = new Set()): Rhymes {
  const target = analyzePhrase(phrase, analyzeWord);
  if (!target || !target.vowels) return { perfect: [], double: [], vowel: [] };
  const { words, byKey, byVowels } = load();
  const keep = (a: Analysis) => !sameWord(a.word, target.word) && !blocked.has(a.word);
  const perfect = (byKey.get(target.key) ?? []).map((i) => words[i]).filter(keep);
  const double = target.prev ? perfect.filter((a) => a.prev === target.prev) : [];
  const vowel = (byVowels.get(target.vowels) ?? []).map((i) => words[i]).filter((a) => a.word.length > 2 && keep(a) && a.key !== target.key);
  return { perfect: distinct(perfect, limit), double: distinct(double, limit), vowel: distinct(vowel, limit) };
}

function distinct(list: Analysis[], limit: number): string[] {
  const out: string[] = [];
  for (const a of list) {
    if (out.length === limit) break;
    if (!out.some((w) => sameWord(w, a.word))) out.push(a.word);
  }
  return out;
}

export type Verdict = 'rhyme' | 'double' | 'near' | 'used' | 'same' | 'unknown' | 'miss';

/** True when one sound is changed, added or removed. */
function oneApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** The last full syllable from its vowel on; null when that vowel is a weak e. */
function lastSyllable(a: Analysis): string | null {
  const vowel = a.vowels.split('.').at(-1);
  if (!vowel || vowel === '@') return null;
  return a.key.slice(a.key.lastIndexOf(vowel));
}

/** One sound apart with the same vowels (jongen, dronken), or the same full last syllable (spanjaard, verklaart). */
export function nearRhyme(a: Analysis, b: Analysis): boolean {
  if (a.vowels === b.vowels && a.key.at(-1) === b.key.at(-1) && oneApart(a.key, b.key)) return true;
  const end = lastSyllable(a);
  return end !== null && end === lastSyllable(b);
}

export function judge(target: string, typed: string, used: string[], blocked: Set<string> = new Set()): Verdict {
  const word = typed.trim().toLowerCase();
  if (used.includes(word)) return 'used';
  if (sameWord(word, target)) return 'same';
  if (!isWord(word)) return 'unknown';
  if (blocked.has(word)) return 'miss';
  const a = analyzeWord(word);
  const t = analyzeWord(target);
  if (a.key !== t.key) return nearRhyme(a, t) ? 'near' : 'miss';
  return t.prev && a.prev === t.prev ? 'double' : 'rhyme';
}

const SPRINT_POOL = { from: 100, to: 3000 };
const SPRINT_MIN_RHYMES = 15;

export function sprintWord(random = Math.random, skip: string[] = []): string {
  const { words } = load();
  const span = SPRINT_POOL.to - SPRINT_POOL.from;
  const start = Math.floor(random() * span);
  for (let step = 0; step < span; step++) {
    const a = words[SPRINT_POOL.from + ((start + step) % span)];
    if (a.word.length < 4 || a.syllables > 2 || skip.includes(a.word)) continue;
    if (findRhymes(a.word, SPRINT_MIN_RHYMES).perfect.length >= SPRINT_MIN_RHYMES) return a.word;
  }
  return 'nacht';
}
