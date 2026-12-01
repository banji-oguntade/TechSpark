import Link from "next/link";
import { redirect } from "next/navigation";
import { studentLogout } from "@/app/actions/student";
import { Avatar } from "@/components/Avatar";
import { Logo } from "@/components/Logo";
import { currentLesson, isUnlocked, totalLessons, units, upcomingUnits } from "@/content";
import { levelInfo, liveStreak } from "@/lib/game";
import { getStudent } from "@/lib/student-session";

export const dynamic = "force-dynamic";

export default async function LearnPage() {
  const student = await getStudent();
  if (!student) redirect("/student");

  const completed = new Set(
    student.progress.filter((row) => row.status === "COMPLETED").map((row) => row.lessonSlug),
  );
  const current = currentLesson(completed);
  const level = levelInfo(student.xp);
  const streak = liveStreak(student.streakCount, student.lastActiveDay);
  const width = level.levelSize === 0 ? 0 : Math.round((level.intoLevel / level.levelSize) * 100);

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-6">
      <header className="flex flex-wrap items-center gap-3">
        <Logo href="/learn" />
        <div className="ml-auto flex items-center gap-3">
          <p className="text-sm font-semibold" aria-label={`${streak} day streak`}>
            <span aria-hidden="true">🔥</span> {streak}
          </p>
          <div className="w-28">
            <p className="text-xs font-semibold text-muted">Level {level.level}</p>
            <div
              className="mt-1 h-2 rounded-full bg-line"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={level.levelSize}
              aria-valuenow={level.intoLevel}
              aria-label={`Level ${level.level}`}
            >
              <div className="h-full rounded-full bg-spark" style={{ width: `${width}%` }} />
            </div>
          </div>
          <details className="relative">
            <summary className="cursor-pointer list-none rounded-full" aria-label={`${student.nickname} menu`}>
              <Avatar nickname={student.nickname} avatar={student.avatar} />
            </summary>
            <div className="card absolute right-0 z-10 mt-2 w-48">
              <p className="font-semibold">{student.nickname}</p>
              <form action={studentLogout} className="mt-3">
                <button className="btn btn-ghost w-full" type="submit">
                  Sign out
                </button>
              </form>
            </div>
          </details>
        </div>
      </header>

      <section className="card mt-6">
        <p className="eyebrow">Continue</p>
        {current ? (
          <>
            <h1 className="mt-2 text-xl font-semibold">{current.title}</h1>
            <p className="mt-1 text-sm text-muted">{current.summary}</p>
            <Link className="btn btn-spark mt-4" href={`/learn/${current.slug}`}>
              Continue
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-2 text-xl font-semibold">You finished the lessons that are open.</h1>
            <p className="mt-1 text-sm text-muted">
              {completed.size}/{totalLessons()} complete.
            </p>
          </>
        )}
      </section>

      <div className="mt-6 grid gap-4">
        {units.map((unit) => (
          <section key={unit.id} className="card">
            <p className="eyebrow">Unit {unit.number}</p>
            <h2 className="mt-1 text-lg font-semibold">{unit.title}</h2>
            <p className="mt-1 text-sm text-muted">{unit.description}</p>
            <ol className="mt-4 grid gap-2">
              {unit.lessons.map((lesson) => {
                const unlocked = isUnlocked(lesson.slug, completed);
                const done = completed.has(lesson.slug);
                const isCurrent = current?.slug === lesson.slug;
                const status = done ? "Done" : !unlocked ? "Locked" : isCurrent ? "Current" : "Open";
                const className = "flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-3 text-sm";
                const label = (
                  <span>
                    {lesson.boss ? "Boss · " : ""}
                    {lesson.title}
                    <span className="mt-1 block text-xs text-muted">
                      {status}
                      {lesson.boss ? " · ★" : ""}
                    </span>
                  </span>
                );
                if (!unlocked) {
                  return (
                    <li key={lesson.slug} className={`${className} text-muted`}>
                      {label}
                      <span aria-hidden="true">🔒</span>
                    </li>
                  );
                }
                return (
                  <li key={lesson.slug}>
                    <Link href={`/learn/${lesson.slug}`} className={`${className} ${done ? "bg-good-soft" : isCurrent ? "bg-spark-soft" : "bg-card"}`}>
                      {label}
                      <span aria-hidden="true">{done ? "✓" : lesson.boss ? "★" : "→"}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}

        {upcomingUnits.map((unit) => (
          <section key={unit.number} className="card opacity-80">
            <p className="eyebrow">Unit {unit.number}</p>
            <h2 className="mt-1 text-lg font-semibold">{unit.title}</h2>
            <p className="mt-1 text-sm text-muted">{unit.description}</p>
            <p className="mt-3 text-sm font-semibold">Coming soon</p>
          </section>
        ))}
      </div>
    </main>
  );
}
