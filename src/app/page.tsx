import Link from "next/link";
import { Logo } from "@/components/Logo";
import { units, upcomingUnits } from "@/content";

const steps = [
  {
    title: "Predict",
    body: "Read a few lines and say what they will print before you run them.",
  },
  {
    title: "Build",
    body: "Write the program. Hidden tests check it and tell you the first line that differs.",
  },
  {
    title: "Level up",
    body: "Earn XP, keep a streak, and unlock the next lesson when this one is finished.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <header className="flex flex-wrap items-center gap-3">
        <Logo />
        <nav className="ml-auto flex items-center gap-2">
          <Link className="btn btn-ghost" href="/student">
            Student sign in
          </Link>
          <Link className="btn btn-primary" href="/signin">
            Parent or teacher
          </Link>
        </nav>
      </header>

      <section className="mt-12 grid items-center gap-8 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Ages 10 to 13</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">Learn JavaScript by doing the next small thing.</h1>
          <p className="mt-4 text-lg text-muted">
            Short lessons. You predict, you write code, and you see what passed. No cartoons. No chat. A parent or teacher creates every account.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn btn-spark" href="/signin">
              Create a family
            </Link>
            <Link className="btn btn-ghost" href="/student">
              I have a class code
            </Link>
          </div>
        </div>
        <div className="card">
          <p className="eyebrow">Preview</p>
          <h2 className="mt-2 font-semibold">Hello, World</h2>
          <pre className="mt-4 overflow-x-auto rounded-lg bg-code p-3 font-mono text-sm text-paper">{`console.log("Hello, World");`}</pre>
          <ul className="mt-4 grid gap-2 text-sm">
            <li>Passed: Prints Hello, World.</li>
            <li>Failed: Line 1: expected &quot;Hello, World&quot; but got &quot;Hi&quot;.</li>
          </ul>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-semibold">How it works</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <article key={step.title} className="card">
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-semibold">Curriculum</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {units.map((unit) => (
            <article key={unit.id} className="card">
              <p className="eyebrow">Unit {unit.number} · Available</p>
              <h3 className="mt-1 font-semibold">{unit.title}</h3>
              <p className="mt-1 text-sm text-muted">{unit.description}</p>
              <p className="mt-2 text-sm">{unit.lessons.length} lessons</p>
            </article>
          ))}
          {upcomingUnits.map((unit) => (
            <article key={unit.number} className="card">
              <p className="eyebrow">Unit {unit.number} · Coming soon</p>
              <h3 className="mt-1 font-semibold">{unit.title}</h3>
              <p className="mt-1 text-sm text-muted">{unit.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="card mt-14">
        <h2 className="text-2xl font-semibold">Parents and teachers</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Students are under 13, so an adult creates every profile and records consent. TechSpark stores a nickname, a username, a hashed PIN, an avatar colour, lesson progress, and code submissions. It does not ask a child for an email, a photo, or a location. There is no chat and no public leaderboard. You can reset a PIN or permanently delete a student and their data.
        </p>
      </section>

      <footer className="mt-10 flex flex-wrap gap-4 pb-8 text-sm text-muted">
        <span>TechSpark</span>
        <Link href="/privacy" className="underline">
          Privacy
        </Link>
      </footer>
    </main>
  );
}
