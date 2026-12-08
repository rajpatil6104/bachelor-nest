import Link from 'next/link';
import { connection } from 'next/server';
import {
  ArrowRight,
  BedDouble,
  Building2,
  Info,
  KeyRound,
  MessageCircle,
  Search,
  ShieldCheck,
} from 'lucide-react';
import ListingCard from '@/components/ListingCard';
import OwnerRedirect from '@/components/OwnerRedirect';
import RecentlyViewed from '@/components/RecentlyViewed';
import { getListings, isDemoListing } from '@/lib/db';

// Figma Home 32:140 (organised Tenant flow page). Photo hero with the
// Figma hero image (decorative lifestyle photo — NOT a listing photo, so
// a stock photo is honest here), one headline + supporting line, search
// bar (city + property type + max budget), city chips, Featured stays
// (first 6 getListings), merged trust + How-it-works, city quick-links
// WITHOUT counts, owner band, FAQ. No testimonials (invented people,
// audit §B2), no "Near me" chips (no geolocation search).
export const instant = false;

const HERO_CITIES = ['Pune', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Delhi', 'Chennai'];

const TRUST = [
  {
    icon: ShieldCheck,
    title: 'Every owner is ID-checked',
    text: 'No one lists here until we have seen their government ID.',
  },
  {
    icon: Building2,
    title: '₹0 Zero brokerage',
    text: 'You pay the owner directly. We never take a cut.',
  },
  {
    icon: MessageCircle,
    title: 'Direct owner contact',
    text: 'Chat with the owner in the app. No middleman, no brokerage.',
  },
];

const STEPS = [
  {
    icon: Search,
    title: '1 · Search',
    text: 'Pick Pune or Bengaluru and set your budget. Stays start at ₹4,500 a bed.',
  },
  {
    icon: BedDouble,
    title: '2 · Check live vacancy',
    text: 'Bed counts come from the owner, not a guess. The 4 free beds you see are really free.',
  },
  {
    icon: KeyRound,
    title: '3 · Contact and move in',
    text: 'Book a visit, chat with the owner in the app, and move in. You pay the owner directly, nothing to us.',
  },
];

const CITIES = ['Pune', 'Bengaluru', 'Mumbai', 'Hyderabad'];

// City card photos — Wikimedia Commons (stable, freely licensed), one
// recognisable landmark per city. 960px thumbs; the landmark name is the
// visible city name, the photo is decorative.
const CITY_PHOTOS: Record<string, string> = {
  Pune: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Full_view_of_Shaniwar_Wada_illuminated.jpg/960px-Full_view_of_Shaniwar_Wada_illuminated.jpg',
  Bengaluru:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Vidhana_Soudha%2C_front_%2801%29.jpg/960px-Vidhana_Soudha%2C_front_%2801%29.jpg',
  Mumbai:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Bandra_worli_sea-link_at_sunset.jpg/960px-Bandra_worli_sea-link_at_sunset.jpg',
  Hyderabad:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Minaret_of_charminar_12032012.jpg/960px-Minaret_of_charminar_12032012.jpg',
};

const FAQS = [
  {
    q: 'Do I pay any brokerage?',
    a: 'No. You pay the owner directly, outside the app. BachelorsNest never takes a cut.',
  },
  {
    q: 'Are owners really verified?',
    a: 'Yes. Every owner shows a government ID before they can list. Look for the Verified badge.',
  },
  {
    q: 'How does a visit work?',
    a: 'Pick a date, meet the owner at the stay, and decide on the spot. Message the owner in the app if you have questions.',
  },
  {
    q: 'What if the room I want is full?',
    a: 'Save an alert from Search and we’ll email you when a matching stay opens up.',
  },
];

export default async function Home() {
  await connection(); // vacancy data is live — never prerender this page
  const listings = await getListings();
  const showingDemo = listings.some(isDemoListing);

  return (
    <div className="bg-bg">
      <OwnerRedirect />
      {/* Hero — photo background, Figma 32:140. The photo is the same
          Unsplash interior the Figma uses, loaded from its stable URL
          (no local copy — binary files cannot be pushed via the GitHub
          App snapshot route). The overlay darkens it like the Figma
          (0.42) so the white headline stays readable. */}
      <section className="relative overflow-hidden px-4 py-16 sm:py-24">
        <img
          src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1600&q=80&auto=format&fit=crop"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-navy-950/60"
        />
        <div className="relative mx-auto max-w-4xl text-center">
          <h1 className="font-display text-4xl font-bold tracking-tight text-on-dark sm:text-5xl">
            A bachelor-friendly room, in the area you actually want.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-brand-300">
            Live bed counts from owners in HSR Layout, Electronic City,
            Shivajinagar and Whitefield. No brokerage.
          </p>

          <form
            action="/search"
            className="mx-auto mt-8 flex max-w-3xl flex-col gap-2 rounded-xl bg-white p-2 shadow-xl sm:flex-row sm:items-center"
          >
            <input
              name="city"
              placeholder="City, e.g. Bengaluru"
              aria-label="City"
              className="flex-1 rounded-lg px-4 py-3 text-ink outline-none placeholder:text-grey-500"
            />
            <span className="hidden h-10 w-px bg-line sm:block" aria-hidden="true" />
            <select
              name="type"
              aria-label="Property type"
              defaultValue=""
              className="w-full rounded-lg px-4 py-3 text-ink outline-none sm:w-44"
            >
              <option value="">Property type</option>
              <option value="pg">PG</option>
              <option value="flat">Flat</option>
              <option value="hostel">Hostel</option>
              <option value="coliving">Co-living</option>
            </select>
            <span className="hidden h-10 w-px bg-line sm:block" aria-hidden="true" />
            <input
              name="maxBudget"
              type="number"
              min={3000}
              max={15000}
              step={500}
              placeholder="Max budget ₹/mo"
              aria-label="Max budget per month"
              className="w-full rounded-lg px-4 py-3 text-ink outline-none placeholder:text-grey-500 sm:w-44"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-action px-8 py-3 font-semibold text-on-dark hover:opacity-90"
            >
              <Search className="h-5 w-5" strokeWidth={2} />
              Search
            </button>
          </form>

          <p className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {HERO_CITIES.map((c) => (
              <Link
                key={c}
                href={`/search?city=${encodeURIComponent(c)}`}
                className="rounded-full border border-on-dark/80 px-3.5 py-1 text-sm text-on-dark transition hover:bg-on-dark/10"
              >
                {c}
              </Link>
            ))}
          </p>
        </div>
      </section>

      {/* Demo banner — sample listings until real stays are listed */}
      {showingDemo && (
        <div className="border-b border-line bg-amber-50">
          <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-3 text-sm text-amber-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <span>
              You&apos;re viewing <strong>sample listings</strong> — real stays
              will appear here once owners list them. Booking a visit and
              chat are disabled on samples.
            </span>
          </p>
        </div>
      )}

      {/* Featured */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-ink">Featured stays</h2>
          <Link href="/search" className="inline-flex items-center gap-1 text-sm font-medium text-brand-link hover:underline">
            View all
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.slice(0, 6).map((l, i) => (
            <ListingCard key={l.id} listing={l} index={i} isDemo={isDemoListing(l)} />
          ))}
        </div>
      </section>

      <RecentlyViewed />

      {/* Trust + How it works, merged — Figma 32:140 */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-display text-2xl font-bold text-ink">
          Why BachelorsNest — and how it works
        </h2>
        <p className="mt-1 text-muted">
          Three reasons tenants pick us. Then three steps to move in.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {TRUST.map((s) => (
            <div key={s.title} className="rounded-xl border border-line bg-white p-5">
              <s.icon className="h-6 w-6 text-brand-action" strokeWidth={2} />
              <h3 className="mt-3 font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.title} className="rounded-xl border border-line bg-white p-5">
              <s.icon className="h-6 w-6 text-brand-action" strokeWidth={2} />
              <h3 className="mt-3 font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* City quick-links — names only, no invented stay counts */}
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <h2 className="font-display text-2xl font-bold text-ink">Find stays by city</h2>
        <p className="mt-1 text-muted">
          Pune, Bengaluru, Mumbai, Hyderabad — and more.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {CITIES.map((c) => (
            <Link
              key={c}
              href={`/search?city=${encodeURIComponent(c)}`}
              className="group relative flex h-32 items-end overflow-hidden rounded-xl p-4"
            >
              <img
                src={CITY_PHOTOS[c]}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/20 to-transparent"
              />
              <span className="relative inline-flex items-center gap-1.5 text-lg font-bold text-on-dark">
                {c}
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" strokeWidth={2} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Owner band */}
      <section className="bg-navy-950 px-4 py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-on-dark">
              List your property — free.
            </h2>
            <p className="mt-1 max-w-xl text-sm text-on-dark/80">
              Add your PG, hostel, flat or room in minutes. No commission, no
              middlemen — tenants pay you directly.
            </p>
          </div>
          <Link
            href="/register"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand-action px-6 py-3 font-semibold text-on-dark hover:opacity-90"
          >
            List your property
            <ArrowRight className="h-5 w-5" strokeWidth={2} />
          </Link>
        </div>
      </section>

      {/* FAQ — Figma 32:140 */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-display text-2xl font-bold text-ink">Questions, answered</h2>
        <div className="mt-6 space-y-3">
          {FAQS.map((f) => (
            <details
              key={f.q}
              className="group rounded-xl border border-line bg-white p-5"
            >
              <summary className="cursor-pointer list-none font-semibold text-ink">
                {f.q}
              </summary>
              <p className="mt-2 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
