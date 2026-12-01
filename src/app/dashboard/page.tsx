import { signOutAdult } from "@/app/actions/adult";
import { Logo } from "@/components/Logo";
import { requireAdult } from "@/lib/adult";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireAdult();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <Logo />
        <form action={signOutAdult}>
          <button className="btn btn-ghost" type="submit">
            Sign out
          </button>
        </form>
      </div>
      <section className="card mt-8">
        <p className="eyebrow">{user.role === "TEACHER" ? "Teacher" : "Parent"}</p>
        <h1 className="mt-2 text-2xl font-semibold">Dashboard</h1>
        <p className="mt-2 text-sm text-muted">Signed in as {user.email ?? user.name}</p>
      </section>
    </main>
  );
}
