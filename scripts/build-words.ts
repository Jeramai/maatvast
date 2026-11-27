import { fromIpa } from '../src/data/ipa';
import { analyze } from '../src/data/rhyme';

// Usage: bun scripts/build-words.ts <FrequencyWords nl_50k.txt> <OpenTaal wordlist.txt> <kaikki Dutch .jsonl.gz>
const [freqPath, listPath, kaikkiPath] = process.argv.slice(2);
if (!freqPath || !listPath || !kaikkiPath) throw new Error('Usage: bun scripts/build-words.ts <nl_50k.txt> <wordlist.txt> <kaikki.jsonl.gz>');

const LIMIT = 40000;
const valid = new Set((await Bun.file(listPath).text()).split('\n').map((w) => w.trim()));
const words: string[] = [];
for (const line of (await Bun.file(freqPath).text()).split('\n')) {
  const word = line.split(' ')[0]?.trim() ?? '';
  const known = valid.has(word) || valid.has(word[0]?.toUpperCase() + word.slice(1));
  if (word.length < 2 || !/^[a-zà-ÿ]+$/.test(word) || !known) continue;
  words.push(word);
  if (words.length === LIMIT) break;
}

const ipa = new Map<string, string>();
const kaikki = new TextDecoder().decode(Bun.gunzipSync(new Uint8Array(await Bun.file(kaikkiPath).arrayBuffer())));
for (const line of kaikki.split('\n')) {
  if (!line) continue;
  const entry = JSON.parse(line) as { word?: string; sounds?: { ipa?: string }[] };
  const word = entry.word?.toLowerCase() ?? '';
  if (!/^[a-zà-ÿ]+$/.test(word) || ipa.has(word)) continue;
  const sound = entry.sounds?.find((s) => s.ipa);
  if (sound?.ipa) ipa.set(word, sound.ipa);
}

const PREFIXES = new Set(['af', 'om', 'op', 'in', 'na', 'uit', 'aan', 'mee', 'toe', 'door', 'over', 'onder', 'voor', 'weg', 'terug']);
const rank = new Map(words.map((w, i) => [w, i]));
const COMMON = 5000;
const isPart = (w: string) => rank.has(w) && (w.length >= 4 || (w.length === 3 && (rank.get(w) ?? COMMON) < COMMON));
const isHead = (w: string) => PREFIXES.has(w) || [w, w.replace(/(s|e|en)$/, '')].some(isPart);

function lastPart(word: string): string | null {
  for (let i = 2; i <= word.length - 3; i++) {
    if (isHead(word.slice(0, i)) && isPart(word.slice(i))) return word.slice(i);
  }
  return null;
}

function stressOf(word: string): { stress: number; syllables: number } {
  const p = ipa.has(word) ? fromIpa(ipa.get(word) ?? '') : null;
  return p ?? analyze(word);
}

const pron: Record<string, string> = {};
let compounds = 0;
for (const word of words) {
  const whole = ipa.has(word) ? fromIpa(ipa.get(word) ?? '') : null;
  const tail = whole ? lastPart(word) : null;
  const t = tail ? stressOf(tail) : null;
  const at = whole && t ? whole.syllables - t.syllables + t.stress : undefined;
  const shifted = at !== undefined && whole !== null && at > whole.stress ? fromIpa(ipa.get(word) ?? '', at) : null;
  const compound = shifted !== null && !shifted.key.startsWith('@');
  if (compound) compounds++;
  const p = compound ? shifted : whole;
  if (!p) continue;
  const a = analyze(word);
  if (p.key === a.key && p.vowels === a.vowels && p.prev === a.prev && p.stress === a.stress) continue;
  pron[word] = [p.key, p.vowels, p.prev ?? '', p.stress, p.syllables].join('|');
}

await Bun.write('src/data/words-nl.json', `${JSON.stringify({ words: words.join(' '), pron })}\n`);
console.log(`${words.length} words, ${words.filter((w) => ipa.has(w)).length} with IPA, ${compounds} compounds, ${Object.keys(pron).length} differ from spelling`);
