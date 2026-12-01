export type LessonMeta = {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  xp: number;
  boss?: boolean;
};

export type UnitMeta = {
  id: string;
  number: number;
  title: string;
  concept: string;
  description: string;
  lessons: LessonMeta[];
};

export const units: UnitMeta[] = [];

export const upcomingUnits: { number: number; title: string; description: string }[] = [];

export function allLessons(): LessonMeta[] {
  return units.flatMap((unit) => unit.lessons);
}

export function totalLessons(): number {
  return allLessons().length;
}

export function getLesson(slug: string): LessonMeta | undefined {
  return allLessons().find((lesson) => lesson.slug === slug);
}

export function isUnlocked(slug: string, completed: ReadonlySet<string>): boolean {
  const lessons = allLessons();
  const index = lessons.findIndex((lesson) => lesson.slug === slug);
  if (index < 0) return false;
  if (index === 0) return true;
  return completed.has(lessons[index - 1].slug);
}

export function nextLesson(slug: string): LessonMeta | null {
  const lessons = allLessons();
  const index = lessons.findIndex((lesson) => lesson.slug === slug);
  if (index < 0) return null;
  return lessons[index + 1] ?? null;
}

export function currentLesson(completed: ReadonlySet<string>): LessonMeta | null {
  return allLessons().find((lesson) => !completed.has(lesson.slug)) ?? null;
}
