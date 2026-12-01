import type { Lesson, Unit } from "@/content/types";
import { unit1Lessons } from "@/content/unit1";
import { unit2Lessons } from "@/content/unit2";
import { unit3Lessons } from "@/content/unit3";

export type { CodeTest, Lesson, Step, Unit } from "@/content/types";

export const units: Unit[] = [
  {
    id: "first-words",
    number: 1,
    title: "First Words",
    concept: "Logging, order, and comments",
    description: "Print lines, respect order, and leave notes in the code.",
    lessons: unit1Lessons,
  },
  {
    id: "variables",
    number: 2,
    title: "Variables",
    concept: "Names, math, and strings",
    description: "Store values, do math, join text, and update a score.",
    lessons: unit2Lessons,
  },
  {
    id: "decisions",
    number: 3,
    title: "Decisions",
    concept: "Booleans and if",
    description: "Compare values and choose what the program does next.",
    lessons: unit3Lessons,
  },
];

export const upcomingUnits: { number: number; title: string; description: string }[] = [
  { number: 4, title: "Loops", description: "for, while, and drawing patterns." },
  { number: 5, title: "Functions", description: "parameters, return, and reuse." },
  { number: 6, title: "Arrays", description: "lists and looping over lists." },
  { number: 7, title: "Objects", description: "properties and describing things." },
  { number: 8, title: "The Web Page", description: "DOM, events, and buttons." },
  { number: 9, title: "Debugging Like a Pro", description: "reading errors and systematic fixing." },
  { number: 10, title: "Thinking Like an Engineer", description: "decomposition, search, sort, and testing." },
  { number: 11, title: "Capstone", description: "build your own small game." },
];

export function allLessons(): Lesson[] {
  return units.flatMap((unit) => unit.lessons);
}

export function totalLessons(): number {
  return allLessons().length;
}

export function getLesson(slug: string): Lesson | undefined {
  return allLessons().find((lesson) => lesson.slug === slug);
}

export function isUnlocked(slug: string, completed: ReadonlySet<string>): boolean {
  const lessons = allLessons();
  const index = lessons.findIndex((lesson) => lesson.slug === slug);
  if (index < 0) return false;
  if (index === 0) return true;
  return completed.has(lessons[index - 1]?.slug ?? "");
}

export function nextLesson(slug: string): Lesson | null {
  const lessons = allLessons();
  const index = lessons.findIndex((lesson) => lesson.slug === slug);
  if (index < 0) return null;
  return lessons[index + 1] ?? null;
}

export function currentLesson(completed: ReadonlySet<string>): Lesson | null {
  return allLessons().find((lesson) => !completed.has(lesson.slug)) ?? null;
}
