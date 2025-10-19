import Link from "next/link";

export default function HomePage() {
  return (
    <div className="grid gap-6">
      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 shadow">
        <h2 className="text-lg font-semibold text-white">Welcome to EatAZ X Engine</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Capture POS insights, transform them into high-performing X content, and learn from every
          post. Start by importing recent insights or reviewing drafted candidates.
        </p>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/insights"
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-brand-500 hover:bg-slate-900"
        >
          <h3 className="text-base font-semibold text-white">Insights</h3>
          <p className="mt-2 text-sm text-slate-300">
            Add, import, and sync business learnings. Each insight is tracked two-way with Google
            Sheets.
          </p>
        </Link>
        <Link
          href="/candidates"
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-brand-500 hover:bg-slate-900"
        >
          <h3 className="text-base font-semibold text-white">Candidates</h3>
          <p className="mt-2 text-sm text-slate-300">
            Review generated posts and threads, score their virality potential, and approve the best.
          </p>
        </Link>
        <Link
          href="/posts"
          className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-brand-500 hover:bg-slate-900"
        >
          <h3 className="text-base font-semibold text-white">Posts &amp; Analysis</h3>
          <p className="mt-2 text-sm text-slate-300">
            Schedule approved drafts, track outcomes, and learn which hooks or formats drive impact.
          </p>
        </Link>
      </div>
    </div>
  );
}
