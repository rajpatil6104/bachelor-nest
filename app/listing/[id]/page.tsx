import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import {
  BadgeCheck,
  CalendarDays,
  Check,
  MessageCircle,
  ShieldCheck,
  Star,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import AvailabilityBadge from '@/components/AvailabilityBadge';
import BookVisit from '@/components/BookVisit';
import ChatCta from '@/components/ChatCta';
import FavoriteButton from '@/components/FavoriteButton';
import ListingCard from '@/components/ListingCard';
import ListingMapLazy from '@/components/ListingMapLazy';
import PhotoGallery from '@/components/PhotoGallery';
import ReviewsSection from '@/components/ReviewsSection';
import ReportListing from '@/components/ReportListing';
import ShareListing from '@/components/ShareListing';
import RecentTracker from '@/components/RecentTracker';
import { getListing, getListings, getOwnerProfile, isDemoListing } from '@/lib/db';
import {
  Listing,
  ROOM_LABELS,
  TYPE_LABELS,
  availableBeds,
  listingAvailableBeds,
  lowestAvailableDeposit,
  lowestAvailableRent,
  minRent,
} from '@/lib/types';

// This page shows live vacancy data — allow it to block on request-time data
export const instant = false;

// Headline price: cheapest room WITH a free bed (audit §B1). A
// fully-full listing shows its minimum rent with a "Full" badge.
const headlineRent = (l: Listing) =>
  listingAvailableBeds(l) > 0 ? lowestAvailableRent(l) : minRent(l);
const headlineDeposit = (l: Listing) =>
  listingAvailableBeds(l) > 0
    ? lowestAvailableDeposit(l)
    : Math.min(...l.rooms.map((r) => r.deposit));

const GENDER_LABELS = {
  male: 'Boys only',
  female: 'Girls only',
  any: 'Anyone welcome',
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) return { title: 'Stay not found' };
  const available = listingAvailableBeds(listing);
  const rent = headlineRent(listing);
  return {
    title: `${listing.title} — ${TYPE_LABELS[listing.type]} in ${listing.city}`,
    description: `${TYPE_LABELS[listing.type]} in ${listing.locality}, ${listing.city}. ${
      available > 0 ? `${available} bed${available === 1 ? '' : 's'} available now` : 'Currently full'
    }${rent > 0 ? `, rent from ₹${rent.toLocaleString('en-IN')}/month` : ''}. Bachelor-friendly, zero brokerage — contact the owner directly on BachelorsNest.`,
  };
}

export default async function ListingDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection(); // vacancy data is live — never prerender this page
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) notFound();

  const isDemo = isDemoListing(listing);
  const totalBeds = listingAvailableBeds(listing);
  const rent = headlineRent(listing);
  const minDeposit = listing.rooms.length > 0 ? headlineDeposit(listing) : 0;
  const moveInTotal = rent + minDeposit;
  const owner = await getOwnerProfile(listing.owner_id);
  const ownerSince = owner?.created_at
    ? new Date(owner.created_at).getFullYear()
    : null;
  const foodIncluded = listing.amenities.includes('Food included');

  // Similar stays: other listings in the same city (real or demo,
  // whichever the site is showing); omit the section when there are none.
  const allListings = await getListings();
  const similar = allListings
    .filter((l) => l.id !== listing.id && l.city === listing.city)
    .slice(0, 3);

  const houseRules = (listing.house_rules || '')
    .split(/\.\s+/)
    .map((s) => s.replace(/\.$/, '').trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl bg-bg px-4 pb-24 pt-8 lg:pb-8">
      {/* Breadcrumb — Figma frame 03 */}
      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-link hover:underline">
          Home
        </Link>
        {' / '}
        <Link href="/search" className="hover:text-brand-link hover:underline">
          Search
        </Link>
        {' / '}
        <span className="text-ink">{listing.title}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-bold text-ink">{listing.title}</h1>
            {isDemo && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Demo
              </span>
            )}
            {listing.status === 'approved' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-action px-2.5 py-0.5 text-xs font-semibold text-on-dark">
                <BadgeCheck className="h-3.5 w-3.5" strokeWidth={2} />
                Verified
              </span>
            )}
            {listing.avg_rating ? (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-amber-800">
                <Star className="h-4 w-4 fill-amber-800" strokeWidth={2} />
                {listing.avg_rating} ({listing.review_count} reviews)
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted">
            {TYPE_LABELS[listing.type]} · {listing.locality}, {listing.city}
            {listing.address ? ` · ${listing.address}` : ''}
          </p>
          {/* Key facts — gender, food, deposit only (notice period and
              available-from have no data fields, audit §B2). */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
              <Users className="h-4 w-4" strokeWidth={2} />
              {GENDER_LABELS[listing.gender_allowed]}
            </span>
            {foodIncluded && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                <UtensilsCrossed className="h-4 w-4" strokeWidth={2} />
                Food included
              </span>
            )}
            {minDeposit > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                <Wallet className="h-4 w-4" strokeWidth={2} />
                Deposit ₹{minDeposit.toLocaleString('en-IN')}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ShareListing listingId={listing.id} title={listing.title} />
          <FavoriteButton listingId={listing.id} size="lg" />
        </div>
      </div>
      <RecentTracker listingId={listing.id} ownerId={listing.owner_id} />

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Main column */}
        <div className="min-w-0 space-y-6">
          <div className="overflow-hidden rounded-xl border border-line bg-white">
            <PhotoGallery photos={listing.photos} title={listing.title} />
          </div>

          <section className="rounded-xl border border-line bg-white p-6">
            <h2 className="font-display text-xl font-bold text-ink">About this stay</h2>
            <p className="mt-2 text-sm text-ink">{listing.description}</p>
          </section>

          {/* Rooms & availability — no Features column (no such field) */}
          <section className="rounded-xl border border-line bg-white p-6">
            {listing.type === 'flat' || listing.type === 'room' ? (
              <>
                <h2 className="font-display text-xl font-bold text-ink">
                  {listing.type === 'flat' ? 'Spaces & monthly pricing' : 'Room & monthly pricing'}
                </h2>
                <div className="mt-3 overflow-x-auto rounded-lg border border-line">
                  <table className="w-full text-sm">
                    <thead className="bg-bg">
                      <tr>
                        <th className="px-4 py-2 text-left text-ink">Space</th>
                        <th className="px-4 py-2 text-right text-ink">Rent/month</th>
                        <th className="px-4 py-2 text-right text-ink">Deposit</th>
                        <th className="px-4 py-2 text-right text-ink">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {listing.rooms.map((r) => (
                        <tr key={r.id} className="border-t border-line">
                          <td className="px-4 py-2 text-ink">{r.label ?? '—'}</td>
                          <td className="px-4 py-2 text-right text-ink">₹{r.rent_per_bed.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-right text-ink">₹{r.deposit.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-right">
                            {r.occupied_beds > 0 ? (
                              <span className="font-semibold text-red-text">Occupied</span>
                            ) : (
                              <span className="font-semibold text-green-700">Available</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <>
                <h2 className="font-display text-xl font-bold text-ink">Rooms & pricing</h2>
                <div className="mt-3 overflow-x-auto rounded-lg border border-line">
                  <table className="w-full text-sm">
                    <thead className="bg-bg">
                      <tr>
                        <th className="px-4 py-2 text-left text-ink">Room type</th>
                        <th className="px-4 py-2 text-right text-ink">Rent / bed</th>
                        <th className="px-4 py-2 text-right text-ink">Beds free</th>
                        <th className="px-4 py-2 text-right text-ink">Deposit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {listing.rooms.map((r) => {
                        const free = availableBeds(r);
                        return (
                          <tr key={r.id} className="border-t border-line">
                            <td className="px-4 py-2 text-ink">{ROOM_LABELS[r.room_type]}</td>
                            <td className="px-4 py-2 text-right text-ink">₹{r.rent_per_bed.toLocaleString('en-IN')} / month</td>
                            <td className="px-4 py-2 text-right font-semibold">
                              {free === 0 ? (
                                <span className="text-red-text">Full</span>
                              ) : (
                                <span className="text-green-700">
                                  {free} of {r.total_beds} free
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2 text-right text-ink">₹{r.deposit.toLocaleString('en-IN')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-muted">
                  Rent is per bed, per month. Deposit refundable at move-out.
                </p>
              </>
            )}
          </section>

          {/* Amenities */}
          <section className="rounded-xl border border-line bg-white p-6">
            <h2 className="font-display text-xl font-bold text-ink">Amenities</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {listing.amenities.map((a) => (
                <span
                  key={a}
                  className="rounded-full bg-neutral-100 px-3 py-1 text-sm text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                >
                  {a}
                </span>
              ))}
            </div>
          </section>

          {/* Location — map only, no Nearby list (no nearby data, §B2).
              The map renders nothing when no coords resolve. */}
          <section className="rounded-xl border border-line bg-white p-6">
            <h2 className="font-display text-xl font-bold text-ink">Location</h2>
            <p className="mt-1 text-sm text-muted">
              {listing.locality}, {listing.city}
              {listing.address ? ` · ${listing.address}` : ''}
            </p>
            <ListingMapLazy listings={[listing]} hideWhenEmpty />
          </section>

          {/* House rules — short icon rows */}
          <section className="rounded-xl border border-line bg-white p-6">
            <h2 className="font-display text-xl font-bold text-ink">House rules</h2>
            {houseRules.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {houseRules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2 text-sm text-ink">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-action" strokeWidth={2} />
                    {rule}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">No house rules listed.</p>
            )}
          </section>

          <ReviewsSection listingId={listing.id} />
          <ReportListing listingId={listing.id} />

          {/* Similar stays — same city, omit when none */}
          {similar.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-ink">Similar stays</h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {similar.map((l, i) => (
                  <ListingCard key={l.id} listing={l} index={i} isDemo={isDemoListing(l)} />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sidebar — Figma frame 03 */}
        <aside className="min-w-0">
          <div className="space-y-4 lg:sticky lg:top-20">
            <div className="rounded-xl border border-line bg-white p-5">
              <p className="text-sm text-ink">
                <span className="text-2xl font-bold">₹{rent.toLocaleString('en-IN')}</span>
                <span className="text-muted"> /month onwards</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <AvailabilityBadge beds={totalBeds} unit={listing.type === 'flat' ? 'spaces' : 'beds'} />
                {minDeposit > 0 && (
                  <span className="text-sm text-muted">
                    Deposit ₹{minDeposit.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
              {moveInTotal > 0 && (
                <p className="mt-2 text-sm text-muted">
                  Move-in total <span className="font-semibold text-ink">₹{moveInTotal.toLocaleString('en-IN')}</span>
                  {' '}— first month rent + deposit.
                </p>
              )}
              <div id="book-visit" className="mt-4 scroll-mt-24">
                <BookVisit listingId={listing.id} isDemo={isDemo} />
              </div>
            </div>

            {/* Owner card — "KYC Verified" only when the owner really is
                verified; the listing-approved badge above is a different
                thing. No Call/WhatsApp — in-app chat only. */}
            <div id="chat-owner" className="scroll-mt-24 rounded-xl border border-line bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy-800 text-base font-bold text-on-dark">
                  {(owner?.full_name ?? 'O').trim().charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">
                    {owner?.full_name ?? 'Owner'}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                    {owner?.kyc_status === 'verified' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-green-700">
                        <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
                        KYC Verified
                      </span>
                    )}
                    {ownerSince && <span>Owner since {ownerSince}</span>}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <ChatCta listingId={listing.id} ownerId={listing.owner_id} isDemo={isDemo} />
              </div>
              <p className="mt-3 text-center text-xs text-muted">
                Zero brokerage — you pay the owner directly, outside the app.
              </p>
            </div>
            <p className="text-center text-xs text-muted">
              Chat and visit booking are free — no brokerage, ever.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile sticky bar — Chat + Book a visit only (Figma 122:3383).
          Demo listings get a note instead of the actions. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 py-3 lg:hidden">
        {isDemo ? (
          <p className="text-center text-sm text-muted">
            Sample listing — chat &amp; visits are disabled on demo stays.
          </p>
        ) : (
          <div className="flex gap-2">
            <a
              href="#chat-owner"
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-brand-action px-4 py-2.5 text-sm font-semibold text-brand-action"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={2} />
              Chat
            </a>
            <a
              href="#book-visit"
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-action px-4 py-2.5 text-sm font-semibold text-on-dark"
            >
              <CalendarDays className="h-4 w-4" strokeWidth={2} />
              Book a visit
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
