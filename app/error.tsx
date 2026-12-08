'use client'; // Error boundaries must be Client Components

import { useEffect } from 'react';
import Link from 'next/link';

// Root error page (Figma 129:4084). Next.js 16 passes `retry` (stable
// since 16.3) to re-fetch and re-render the failed segment.
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <img src="/logo.png" alt="BachelorsNest logo" className="mx-auto h-20 w-auto" />
      <p className="mt-6 font-display text-6xl font-black tracking-tight text-brand-action">500</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-ink">Something went wrong</h1>
      <p className="mt-2 text-muted">
        We couldn’t load this page. Try again — if it keeps happening, write to{' '}
        <a href="mailto:contact.bachelorsnest@gmail.com" className="font-medium text-brand-link hover:underline">
          contact.bachelorsnest@gmail.com
        </a>{' '}
        and tell us what you were doing.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          onClick={() => retry()}
          className="rounded-lg bg-brand-action px-6 py-3 font-semibold text-on-dark hover:opacity-90"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-lg border border-line px-6 py-3 font-semibold text-ink hover:border-brand-action"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
