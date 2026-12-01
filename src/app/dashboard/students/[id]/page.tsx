import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteStudentButton } from "@/components/DeleteStudentButton";
import { Logo } from "@/components/Logo";
import { ResetPinForm } from "@/components/ResetPinForm";
import { Avatar } from "@/components/Avatar";
import { units } from "@/content";
import { requireAdult } from "@/lib/adult";
import { db } from "@/lib/db";
import { studentSnapshot } from "@/lib/student-stats";

export const dynamic = "force-dynamic";

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAdult();
  const student = await db.student.findFirst({
    where: { id, classroom: { ownerId: user.id } },
    include: { progress: true, classroom: true },
  });
  if (!student) redirect("/dashboard");

  const stats = studentSnapshot(student);
  const progressBySlug = new Map(student.progress.map((row) => [row.lessonSlug, row]));

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8">
      <Logo href="/dashboard" />
      <p className="mt-6 text-sm">
        <Link href="/dashboard" className="font-semibold underline">
          Back to dashboard
        </Link>
      </p>

      <section className="card mt-4">
        <div className="flex items-center gap-3">
          <Avatar nickname={student.nickname} avatar={student.avatar} size={48} />
          <div>
            <h1 className="text-2xl font-semibold">{student.nickname}</h1>
            <p className="font-mono text-sm text-muted">
              {student.username} · {student.classroom.name}
            </p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted">Lessons</dt>
            <dd className="font-semibold">
              {stats.done}/{stats.total}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Level</dt>
            <dd className="font-semibold">{stats.level.level}</dd>
          </div>
          <div>
            <dt className="text-muted">XP</dt>
            <dd className="font-semibold">{student.xp}</dd>
          </div>
          <div>
            <dt className="text-muted">Streak</dt>
            <dd className="font-semibold">{stats.streak} days</dd>
          </div>
        </dl>
      </section>

      <section className="card mt-4">
        <h2 className="text-lg font-semibold">Lessons</h2>
        {units.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Lessons will show up here as the course is added.</p>
        ) : (
          <div className="mt-3 grid gap-4">
            {units.map((unit) => (
              <div key={unit.id}>
                <h3 className="font-semibold">
                  Unit {unit.number}: {unit.title}
                </h3>
                <ul className="mt-2 grid gap-2">
                  {unit.lessons.map((lesson) => {
                    const row = progressBySlug.get(lesson.slug);
                    const status = row?.status === "COMPLETED" ? "Completed" : row ? "In progress" : "Not started";
                    return (
                      <li key={lesson.slug} className="flex items-center justify-between gap-3 text-sm">
                        <span>
                          {lesson.boss ? "Boss: " : ""}
                          {lesson.title}
                        </span>
                        <span className="text-muted">
                          {status}
                          {row ? ` · ${row.attempts} failed runs` : ""}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card mt-4">
        <h2 className="text-lg font-semibold">Consent</h2>
        <p className="mt-2 text-sm">
          {student.consentType === "school" ? "School consent" : "Parent consent"} recorded{" "}
          {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(student.consentAt)}{" "}
          UTC by the adult who created this profile.
        </p>
      </section>

      <section className="card mt-4">
        <ResetPinForm studentId={student.id} />
      </section>

      <section className="card mt-4">
        <h2 className="text-lg font-semibold">Delete student</h2>
        <p className="mt-2 text-sm text-muted">This permanently removes the student, their progress, and their code submissions.</p>
        <div className="mt-3">
          <DeleteStudentButton studentId={student.id} />
        </div>
      </section>
    </main>
  );
}
