"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nextLockout } from "@/lib/lockout";
import { clearStudentSession, setStudentSession } from "@/lib/student-session";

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
