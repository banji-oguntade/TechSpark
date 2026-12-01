import type { ProgressStatus } from "@prisma/client";
import { currentLesson, getLesson, totalLessons } from "@/content";
import { levelInfo, liveStreak, utcDay } from "@/lib/game";

type ProgressRow = {
  lessonSlug: string;
  status: ProgressStatus;
  attempts: number;
};

export function studentSnapshot(
  student: { xp: number; streakCount: number; lastActiveDay: string | null; progress: ProgressRow[] },
  today = utcDay(),
) {
  const completed = new Set(
    student.progress.filter((row) => row.status === "COMPLETED").map((row) => row.lessonSlug),
  );
  const current = currentLesson(completed);
  const currentProgress = current
    ? student.progress.find((row) => row.lessonSlug === current.slug)
    : undefined;
  const total = totalLessons();
  const done = allCompletedInCatalog(completed);

  return {
    done,
    total,
    currentTitle: total === 0 ? "No lessons yet" : (current?.title ?? "All lessons complete"),
    currentSlug: current?.slug ?? null,
    needsHelp: (currentProgress?.attempts ?? 0) >= 5,
    level: levelInfo(student.xp),
    streak: liveStreak(student.streakCount, student.lastActiveDay, today),
    completed,
  };
}

function allCompletedInCatalog(completed: ReadonlySet<string>): number {
  let count = 0;
  for (const slug of completed) {
    if (getLesson(slug)) count += 1;
  }
  return count;
}
