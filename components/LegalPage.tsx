import type { ReactNode } from 'react';

// Shared shell for the legal pages (Privacy, Terms, Cookies) so they
// read consistently. Pure server component — no client JavaScript.
export default function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-ink">{title}</h1>
      <p className="mt-1 text-sm text-grey-500">Last updated: 8 December 2026</p>
      <p className="mt-4 leading-relaxed text-muted">{intro}</p>
      {children}
    </div>
  );
}

export function LegalSection({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="mt-8 font-display text-xl font-semibold text-ink">{heading}</h2>
      <div className="mt-2 space-y-2 leading-relaxed text-muted">
        {children}
      </div>
    </section>
  );
}
