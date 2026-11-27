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
