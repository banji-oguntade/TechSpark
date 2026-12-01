import { describe, expect, it } from "vitest";
import { allLessons } from "@/content";
import { gradeAll } from "@/lib/runner/grade";

describe("curriculum", () => {
  const lessons = allLessons();

  it("ships the first 13 lessons", () => {
    expect(lessons).toHaveLength(13);
    expect(lessons.filter((lesson) => lesson.boss)).toHaveLength(3);
  });

  for (const lesson of lessons) {
    it(`${lesson.slug} mixes explain, predict, and code`, () => {
      expect(lesson.steps.length).toBeGreaterThanOrEqual(4);
      expect(lesson.steps.length).toBeLessThanOrEqual(6);
      expect(lesson.steps.some((step) => step.kind === "explain")).toBe(true);
      expect(lesson.steps.some((step) => step.kind === "predict")).toBe(true);
      expect(lesson.steps.some((step) => step.kind === "code")).toBe(true);
      for (const step of lesson.steps) {
        if (step.kind !== "predict") continue;
        expect(step.answer).toBeGreaterThanOrEqual(0);
        expect(step.answer).toBeLessThan(step.options.length);
      }
    });

    for (const step of lesson.steps) {
      if (step.kind !== "code") continue;
      it(`${lesson.slug} / ${step.id} solution passes and starter fails`, () => {
        expect(step.hints.length).toBeGreaterThanOrEqual(2);
        expect(step.hints.length).toBeLessThanOrEqual(3);
        const solved = gradeAll(step.solution, step.tests, step.setup);
        expect(solved.filter((item) => !item.passed).map((item) => item.detail)).toEqual([]);
        const started = gradeAll(step.starter, step.tests, step.setup);
        expect(started.some((item) => !item.passed)).toBe(true);
      });
    }
  }
});
