const NUCLEUS = /eeuw|ieuw|aai|ooi|oei|ëe|aa|ee|oo|uu|ie|oe|eu|ui|ij|ei|ou|au|[aeiouyáàâéèêëíïóôöúûü]/g;
const VOWEL = /[aeiouyáàâéèêëíïóôöúûü]/;

const SOUND: Record<string, string> = {
  ëe: 'EE',
  eeuw: 'EEW',
  ieuw: 'IEW',
  aai: 'AAI',
  ooi: 'OOI',
  oei: 'OEI',
  aa: 'AA',
  ee: 'EE',
  oo: 'OO',
  uu: 'UU',
  ie: 'IE',
  oe: 'OE',
  eu: 'EU',
  ui: 'UI',
  ij: 'EI',
  ei: 'EI',
  ou: 'AU',
  au: 'AU',
  y: 'IE',
  á: 'AA',
  à: 'A',
  â: 'A',
  é: 'EE',
  è: 'E',
  ê: 'E',
  ë: 'E',
  í: 'IE',
  ï: 'I',
  ó: 'OO',
  ô: 'OO',
  ö: 'EU',
  ú: 'UU',
  û: 'UU',
  ü: 'UU',
};

const LONG: Record<string, string> = { a: 'AA', e: 'EE', o: 'OO', u: 'UU', i: 'IE' };

const WEAK_ENDINGS = ['sies', 'sie', 'lijker', 'lijke', 'lijks', 'lijk', 'heden', 'heid', 'ingen', 'ings', 'ing', 'igen', 'iger', 'ige', 'igs', 'ig', 'tjes', 'tje', 'jes', 'je', 'ende', 'end', 'ens', 'ers', 'els', 'nis', 'en', 'er', 'el', 'em', 'e'];

const KEEPS_SOUND = new Set(['heid', 'heden', 'ing', 'ings', 'ingen', 'sie', 'sies']);

type Nucleus = { start: number; end: number; sound: string; weak: boolean };

export type Analysis = {
  word: string;
  /** The rhyme part, from the last stressed vowel to the end: "lopen" gives "OOp@". */
  key: string;
  /** Only the vowels of the rhyme part: "lopen" and "boten" share "OO.@". */
  vowels: string;
  /** The stressed vowel before the rhyme part, for rhymes over two syllables. */
  prev: string | null;
  syllables: number;
  /** Which syllable carries the rhyme, counted from 0. */
  stress: number;
};

export function nuclei(word: string): Nucleus[] {
  const found = [...word.matchAll(NUCLEUS)].map((m) => ({ start: m.index, end: m.index + m[0].length, text: m[0] }));
  const list = found.map((n, i) => {
    const next = found[i + 1];
    const single = n.text.length === 1 && n.text in LONG;
    const open = next ? next.start - n.end === 1 : n.end === word.length && n.text !== 'e';
    const sound = single ? (open ? LONG[n.text] : n.text.toUpperCase()) : (SOUND[n.text] ?? n.text.toUpperCase());
    return { start: n.start, end: n.end, sound, weak: false };
  });
  markWeak(word, list);
  return list;
}

function markWeak(word: string, list: Nucleus[]) {
  let end = word.length;
  for (;;) {
    const head = word.slice(0, end);
    const ending = WEAK_ENDINGS.find((e) => {
      if (!head.endsWith(e)) return false;
      const start = end - e.length;
      const inside = list.filter((n) => n.start >= start && n.start < end);
      const straddles = list.some((n) => n.start < start && n.end > start);
      return inside.length > 0 && !straddles && list.indexOf(inside[0]) > 0;
    });
    if (!ending) return;
    const start = end - ending.length;
    list.forEach((n) => {
      if (n.start < start || n.start >= end) return;
      n.weak = true;
      if (!KEEPS_SOUND.has(ending)) n.sound = '@';
    });
    end = start;
  }
}

function consonants(text: string, final: boolean): string {
  let c = text
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/ch/g, 'g')
    .replace(/ck/g, 'k')
    .replace(/dt/g, 't')
    .replace(/([^aeiou])\1/g, '$1');
  if (final) c = c.replace(/d$/, 't').replace(/b$/, 'p');
  return c;
}

function stressIndex(list: Nucleus[]): number {
  let at = list.length - 1;
  while (at > 0 && list[at].weak) at--;
  return at;
}

const LOANS: [RegExp, string][] = [
  [/gne(s|n)?$/, 'nje$1'],
  [/age(s)?$/, 'aazje$1'],
  [/eau(s|x)?$/, 'oo$1'],
  [/oir(e|s)?$/, 'waar$1'],
  [/ique(s)?$/, 'iek$1'],
  [/ou(te|che)(s|n)?$/, 'oe$1$2'],
  [/([aeiouy])tie(s)?$/, '$1tsie$2'],
  [/([^aeiouys])tie(s)?$/, '$1sie$2'],
  [/ea([bcdfgklmnpst]{1,2})$/, 'ie$1'],
];

function sounding(word: string): string {
  return LOANS.reduce((w, [from, to]) => w.replace(from, to), word.toLowerCase());
}

export type Span = { start: number; end: number; sound: string };

/** The letters of one syllable, from its vowel to the next vowel; the stressed one when no index is given. */
export function syllableSpan(word: string, index?: number): Span | null {
  const heard = nuclei(sounding(word));
  const seen = nuclei(word.toLowerCase());
  const list = heard.length === seen.length ? heard : seen;
  if (list.length === 0) return null;
  const at = index ?? stressIndex(list);
  const n = list[at];
  const letters = seen[at];
  if (!n || !letters || n.sound === '@') return null;
  return { start: letters.start, end: seen[at + 1]?.start ?? word.length, sound: n.sound };
}

export function analyze(word: string): Analysis {
  const spelled = word.toLowerCase();
  const w = sounding(spelled);
  const list = nuclei(w);
  if (list.length === 0) return { word: spelled, key: w, vowels: '', prev: null, syllables: 1, stress: 0 };
  const at = stressIndex(list);
  const parts: string[] = [];
  const vowels: string[] = [];
  for (let i = at; i < list.length; i++) {
    const n = list[i];
    const tailEnd = list[i + 1]?.start ?? w.length;
    parts.push(n.sound, consonants(w.slice(n.end, tailEnd), i === list.length - 1));
    vowels.push(n.sound);
  }
  const key = parts.join('').replace(/@n$/, '@');
  const before = list[at - 1];
  const prefix = at === 1 && /^(be|ge|ver|her|te|er)/.test(w) && before.end <= 3;
  const prev = before && !before.weak && !prefix && before.sound !== '@' ? before.sound : null;
  return { word: spelled, key, vowels: vowels.join('.'), prev, syllables: list.length, stress: at };
}

/** Analyzes the last word of a phrase; the vowel before it may come from the word before. */
export function analyzePhrase(phrase: string, lookup: (word: string) => Analysis = analyze): Analysis | null {
  const words = phrase.toLowerCase().match(/[a-zà-ÿ]+/g);
  if (!words) return null;
  const last = lookup(words[words.length - 1]);
  if (last.prev || words.length < 2) return last;
  const before = nuclei(words[words.length - 2]).filter((n) => n.sound !== '@');
  return { ...last, prev: before[before.length - 1]?.sound ?? null };
}

export function hasVowel(word: string): boolean {
  return VOWEL.test(word);
}
