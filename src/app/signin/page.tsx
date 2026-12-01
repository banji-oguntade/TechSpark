import Link from "next/link";
import { redirect } from "next/navigation";
import { signInWith } from "@/app/actions/adult";
import { auth } from "@/auth";
import { Logo } from "@/components/Logo";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user?.id) {
    const user = await db.user.findUnique({ where: { id: session.user.id } });
    redirect(user?.role ? "/dashboard" : "/onboarding");
  }

  const params = await searchParams;
  const google = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  const microsoft = Boolean(
    process.env.AUTH_MICROSOFT_ENTRA_ID_ID && process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
  );
  const dev = process.env.AUTH_DEV_LOGIN === "true" && process.env.NODE_ENV !== "production";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-8">
      <Logo />
      <section className="card mt-10">
        <p className="eyebrow">Adults</p>
        <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm text-muted">Parents and teachers sign in here. Students use a class code.</p>

        {params.error ? (
          <p className="mt-4 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">
            That sign-in did not work. Try again.
          </p>
        ) : null}

        <div className="mt-6 grid gap-3">
          {google ? (
            <form action={signInWith.bind(null, "google")}>
              <button className="btn btn-primary w-full" type="submit">
                Continue with Google
              </button>
            </form>
          ) : null}
          {microsoft ? (
            <form action={signInWith.bind(null, "microsoft-entra-id")}>
              <button className="btn btn-primary w-full" type="submit">
                Continue with Microsoft
              </button>
            </form>
          ) : null}
          {dev ? (
            <form action={signInWith.bind(null, "dev")} className="grid gap-3 border-t border-line pt-4">
              <div>
                <label className="label" htmlFor="dev-email">
                  Email
                </label>
                <input
                  className="input"
                  id="dev-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  data-testid="dev-email"
                />
              </div>
              <div>
                <label className="label" htmlFor="dev-name">
                  Name
                </label>
                <input className="input" id="dev-name" name="name" type="text" autoComplete="name" />
              </div>
              <button className="btn btn-spark" type="submit" data-testid="dev-login">
                Continue
              </button>
            </form>
          ) : null}
        </div>

        <p className="mt-6 text-sm text-muted">
          <Link href="/student" className="font-semibold text-ink underline">
            I am a student
          </Link>
        </p>
        <p className="mt-3 text-sm text-muted">
          <Link href="/privacy" className="underline">
            Privacy
          </Link>
        </p>
      </section>
    </main>
  );
}
