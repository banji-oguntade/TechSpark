import { redirect } from "next/navigation";
import { chooseRole, signOutAdult } from "@/app/actions/adult";
import { Logo } from "@/components/Logo";
import { requireAdult } from "@/lib/adult";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await requireAdult({ allowNoRole: true });
  if (user.role) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-8">
      <Logo />
      <section className="card mt-10">
        <p className="eyebrow">Welcome</p>
        <h1 className="mt-2 text-2xl font-semibold">How will you use TechSpark?</h1>
        <p className="mt-2 text-sm text-muted">You only choose this once.</p>
        <form action={chooseRole} className="mt-6 grid gap-3">
          <button className="btn btn-primary" type="submit" name="role" value="PARENT" data-testid="role-parent">
            I&apos;m a parent
          </button>
          <button className="btn btn-ghost" type="submit" name="role" value="TEACHER" data-testid="role-teacher">
            I&apos;m a teacher
          </button>
        </form>
        <form action={signOutAdult} className="mt-4">
          <button className="btn btn-ghost" type="submit">
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}
