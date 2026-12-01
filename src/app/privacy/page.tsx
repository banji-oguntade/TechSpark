import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <Logo />
      <article className="card mt-8">
        <p className="eyebrow">Privacy</p>
        <h1 className="mt-2 text-3xl font-semibold">How TechSpark handles data</h1>
        <div className="mt-4 grid gap-4 text-sm leading-6">
          <p>
            Adults sign in with Google, or with Microsoft when that option is configured. Students never sign in with Google and never enter an email address.
          </p>
          <p>
            An adult creates each student and records consent. TechSpark stores the child&apos;s nickname, username, hashed PIN, avatar colour, lesson progress, and code submissions. It does not ask for a real name, email, photo, or location.
          </p>
          <p>There is no chat, no comments, and no public leaderboard.</p>
          <p>
            The adult who owns a class can reset a student PIN or permanently delete that student and their progress. An adult can also delete their own account, which removes their classes and the students in them.
          </p>
          <p>
            <Link href="/" className="font-semibold underline">
              Back to home
            </Link>
          </p>
        </div>
      </article>
    </main>
  );
}