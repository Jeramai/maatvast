import source from '../src/data/words-nl.json';

// Usage: bun scripts/build-meanings.ts <kaikki Dutch .jsonl.gz>
const [kaikkiPath] = process.argv.slice(2);
if (!kaikkiPath) throw new Error('Usage: bun scripts/build-meanings.ts <kaikki.jsonl.gz>');

type Sense = { glosses?: string[]; form_of?: { word?: string }[]; tags?: string[] };
type Entry = { word?: string; senses?: Sense[] };

const MAX_GLOSSES = 3;
const MAX_LENGTH = 70;
const SKIP = new Set(['obsolete', 'archaic', 'dialectal', 'rare']);

const words = new Set(source.words.split(' '));
const own = new Map<string, string[]>();
const forms = new Map<string, string>();

function unbracket(text: string): string {
  const next = text.replace(/\([^()]*\)/g, '');
  return next === text ? text.replace(/\(.*$/, '') : unbracket(next);
}

function short(gloss: string): string {
  return unbracket(gloss.split(';')[0])
    .replace(/\s+/g, ' ')
    .replace(/ ([,;])/g, '$1')
    .replace(/[\s:,.]+$/, '')
    .trim();
}

const kaikki = new TextDecoder().decode(Bun.gunzipSync(new Uint8Array(await Bun.file(kaikkiPath).arrayBuffer())));
for (const line of kaikki.split('\n')) {
  if (!line) continue;
  const entry = JSON.parse(line) as Entry;
  const word = entry.word?.toLowerCase() ?? '';
  for (const sense of entry.senses ?? []) {
    if (sense.tags?.some((t) => SKIP.has(t))) continue;
    const base = sense.form_of?.[0]?.word?.toLowerCase();
    if (base) {
      if (base !== word && !forms.has(word)) forms.set(word, base);
      continue;
    }
    const gloss = short(sense.glosses?.[0] ?? '');
    if (!gloss) continue;
    const list = own.get(word) ?? [];
    if (!list.includes(gloss) && list.length < MAX_GLOSSES) own.set(word, [...list, gloss]);
  }
}

function join(list: string[]): string {
  return list.reduce((out, g) => (out && `${out}; ${g}`.length > MAX_LENGTH ? out : out ? `${out}; ${g}` : g), '');
}

const meanings: Record<string, string> = {};
const bases: Record<string, string> = {};
for (const word of words) {
  const list = own.get(word);
  if (list) {
    meanings[word] = join(list);
    continue;
  }
  const base = forms.get(word);
  const baseList = base ? own.get(base) : undefined;
  if (!base || !baseList) continue;
  bases[word] = base;
  meanings[base] = join(baseList);
}

await Bun.write('src/data/meanings-nl.json', JSON.stringify({ meanings, bases }));
console.log(`${Object.keys(meanings).length} meanings, ${Object.keys(bases).length} forms`);
