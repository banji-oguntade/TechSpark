"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { requireAdult } from "@/lib/adult";
import { uniqueClassCode } from "@/lib/codes";
import { db } from "@/lib/db";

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
