import type { Analysis } from './rhyme';

const VOWELS: [string, string][] = [
  ['aːi', 'AAI'],
  ['oːi', 'OOI'],
  ['eːu', 'EEW'],
  ['ɛi', 'EI'],
  ['ɛɪ', 'EI'],
  ['ei', 'EI'],
  ['œy', 'UI'],
  ['œʏ', 'UI'],
  ['ʌu', 'AU'],
  ['ɑu', 'AU'],
  ['ɔu', 'AU'],
  ['au', 'AU'],
  ['ui', 'OEI'],
  ['ɔi', 'OOI'],
  ['oi', 'OOI'],
  ['ɑi', 'AAI'],
  ['ai', 'AAI'],
  ['yu', 'UU'],
  ['iu', 'IEW'],
  ['aː', 'AA'],
  ['eː', 'EE'],
  ['oː', 'OO'],
  ['øː', 'EU'],
  ['iː', 'IE'],
  ['uː', 'OE'],
  ['yː', 'UU'],
  ['ɛː', 'E'],
  ['œː', 'EU'],
  ['ɔː', 'O'],
  ['ɑ', 'A'],
  ['a', 'A'],
  ['ɛ', 'E'],
  ['e', 'EE'],
  ['æ', 'E'],
  ['ɪ', 'I'],
  ['i', 'IE'],
  ['ɔ', 'O'],
  ['o', 'OO'],
  ['ɒ', 'O'],
  ['u', 'OE'],
  ['y', 'UU'],
  ['ʏ', 'U'],
  ['œ', 'U'],
  ['ø', 'EU'],
  ['ʌ', 'U'],
  ['ə', '@'],
  ['ɐ', '@'],
];

const CONSONANTS: [string, string][] = [
  ['tʃ', 'tsj'],
  ['dʒ', 'dzj'],
  ['ŋk', 'nk'],
  ['ŋ', 'ng'],
  ['ʃ', 'sj'],
  ['ʒ', 'zj'],
  ['ɲ', 'nj'],
  ['ʋ', 'w'],
  ['ɣ', 'g'],
  ['x', 'g'],
  ['χ', 'g'],
  ['ɡ', 'g'],
  ['ʁ', 'r'],
  ['ɾ', 'r'],
  ['ɹ', 'r'],
  ['ɦ', 'h'],
  ['θ', 't'],
  ['ð', 'd'],
];

type Token = { vowel: boolean; code: string; stress: boolean };

function clean(ipa: string): string {
  const first = ipa.split(/[,~]/)[0];
  return first
    .replace(/ə\(n\)/g, 'ə')
    .replace(/[()]/g, '')
    .replace(/[/[\]\s.ˌ‿̯͡ʔ]/g, '')
    .replace(/ʲ|ʷ|ʰ|̃|̩/g, '');
}

function tokens(ipa: string): Token[] {
  const s = clean(ipa);
  const out: Token[] = [];
  let stress = false;
  let i = 0;
  while (i < s.length) {
    if (s[i] === 'ˈ') {
      stress = true;
      i++;
      continue;
    }
    const v = VOWELS.find(([p]) => s.startsWith(p, i));
    if (v) {
      out.push({ vowel: true, code: v[1], stress });
      stress = false;
      i += v[0].length;
      continue;
    }
    const c = CONSONANTS.find(([p]) => s.startsWith(p, i));
    const ch = c ? c[1] : s[i].replace('ː', '');
    if (ch) out.push({ vowel: false, code: ch, stress: false });
    i += c ? c[0].length : 1;
  }
  return out;
}

export type Pronounced = Omit<Analysis, 'word'> & { stress: number };

/** Builds the rhyme key from a Wiktionary IPA string, with the same codes as the spelling rules. */
export function fromIpa(ipa: string, stressAt?: number): Pronounced | null {
  const list = tokens(ipa);
  const vowels = list.filter((t) => t.vowel);
  if (vowels.length === 0) return null;
  const marked = vowels.findIndex((t) => t.stress);
  const natural = marked >= 0 ? marked : Math.max(0, vowels.findIndex((t) => t.code !== '@'));
  const stress = stressAt !== undefined && stressAt < vowels.length ? stressAt : natural;
  const at = list.indexOf(vowels[stress]);
  const tail = list.slice(at);
  const key = tail
    .map((t) => t.code)
    .join('')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/@n$/, '@');
  const before = vowels[stress - 1];
  return {
    key,
    vowels: tail
      .filter((t) => t.vowel)
      .map((t) => t.code)
      .join('.'),
    prev: before && before.code !== '@' ? before.code : null,
    syllables: vowels.length,
    stress,
  };
}
