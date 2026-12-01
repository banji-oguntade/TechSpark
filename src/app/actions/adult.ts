"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { requireAdult } from "@/lib/adult";
import { AVATAR_KEYS } from "@/lib/avatars";
import { uniqueClassCode } from "@/lib/codes";
import { db } from "@/lib/db";

export type ActionState = {
  error?: string;
  message?: string;
};

const studentSchema = z.object({
  nickname: z.string().trim().min(1).max(30),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/),
  pin: z.string().regex(/^\d{4}$/),
  avatar: z.enum(AVATAR_KEYS),
  consent: z.literal("on"),
  classroomId: z.string().min(1),
});

export async function signInWith(provider: string, formData?: FormData) {
  try {
    if (provider === "dev") {
      await signIn("dev", {
        email: String(formData?.get("email") ?? ""),
        name: String(formData?.get("name") ?? ""),
        redirectTo: "/dashboard",
      });
    } else {
      await signIn(provider, { redirectTo: "/dashboard" });
    }
  } catch (error) {
    if (error instanceof AuthError) redirect("/signin?error=1");
    throw error;
  }
}

export async function signOutAdult() {
  await signOut({ redirectTo: "/" });
}

export async function chooseRole(formData: FormData) {
  const user = await requireAdult({ allowNoRole: true });
  if (user.role) redirect("/dashboard");

  const role = String(formData.get("role") ?? "");
  if (role !== "PARENT" && role !== "TEACHER") redirect("/onboarding");

  await db.user.update({
    where: { id: user.id },
    data: { role },
  });

  if (role === "PARENT") {
    await db.classroom.create({
      data: {
        name: "My family",
        code: await uniqueClassCode(),
        kind: "FAMILY",
        ownerId: user.id,
      },
    });
  }

  redirect("/dashboard");
}

export async function createClassroom(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdult();
  if (user.role !== "TEACHER") return { error: "Only teachers can create a class." };

  const name = z.string().trim().min(2).max(40).safeParse(String(formData.get("name") ?? ""));
  if (!name.success) return { error: "Class name must be 2 to 40 characters." };

  const classroom = await db.classroom.create({
    data: {
      name: name.data,
      code: await uniqueClassCode(),
      kind: "CLASS",
      ownerId: user.id,
    },
  });

  return { message: `${classroom.name} is ready. Class code: ${classroom.code}.` };
}

export async function addStudent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdult();
  const parsed = studentSchema.safeParse({
    nickname: formData.get("nickname"),
    username: formData.get("username"),
    pin: formData.get("pin"),
    avatar: formData.get("avatar"),
    consent: formData.get("consent"),
    classroomId: formData.get("classroomId"),
  });

  if (!parsed.success) {
    const consentMissing = formData.get("consent") !== "on";
    if (consentMissing) return { error: "Tick the consent box before adding a student." };
    return { error: "Check the nickname, username, PIN, and avatar. Usernames are 3 to 20 letters, numbers, or underscores. PIN is 4 digits." };
  }

  const classroom = await db.classroom.findFirst({
    where: { id: parsed.data.classroomId, ownerId: user.id },
  });
  if (!classroom) return { error: "That class was not found." };

  const username = parsed.data.username;
  const taken = await db.student.findUnique({
    where: { classroomId_username: { classroomId: classroom.id, username } },
  });
  if (taken) return { error: "That username is already used in this class." };

  const pinHash = await bcrypt.hash(parsed.data.pin, 10);
  await db.student.create({
    data: {
      nickname: parsed.data.nickname,
      username,
      pinHash,
      avatar: parsed.data.avatar,
      classroomId: classroom.id,
      consentAt: new Date(),
      consentById: user.id,
      consentType: classroom.kind === "FAMILY" ? "parent" : "school",
    },
  });

  return {
    message: `${parsed.data.nickname} can sign in with class code ${classroom.code} and username ${username}.`,
  };
}

export async function resetPin(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdult();
  const id = String(formData.get("id") ?? "");
  const pin = String(formData.get("pin") ?? "");
  if (!/^\d{4}$/.test(pin)) return { error: "PIN must be 4 digits." };

  const student = await db.student.findFirst({
    where: { id, classroom: { ownerId: user.id } },
  });
  if (!student) return { error: "That student was not found." };

  await db.student.update({
    where: { id: student.id },
    data: {
      pinHash: await bcrypt.hash(pin, 10),
      failedLogins: 0,
      lockedUntil: null,
    },
  });

  return { message: "PIN updated. Failed tries were cleared." };
}

export async function deleteMyAccount() {
  const user = await requireAdult();
  await db.user.delete({ where: { id: user.id } });
  await signOut({ redirectTo: "/" });
}

export async function deleteStudent(formData: FormData) {
  const user = await requireAdult();
  const id = String(formData.get("id") ?? "");
  const student = await db.student.findFirst({
    where: { id, classroom: { ownerId: user.id } },
  });
  if (!student) redirect("/dashboard");
  await db.student.delete({ where: { id: student.id } });
  redirect("/dashboard");
}
