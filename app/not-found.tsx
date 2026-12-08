import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This page wandered off. Find bachelor-friendly stays on BachelorsNest instead.',
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <img src="/logo.png" alt="BachelorsNest logo" className="mx-auto h-20 w-auto" />
      <p className="mt-6 font-display text-6xl font-black tracking-tight text-brand-action">404</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-ink">This page doesn’t exist</h1>
      <p className="mt-2 text-muted">
        The link you followed may be broken, or the listing was removed. Try searching
        instead — most stays are one search away.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-lg bg-brand-action px-6 py-3 font-semibold text-on-dark hover:opacity-90"
        >
          Go home
        </Link>
        <Link
          href="/search"
          className="rounded-lg border border-line px-6 py-3 font-semibold text-ink hover:border-brand-action"
        >
          Find a stay
        </Link>
      </div>
    </div>
  );
}
