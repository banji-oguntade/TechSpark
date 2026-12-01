import { redirect } from "next/navigation";
import { studentLogout } from "@/app/actions/student";
import { Logo } from "@/components/Logo";
import { getStudent } from "@/lib/student-session";

export const dynamic = "force-dynamic";

export default async function LearnPage() {
  const student = await getStudent();
  if (!student) redirect("/student");

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <Logo href="/learn" />
        <form action={studentLogout}>
          <button className="btn btn-ghost" type="submit">
            Sign out
          </button>
        </form>
      </div>
      <section className="card mt-8">
        <h1 className="text-2xl font-semibold">Hi, {student.nickname}</h1>
        <p className="mt-2 text-sm text-muted">Your lessons will show up on this map.</p>
      </section>
    </main>
  );
}
