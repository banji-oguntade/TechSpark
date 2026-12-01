import Link from "next/link";
import { signOutAdult } from "@/app/actions/adult";
import { AddStudentForm } from "@/components/AddStudentForm";
import { DeleteAccountButton } from "@/components/DeleteAccountButton";
import { Avatar } from "@/components/Avatar";
import { CreateClassForm } from "@/components/CreateClassForm";
import { Logo } from "@/components/Logo";
import { requireAdult } from "@/lib/adult";
import { db } from "@/lib/db";
import { studentSnapshot } from "@/lib/student-stats";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireAdult();
  const classrooms = await db.classroom.findMany({
    where: { ownerId: user.id },
    include: { students: { include: { progress: true }, orderBy: { nickname: "asc" } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <Logo />
        <form action={signOutAdult}>
          <button className="btn btn-ghost" type="submit">
            Sign out
          </button>
        </form>
      </div>

      <div className="mt-8 flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{user.role === "TEACHER" ? "Teacher" : "Parent"}</p>
          <h1 className="mt-1 text-2xl font-semibold">Dashboard</h1>
        </div>
      </div>

      {user.role === "TEACHER" ? (
        <div className="mt-6">
          <CreateClassForm />
        </div>
      ) : null}

      <div className="mt-6 grid gap-6">
        {classrooms.length === 0 ? (
          <section className="card">
            <h2 className="text-lg font-semibold">No classes yet</h2>
            <p className="mt-2 text-sm text-muted">Create a class, then add students with a nickname and a PIN.</p>
          </section>
        ) : null}

        {classrooms.map((classroom) => (
          <section key={classroom.id} className="card">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">{classroom.kind === "FAMILY" ? "Family" : "Class"}</p>
                <h2 className="mt-1 text-xl font-semibold">{classroom.name}</h2>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Class code</p>
                <p className="font-mono text-3xl font-semibold tracking-widest" data-testid="class-code">
                  {classroom.code}
                </p>
              </div>
            </div>

            {classroom.students.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No students yet.</p>
            ) : (
              <>
                <ul className="mt-4 grid gap-3 md:hidden">
                  {classroom.students.map((student) => {
                    const stats = studentSnapshot(student);
                    return (
                      <li key={student.id} className="rounded-xl border border-line p-3">
                        <StudentSummary student={student} stats={stats} />
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-4 hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-muted">
                        <th className="py-2 pr-3 font-semibold">Student</th>
                        <th className="py-2 pr-3 font-semibold">Username</th>
                        <th className="py-2 pr-3 font-semibold">Progress</th>
                        <th className="py-2 pr-3 font-semibold">Current lesson</th>
                        <th className="py-2 pr-3 font-semibold">Help</th>
                        <th className="py-2 pr-3 font-semibold">Level</th>
                        <th className="py-2 pr-3 font-semibold">Streak</th>
                        <th className="py-2 font-semibold">Last active</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classroom.students.map((student) => {
                        const stats = studentSnapshot(student);
                        return (
                          <tr key={student.id} className="border-b border-line last:border-0">
                            <td className="py-3 pr-3">
                              <Link href={`/dashboard/students/${student.id}`} className="inline-flex items-center gap-2 font-semibold">
                                <Avatar nickname={student.nickname} avatar={student.avatar} size={32} />
                                {student.nickname}
                              </Link>
                            </td>
                            <td className="py-3 pr-3 font-mono">{student.username}</td>
                            <td className="py-3 pr-3">
                              <Progress done={stats.done} total={stats.total} />
                            </td>
                            <td className="py-3 pr-3">{stats.currentTitle}</td>
                            <td className="py-3 pr-3">{stats.needsHelp ? "Needs help" : "On track"}</td>
                            <td className="py-3 pr-3">
                              Level {stats.level.level} · {student.xp} XP
                            </td>
                            <td className="py-3 pr-3">{stats.streak} day streak</td>
                            <td className="py-3">{student.lastActiveDay ?? "Not yet"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <details className="mt-4 rounded-xl border border-line p-3">
              <summary className="cursor-pointer font-semibold" data-testid="add-student-toggle">
                Add a student
              </summary>
              <AddStudentForm classroomId={classroom.id} />
            </details>
          </section>
        ))}
      </div>

      <section className="card mt-8">
        <h2 className="text-lg font-semibold">Delete my account</h2>
        <p className="mt-2 text-sm text-muted">
          This permanently removes your login, your classes, and every student in them.
        </p>
        <div className="mt-3">
          <DeleteAccountButton />
        </div>
      </section>
    </main>
  );
}

function Progress({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div>
      <div
        className="h-2 w-28 rounded-full bg-line"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label={`${done} of ${total} lessons`}
      >
        <div className="h-full rounded-full bg-good" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-xs text-muted" data-testid="progress-count">
        {done}/{total}
      </p>
    </div>
  );
}

function StudentSummary({
  student,
  stats,
}: {
  student: { id: string; nickname: string; username: string; avatar: string; xp: number; lastActiveDay: string | null };
  stats: ReturnType<typeof studentSnapshot>;
}) {
  return (
    <div className="grid gap-2">
      <Link href={`/dashboard/students/${student.id}`} className="inline-flex items-center gap-2 font-semibold">
        <Avatar nickname={student.nickname} avatar={student.avatar} size={32} />
        {student.nickname}
      </Link>
      <p className="font-mono text-sm">{student.username}</p>
      <Progress done={stats.done} total={stats.total} />
      <p className="text-sm">Current: {stats.currentTitle}</p>
      <p className="text-sm">{stats.needsHelp ? "Needs help" : "On track"}</p>
      <p className="text-sm">
        Level {stats.level.level} · {student.xp} XP
      </p>
      <p className="text-sm">{stats.streak} day streak</p>
      <p className="text-sm">Last active: {student.lastActiveDay ?? "Not yet"}</p>
    </div>
  );
}
