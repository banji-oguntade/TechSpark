export function xpToReachLevel(level: number): number {
  return 25 * (level - 1) * (level + 2);
}

export function levelInfo(xp: number): {
  level: number;
  intoLevel: number;
  levelSize: number;
  toNext: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (xpToReachLevel(level + 1) <= safeXp) level += 1;
  const start = xpToReachLevel(level);
  const next = xpToReachLevel(level + 1);
  return {
    level,
    intoLevel: safeXp - start,
    levelSize: next - start,
    toNext: next - safeXp,
  };
}

export function utcDay(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function shiftUtcDay(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, date));
  value.setUTCDate(value.getUTCDate() + delta);
  return value.toISOString().slice(0, 10);
}

export function applyStreak(
  streakCount: number,
  lastActiveDay: string | null,
  today: string,
): { streakCount: number; lastActiveDay: string } {
  if (lastActiveDay === today) {
    return { streakCount: Math.max(streakCount, 1), lastActiveDay: today };
  }
  if (lastActiveDay && lastActiveDay === shiftUtcDay(today, -1)) {
    return { streakCount: Math.max(streakCount, 0) + 1, lastActiveDay: today };
  }
  return { streakCount: 1, lastActiveDay: today };
}

export function liveStreak(streakCount: number, lastActiveDay: string | null, today = utcDay()): number {
  if (!lastActiveDay) return 0;
  if (lastActiveDay === today || lastActiveDay === shiftUtcDay(today, -1)) return streakCount;
  return 0;
}
