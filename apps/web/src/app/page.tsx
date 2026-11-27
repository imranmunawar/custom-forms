import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const features = [
  {
    title: 'Demo mode',
    body: 'In-memory storage with pre-loaded system fields and a published project budget form.',
    tone: 'brand' as const,
  },
  {
    title: 'System catalogue',
    body: 'Reuse protected system fields in your tenant forms without duplicating definitions.',
    tone: 'system' as const,
  },
  {
    title: 'Safe formulas',
    body: 'AST-based calculations validated on the server — no unsafe eval in the browser.',
    tone: 'success' as const,
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-brand-50/40 p-8 shadow-soft sm:p-10">
        <Badge tone="brand">Wurqi form engine</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Custom fields &amp; custom forms
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
          Build reusable fields, compose versioned forms, preview with the same runtime renderer, and capture
          submissions with formulas validated on the server.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/fields"
            className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          >
            Manage fields
          </Link>
          <Link
            href="/forms"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200"
          >
            Manage forms
          </Link>
        </div>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {features.map((f) => (
          <Card key={f.title} padding="md" className="h-full">
            <Badge tone={f.tone}>{f.title}</Badge>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.body}</p>
          </Card>
        ))}
      </section>
    </div>
  );
}