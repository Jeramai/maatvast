import { analyzeWord, findRhymes, sprintWord } from './words';

export type LaneWord = { word: string; target: string; rhyme: boolean; time: number; lane: 0 | 1 };

export type Outcome = 'hit' | 'early' | 'late' | 'wrong' | 'missed' | 'let';

export const LANE = {
  bars: 16,
  barsPerTarget: 8,
  /** A tap this close to a word counts for that word. */
  window: 0.22,
  /** A tap this close to the snare is on time. */
  tolerance: 0.06,
};

const SNARES = [4, 12];
const COMMON = 16;
const MAX_LETTERS = 9;

function shuffle<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Half rhymes, a quarter vowel look-alikes, a quarter random words, one on each snare. */
export function buildRound(bpm: number, random = Math.random, blocked: (target: string) => Set<string> = () => new Set()): LaneWord[] {
  const step = 60 / bpm / 4;
  const perTarget = LANE.barsPerTarget * SNARES.length;
  const used = new Set<string>();
  const targets: string[] = [];
  const words: LaneWord[] = [];
  for (let t = 0; t < LANE.bars / LANE.barsPerTarget; t++) {
    const target = sprintWord(random, targets);
    targets.push(target);
    const key = analyzeWord(target).key;
    const found = findRhymes(target, 80, blocked(target));
    const fresh = (list: string[]) => list.filter((w) => !used.has(w) && w !== target && w.length <= MAX_LETTERS).slice(0, COMMON);
    const rhymes = shuffle(fresh(found.perfect), random).slice(0, perTarget / 2);
    const lookalikes = shuffle(fresh(found.vowel), random).slice(0, perTarget / 4);
    const others: string[] = [];
    for (let guard = 0; others.length < perTarget - rhymes.length - lookalikes.length && guard < 40; guard++) {
      const w = sprintWord(random, [...targets, ...others]);
      if (!used.has(w) && analyzeWord(w).key !== key) others.push(w);
    }
    const rhymeSet = new Set(rhymes);
    shuffle([...rhymes, ...lookalikes, ...others], random).forEach((word, i) => {
      used.add(word);
      const bar = t * LANE.barsPerTarget + Math.floor(i / SNARES.length);
      const snare = i % SNARES.length;
      words.push({ word, target, rhyme: rhymeSet.has(word), time: (bar * 16 + SNARES[snare]) * step, lane: snare === 0 ? 0 : 1 });
    });
  }
  return words;
}

/** The word a tap at `time` lands on, or null for a tap between words. */
export function tapOutcome(words: LaneWord[], done: (Outcome | undefined)[], time: number): { index: number; outcome: Outcome } | null {
  let index = -1;
  words.forEach((w, i) => {
    if (done[i] || Math.abs(time - w.time) > LANE.window) return;
    if (index < 0 || Math.abs(time - w.time) < Math.abs(time - words[index].time)) index = i;
  });
  if (index < 0) return null;
  const word = words[index];
  if (!word.rhyme) return { index, outcome: 'wrong' };
  const delta = time - word.time;
  if (Math.abs(delta) <= LANE.tolerance) return { index, outcome: 'hit' };
  return { index, outcome: delta < 0 ? 'early' : 'late' };
}

/** Outcomes for words that went past the line without a tap. */
export function passed(words: LaneWord[], done: (Outcome | undefined)[], now: number): { index: number; outcome: Outcome }[] {
  return words.flatMap((w, i) => (done[i] || now <= w.time + LANE.window ? [] : [{ index: i, outcome: w.rhyme ? 'missed' : 'let' }]));
}

export type Score = { points: number; combo: number; best: number };

const POINTS: Record<Outcome, number> = { hit: 100, early: 60, late: 60, let: 20, wrong: 0, missed: 0 };

export function addOutcome(score: Score, outcome: Outcome): Score {
  if (outcome === 'wrong' || outcome === 'missed') return { ...score, combo: 0 };
  const combo = score.combo + 1;
  const multiplier = Math.min(4, 1 + Math.floor(score.combo / 4));
  return { points: score.points + POINTS[outcome] * multiplier, combo, best: Math.max(score.best, combo) };
}

/** Share of words where the player made the right call. */
export function accuracy(done: (Outcome | undefined)[]): number {
  const judged = done.filter((o) => o !== undefined);
  if (judged.length === 0) return 0;
  return Math.round((judged.filter((o) => o !== 'wrong' && o !== 'missed').length / judged.length) * 100);
}
