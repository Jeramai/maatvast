export type Syllable = {
  text: string;
  step: number;
  wordEnd: boolean;
  adlib: boolean;
  /** An ad-lib the drill scores, on its own step. */
  cue?: boolean;
};

export type Bar = {
  syllables: Syllable[];
  text: string;
};

export const STEPS_PER_BAR = 16;

/** One token per 16th step: `.` is a rest, `-` splits a word into syllables, `(word)` is an unscored ad-lib. */
export function parseBar(source: string): Bar {
  const syllables: Syllable[] = [];
  let step = 0;
  for (const token of source.trim().split(/\s+/)) {
    if (token === '.') {
      step += 1;
      continue;
    }
    const adlib = token.startsWith('(') && token.endsWith(')');
    const word = adlib ? token.slice(1, -1) : token;
    const parts = word.split('-');
    parts.forEach((text, i) => {
      syllables.push({ text, step, wordEnd: i === parts.length - 1, adlib });
      step += 1;
    });
  }
  if (step > STEPS_PER_BAR) {
    throw new Error(`Bar has ${step} steps: ${source}`);
  }
  const text = syllables
    .filter((s) => !s.adlib)
    .map((s) => s.text + (s.wordEnd ? ' ' : ''))
    .join('')
    .trim();
  return { syllables, text };
}

export function scoredSyllables(bar: Bar): Syllable[] {
  return bar.syllables.filter((s) => !s.adlib || s.cue);
}
