export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, n: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + n);
  return next;
}

/** Consecutive practice days up to today, or up to yesterday when today is still open. */
export function streak(days: string[], today: Date): number {
  const set = new Set(days);
  let cursor = set.has(dayKey(today)) ? today : addDays(today, -1);
  let count = 0;
  while (set.has(dayKey(cursor))) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export type WeekDay = { label: string; key: string; done: boolean; today: boolean; future: boolean };

const labels = ['M', 'D', 'W', 'D', 'V', 'Z', 'Z'];

export function week(days: string[], today: Date): WeekDay[] {
  const set = new Set(days);
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  const todayKey = dayKey(today);
  return labels.map((label, i) => {
    const date = addDays(monday, i);
    const key = dayKey(date);
    return { label, key, done: set.has(key), today: key === todayKey, future: date > today && key !== todayKey };
  });
}
