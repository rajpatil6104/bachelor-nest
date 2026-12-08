import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About BachelorsNest',
  description:
    'BachelorsNest helps bachelors find PGs, hostels, rooms and flats where they are actually welcome — live vacancies, zero brokerage, direct from owners.',
};

const STEPS = [
  {
    n: '1',
    title: 'Search',
    text: 'Pick a city and a budget. Stays start at ₹4,500 a bed.',
  },
  {
    n: '2',
    title: 'Check live vacancy',
    text: 'Bed counts come from the owner, not a guess.',
  },
  {
    n: '3',
    title: 'Contact and move in',
    text: 'Book a visit, meet the owner, and pay them directly. Nothing to us.',
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-sm text-grey-500">
        <Link href="/" className="text-brand-link hover:underline">
          Home
        </Link>{' '}
        / About
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">About BachelorsNest</h1>
      <p className="mt-4 leading-relaxed text-muted">
        BachelorsNest helps bachelors find PGs, hostels, rooms and flats where they are
        actually welcome. Too many listings still say “family only”. We only list owners who
        welcome bachelors — and we check their ID before they can list.
      </p>

      <section>
        <h2 className="mt-8 font-display text-xl font-semibold text-ink">How it works</h2>
        <ol className="mt-4 space-y-3">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-3 rounded-xl border border-line bg-white p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-action text-sm font-bold text-on-dark">
                {s.n}
              </span>
              <div>
                <p className="font-display font-semibold text-ink">{s.title}</p>
                <p className="text-sm leading-relaxed text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mt-8 font-display text-xl font-semibold text-ink">Where we are</h2>
        <p className="mt-2 leading-relaxed text-muted">
          Stays across Pune, Bengaluru, Mumbai and Hyderabad, with Delhi and Chennai coming
          next. Every listing shows live bed counts, the deposit, and the house rules up front.
        </p>
      </section>

      <section>
        <h2 className="mt-8 font-display text-xl font-semibold text-ink">For owners</h2>
        <p className="mt-2 leading-relaxed text-muted">
          List your property — free. No commission, no middlemen — tenants pay you directly.
          Add your building in minutes: address proof, details, photos, rooms, amenities and
          rules, then our team reviews it within 24–48 hours.
        </p>
        <p className="mt-3">
          <Link
            href="/owner"
            className="inline-block rounded-lg bg-brand-action px-5 py-2.5 text-sm font-semibold text-on-dark hover:opacity-90"
          >
            List your property
          </Link>
        </p>
      </section>

      <section>
        <h2 className="mt-8 font-display text-xl font-semibold text-ink">Talk to us</h2>
        <p className="mt-2 leading-relaxed text-muted">
          Questions, feedback, or a listing to report? Write to{' '}
          <a href="mailto:contact.bachelorsnest@gmail.com" className="font-medium text-brand-link hover:underline">
            contact.bachelorsnest@gmail.com
          </a>{' '}
          — a real person replies within 1 working day.
        </p>
      </section>
    </div>
  );
}
