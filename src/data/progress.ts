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

export function currentLevel(best: Record<string, number>): number {
  return levels.find((l) => levelDrills(l.n).some((d) => !passed(best, d.id)))?.n ?? 3;
}

/** A warm-up from what is passed, then the next drills until the daily goal is filled. */
export function todaySession(best: Record<string, number>, goalMin: number): Drill[] {
  const firstOpen = drills.findIndex((d) => !passed(best, d.id));
  if (firstOpen < 0) return drills.slice(-3);
  const list: Drill[] = firstOpen > 0 ? [drills[firstOpen - 1]] : [];
  let minutes = list.reduce((n, d) => n + d.minutes, 0);
  for (let i = firstOpen; i < drills.length && (minutes < goalMin || list.length < 2); i++) {
    list.push(drills[i]);
    minutes += drills[i].minutes;
  }
  return list;
}
