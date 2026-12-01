import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function requireAdult(options?: { allowNoRole?: boolean }): Promise<User> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect("/signin");

  const user = await db.user.findUnique({ where: { id } });
  if (!user) redirect("/signin");
  if (!user.role && !options?.allowNoRole) redirect("/onboarding");
  return user;
}
