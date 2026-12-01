import { describe, expect, it } from "vitest";
import { applyStreak, levelInfo, liveStreak, shiftUtcDay, xpToReachLevel } from "@/lib/game";

describe("levels", () => {
  it("follows the spec curve", () => {
    expect(xpToReachLevel(1)).toBe(0);
    expect(xpToReachLevel(2)).toBe(100);
    expect(xpToReachLevel(3)).toBe(250);
    expect(xpToReachLevel(4)).toBe(450);
    expect(xpToReachLevel(5)).toBe(700);
    expect(xpToReachLevel(6)).toBe(1000);
  });

  it("reports progress inside the current level", () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, intoLevel: 0, levelSize: 100, toNext: 100 });
    expect(levelInfo(100)).toMatchObject({ level: 2, intoLevel: 0, levelSize: 150, toNext: 150 });
    expect(levelInfo(140)).toMatchObject({ level: 2, intoLevel: 40, levelSize: 150, toNext: 110 });
  });
});

describe("streaks", () => {
  const today = "2026-11-30";

  it("keeps the same day at a minimum of 1", () => {
    expect(applyStreak(4, today, today)).toEqual({ streakCount: 4, lastActiveDay: today });
    expect(applyStreak(0, today, today)).toEqual({ streakCount: 1, lastActiveDay: today });
  });

  it("increments on the next UTC day and resets after a gap", () => {
    const yesterday = shiftUtcDay(today, -1);
    expect(applyStreak(3, yesterday, today)).toEqual({ streakCount: 4, lastActiveDay: today });
    expect(applyStreak(3, shiftUtcDay(today, -2), today)).toEqual({ streakCount: 1, lastActiveDay: today });
    expect(applyStreak(0, null, today)).toEqual({ streakCount: 1, lastActiveDay: today });
  });

  it("shows a live streak only for today or yesterday", () => {
    expect(liveStreak(4, today, today)).toBe(4);
    expect(liveStreak(4, shiftUtcDay(today, -1), today)).toBe(4);
    expect(liveStreak(4, shiftUtcDay(today, -2), today)).toBe(0);
    expect(liveStreak(4, null, today)).toBe(0);
  });
});
