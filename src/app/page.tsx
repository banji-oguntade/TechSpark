import { Logo } from "@/components/Logo";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8">
      <Logo />
      <section className="card mt-10">
        <p className="eyebrow">Ages 10 to 13</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Learn JavaScript by doing.</h1>
        <p className="mt-3 text-muted">
          Short lessons. You predict, you write code, and you get feedback right away.
        </p>
      </section>
    </main>
  );
}
