import { type Drill, drills, levels } from './drills';

export const PASS = 60;

export function passed(best: Record<string, number>, id: string): boolean {
  return (best[id] ?? 0) >= PASS;
}

export function levelDrills(level: number): Drill[] {
  return drills.filter((d) => d.level === level);
}

export function levelCount(best: Record<string, number>, level: number): { done: number; total: number } {
  const list = levelDrills(level);
  return { done: list.filter((d) => passed(best, d.id)).length, total: list.length };
}

export const SPRINT_GOAL = { count: 5, score: 8 };

export function sprintCount(scores: number[]): { done: number; total: number } {
  return { done: Math.min(SPRINT_GOAL.count, scores.filter((s) => s >= SPRINT_GOAL.score).length), total: SPRINT_GOAL.count };
}

/** Rhyme is open from the start; levels 4 and 5 open once Pocket is done. */
export function unlocked(best: Record<string, number>, level: number): boolean {
  if (level <= 1 || level === 3) return true;
  const gate = Math.min(level - 1, 2);
  return levelDrills(gate).every((d) => passed(best, d.id)) && unlocked(best, gate);
}

export function currentLevel(best: Record<string, number>): number {
  const open = levels.filter((l) => unlocked(best, l.n) && levelDrills(l.n).some((d) => !passed(best, d.id)));
  return open[0]?.n ?? 3;
}

/** A warm-up from what is passed, then the next drills until the daily goal is filled. */
export function todaySession(best: Record<string, number>, goalMin: number): Drill[] {
  const firstOpen = drills.findIndex((d) => !passed(best, d.id));
  if (firstOpen < 0) return drills.slice(-3);
  const list: Drill[] = firstOpen > 0 ? [drills[firstOpen - 1]] : [];
  let minutes = list.reduce((n, d) => n + d.minutes, 0);
  for (let i = firstOpen; i < drills.length && (minutes < goalMin || list.length < 2); i++) {
    if (!unlocked(best, drills[i].level) && list.length > 0) break;
    list.push(drills[i]);
    minutes += drills[i].minutes;
  }
  return list;
}
