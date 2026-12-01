import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { StudentLoginForm } from "@/components/StudentLoginForm";
import { getStudentId } from "@/lib/student-session";

export const dynamic = "force-dynamic";

export default async function StudentPage() {
  const studentId = await getStudentId();
  if (studentId) redirect("/learn");

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-8">
      <Logo />
      <section className="card mt-10">
        <p className="eyebrow">Students</p>
        <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm text-muted">Use the class code, username, and PIN from your parent or teacher.</p>
        <div className="mt-6">
          <StudentLoginForm />
        </div>
        <p className="mt-6 text-sm text-muted">
          <Link href="/signin" className="font-semibold text-ink underline">
            I am a parent or teacher
          </Link>
        </p>
      </section>
    </main>
  );
}
