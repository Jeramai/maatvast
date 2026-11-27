import { stressSpan } from './words';

export type Segment = { text: string; group: number | null };

type Syllable = { line: number; start: number; end: number; sound: string; key: string | null };

const UNSTRESSED = new Set(['de', 'het', 'een', 'en', 'te', 'je', 'ze', 'we', 'me', 'er', 'of', 'n', 't', 'm']);
const PRONOUNS = new Set(['ik', 'mij', 'mijn', 'jij', 'jou', 'jouw', 'hij', 'zij', 'wij', 'hem', 'haar', 'ons', 'onze', 'hun', 'zijn', 'u', 'uw', 'z', 'd']);

function syllables(lines: string[]): Syllable[] {
  const out: Syllable[] = [];
  lines.forEach((text, line) => {
    const words = [...text.matchAll(/[a-zà-ÿ]+/gi)];
    words.forEach((m, i) => {
      const word = m[0].toLowerCase();
      const last = i === words.length - 1;
      if (UNSTRESSED.has(word) || (PRONOUNS.has(word) && !last)) return;
      const s = stressSpan(word);
      if (s) out.push({ line, start: m.index + s.start, end: m.index + s.end, sound: s.sound, key: null });
    });
  });
  return out;
}

const near = (a: Syllable, b: Syllable, window: number) => Math.abs(a.line - b.line) <= window;

/** Marks stressed vowels that come back within `window` lines; two in a row that come back together form one chain. */
export function rhymeMap(lines: string[], window = 1): Segment[][] {
  const list = syllables(lines);
  list.forEach((a) => {
    if (list.some((b) => b !== a && b.sound === a.sound && near(a, b, window))) a.key = `s:${a.sound}`;
  });
  const pairs = list.slice(0, -1).flatMap((a, i) => (list[i + 1].line === a.line ? [{ a, b: list[i + 1], key: `c:${a.sound}|${list[i + 1].sound}` }] : []));
  pairs.forEach((p) => {
    const twin = pairs.some((q) => q !== p && q.key === p.key && q.a !== p.b && q.b !== p.a && near(p.a, q.a, window));
    if (!twin) return;
    p.a.key = p.key;
    p.b.key = p.key;
  });
  const groups = new Map<string, number>();
  list.forEach((s) => {
    if (s.key && !groups.has(s.key)) groups.set(s.key, groups.size);
  });
  return lines.map((text, line) => {
    const segments: Segment[] = [];
    let at = 0;
    list
      .filter((s) => s.line === line && s.key)
      .forEach((s) => {
        if (s.start > at) segments.push({ text: text.slice(at, s.start), group: null });
        segments.push({ text: text.slice(s.start, s.end), group: groups.get(s.key ?? '') ?? null });
        at = s.end;
      });
    if (at < text.length) segments.push({ text: text.slice(at), group: null });
    return segments;
  });
}

export type Token = { word: string | null; parts: Segment[] };

/** Regroups a line's segments per word, so each word can be pressed on its own. */
export function byWord(segments: Segment[]): Token[] {
  const text = segments.map((s) => s.text).join('');
  const ranges = segments.reduce<{ start: number; end: number; group: number | null }[]>((out, s) => {
    const start = out.at(-1)?.end ?? 0;
    return [...out, { start, end: start + s.text.length, group: s.group }];
  }, []);
  return (text.match(/[a-zà-ÿ]+|[^a-zà-ÿ]+/gi) ?? []).reduce<{ at: number; tokens: Token[] }>(
    ({ at, tokens }, piece) => {
      const end = at + piece.length;
      const parts = ranges
        .filter((r) => r.start < end && r.end > at)
        .map((r) => ({ text: text.slice(Math.max(r.start, at), Math.min(r.end, end)), group: r.group }));
      return { at: end, tokens: [...tokens, { word: /[a-zà-ÿ]/i.test(piece) ? piece.toLowerCase() : null, parts }] };
    },
    { at: 0, tokens: [] },
  ).tokens;
}
