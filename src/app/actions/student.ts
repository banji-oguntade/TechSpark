"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getLesson, isUnlocked, nextLesson } from "@/content";
import { db } from "@/lib/db";
import { applyStreak, levelInfo, liveStreak, utcDay } from "@/lib/game";
import { nextLockout } from "@/lib/lockout";
import { clearStudentSession, getStudent, setStudentSession } from "@/lib/student-session";

export type StudentLoginState = {
  error?: string;
  code?: string;
  username?: string;
};

const GENERIC = "That class code, username, or PIN is not right.";
const LOCKED = "Too many tries. Please wait 10 minutes and try again.";

export async function studentLogin(_prev: StudentLoginState, formData: FormData): Promise<StudentLoginState> {
  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase();
  const username = String(formData.get("username") ?? "")
    .trim()
    .toLowerCase();
  const pin = String(formData.get("pin") ?? "");
  const kept = { code, username };

  if (!code || !username || !/^\d{4}$/.test(pin)) return { ...kept, error: GENERIC };

  const classroom = await db.classroom.findUnique({ where: { code } });
  if (!classroom) return { ...kept, error: GENERIC };

  const student = await db.student.findUnique({
    where: { classroomId_username: { classroomId: classroom.id, username } },
  });
  if (!student) return { ...kept, error: GENERIC };

  const now = Date.now();
  if (student.lockedUntil && student.lockedUntil.getTime() > now) {
    return { ...kept, error: LOCKED };
  }

  const failedSoFar =
    student.lockedUntil && student.lockedUntil.getTime() <= now ? 0 : student.failedLogins;
  const matches = await bcrypt.compare(pin, student.pinHash);

  if (!matches) {
    const lock = nextLockout(failedSoFar);
    await db.student.update({
      where: { id: student.id },
      data: { failedLogins: lock.failedLogins, lockedUntil: lock.lockedUntil },
    });
    return { ...kept, error: lock.lockedUntil ? LOCKED : GENERIC };
  }

  await db.student.update({
    where: { id: student.id },
    data: { failedLogins: 0, lockedUntil: null },
  });
  await setStudentSession(student.id);
  redirect("/learn");
}

export async function studentLogout() {
  await clearStudentSession();
  redirect("/student");
}

export type SaveResult = {
  xpGained: number;
  totalXp: number;
  level: number;
  leveledUp: boolean;
  streak: number;
  nextSlug: string | null;
};

export async function saveProgress(input: {
  lessonSlug: string;
  stepIndex: number;
  attempt?: boolean;
  complete?: boolean;
  stepId?: string;
  code?: string;
  passed?: boolean;
}): Promise<SaveResult | null> {
  const student = await getStudent();
  if (!student) return null;
  const lesson = getLesson(input.lessonSlug);
  if (!lesson) return null;

  const completed = new Set(
    student.progress.filter((row) => row.status === "COMPLETED").map((row) => row.lessonSlug),
  );
  if (!isUnlocked(lesson.slug, completed)) return null;

  const today = utcDay();
  const streak = applyStreak(student.streakCount, student.lastActiveDay, today);
  const beforeLevel = levelInfo(student.xp).level;
  const existing = student.progress.find((row) => row.lessonSlug === lesson.slug);
  const stepIndex = Math.max(existing?.stepIndex ?? 0, Math.max(0, Math.floor(input.stepIndex)));
  const attempts = (existing?.attempts ?? 0) + (input.attempt ? 1 : 0);

  await db.lessonProgress.upsert({
    where: { studentId_lessonSlug: { studentId: student.id, lessonSlug: lesson.slug } },
    create: {
      studentId: student.id,
      lessonSlug: lesson.slug,
      stepIndex,
      attempts,
      status: "IN_PROGRESS",
    },
    update: { stepIndex, attempts },
  });

  if (input.stepId && typeof input.code === "string") {
    await db.submission.create({
      data: {
        studentId: student.id,
        lessonSlug: lesson.slug,
        stepId: input.stepId,
        code: input.code.slice(0, 20000),
        passed: Boolean(input.passed),
      },
    });
  }

  let xpGained = 0;
  if (input.complete) {
    const updated = await db.lessonProgress.updateMany({
      where: { studentId: student.id, lessonSlug: lesson.slug, status: "IN_PROGRESS" },
      data: { status: "COMPLETED", completedAt: new Date(), stepIndex, xpEarned: lesson.xp },
    });
    if (updated.count === 1) {
      xpGained = lesson.xp;
      await db.student.update({
        where: { id: student.id },
        data: { xp: { increment: lesson.xp } },
      });
    }
  }

  const fresh = await db.student.update({
    where: { id: student.id },
    data: { streakCount: streak.streakCount, lastActiveDay: streak.lastActiveDay },
  });
  const level = levelInfo(fresh.xp);

  return {
    xpGained,
    totalXp: fresh.xp,
    level: level.level,
    leveledUp: level.level > beforeLevel,
    streak: liveStreak(fresh.streakCount, fresh.lastActiveDay, today),
    nextSlug: nextLesson(lesson.slug)?.slug ?? null,
  };
}
