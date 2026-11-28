import Link from "next/link";

export default function Home() {
  return (
    <section className="py-16">
      <div className="mx-auto max-w-3xl text-center">
        <span className="badge bg-indigo-50 text-indigo-700">Now in public beta</span>
        <h1 className="mt-4 text-5xl font-bold tracking-tight text-slate-900">
          Project management built for teams that ship.
        </h1>
        <p className="mt-6 text-lg text-slate-600">
          Plan projects, assign work, and track delivery — with real-time collaboration and conflict-free editing.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/login" className="btn-primary px-6 py-3 text-base">Get started</Link>
          <Link href="/dashboard" className="btn-secondary px-6 py-3 text-base">View dashboard</Link>
        </div>
      </div>
    </section>
  );
}