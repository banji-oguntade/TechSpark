import { describe, expect, it } from "vitest";
import { applyStreak, levelInfo, liveStreak, shiftUtcDay, xpToReachLevel } from "@/lib/game";
import { runUserCode } from "@/lib/runner/core";
import { friendlyError, gradeAll, groupTests } from "@/lib/runner/grade";
import type { CodeTest } from "@/content/types";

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

describe("runner", () => {
  it("formats logs like a console and caps them", () => {
    const result = runUserCode(
      'console.log("Hello"); console.log([1, "b"]); console.log({ x: 2 });',
      [],
    );
    expect(result.logs).toEqual(["Hello", "[1, 'b']", "{ x: 2 }"]);
  });

  it("ignores trailing spaces and names the first wrong line", () => {
    const tests: CodeTest[] = [{ type: "output", label: "Greeting", lines: ["Hello"] }];
    const graded = gradeAll('console.log("Hi");', tests);
    expect(graded[0]?.passed).toBe(false);
    expect(graded[0]?.detail).toBe('Line 1: expected "Hello" but got "Hi"');
    expect(gradeAll('console.log("Hello   ");', tests)[0]?.passed).toBe(true);
  });

  it("groups tests by setup and evaluates checks in that scope", () => {
    const tests: CodeTest[] = [
      { type: "output", label: "ten", lines: ["10"] },
      { type: "output", label: "two", lines: ["2"], setup: "let n = 2;" },
      { type: "check", label: "big", expr: "n > 5" },
    ];
    const groups = groupTests(tests, "let n = 10;");
    expect(groups.map((group) => group.setup)).toEqual(["let n = 10;", "let n = 2;"]);
    const graded = gradeAll("console.log(n);", tests, "let n = 10;");
    expect(graded.map((item) => item.passed)).toEqual([true, true, true]);
  });

  it("does not reach the network", () => {
    const blocked = runUserCode('fetch("https://example.com")', []);
    expect(blocked.error).toMatch(/fetch/i);
    const hidden = runUserCode('globalThis.fetch("https://example.com")', []);
    expect(hidden.error).toBeTruthy();
    const isolated = new Function(`return (${runUserCode.toString()})`)() as typeof runUserCode;
    expect(isolated('console.log("ok")', []).logs).toEqual(["ok"]);
  });
});

describe("friendly errors", () => {
  it("explains common mistakes in kid language", () => {
    expect(friendlyError("foo is not defined")).toContain("doesn't know what `foo` is");
    expect(friendlyError("Assignment to constant variable.")).toContain("Use `let`");
    expect(friendlyError("Unexpected token '}'")).toContain("punctuation");
    expect(friendlyError("timeout")).toBe("Check for a loop that never stops.");
    const crashed = runUserCode("console.log(missingName);", []);
    expect(friendlyError(crashed.error ?? "")).toContain("`missingName`");
    const frozen = runUserCode('const lives = 3; lives = 4;', []);
    expect(friendlyError(frozen.error ?? "")).toContain("Use `let`");
  });
});
