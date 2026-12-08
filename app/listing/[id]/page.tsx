import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import AvailabilityBadge from '@/components/AvailabilityBadge';
import BookVisit from '@/components/BookVisit';
import ChatCta from '@/components/ChatCta';
import FavoriteButton from '@/components/FavoriteButton';
import PhotoGallery from '@/components/PhotoGallery';
import ReviewsSection from '@/components/ReviewsSection';
import ReportListing from '@/components/ReportListing';
import ShareListing from '@/components/ShareListing';
import RecentTracker from '@/components/RecentTracker';
import { getListing } from '@/lib/db';
import { ROOM_LABELS, TYPE_LABELS, availableBeds, listingAvailableBeds, minRent } from '@/lib/types';

// This page shows live vacancy data — allow it to block on request-time data
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) return { title: 'Stay not found' };
  const available = listingAvailableBeds(listing);
  const rent = minRent(listing);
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

  const totalBeds = listingAvailableBeds(listing);
  const rent = minRent(listing);
  const minDeposit = listing.rooms.length
    ? Math.min(...listing.rooms.map((r) => r.deposit))
    : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Breadcrumb — Figma frame 03 */}
      <nav className="text-sm text-zinc-500 dark:text-zinc-400" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-600 hover:underline">
          Home
        </Link>
        {' / '}
        <Link href="/search" className="hover:text-brand-600 hover:underline">
          Search
        </Link>
        {' / '}
        <span className="text-zinc-700 dark:text-zinc-200">{listing.title}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold">{listing.title}</h1>
            {listing.status === 'approved' && (
              <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                ✓ Verified
              </span>
            )}
            {listing.avg_rating && (
              <span className="text-sm font-medium text-amber-600">
                ★ {listing.avg_rating} ({listing.review_count} reviews)
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {TYPE_LABELS[listing.type]} · {listing.locality}, {listing.city}
            {listing.address ? ` · ${listing.address}` : ''}
          </p>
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
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <PhotoGallery photos={listing.photos} title={listing.title} />
          </div>

          <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-xl font-bold">About this stay</h2>
            <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{listing.description}</p>
          </section>

          {/* Rooms & availability */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            {listing.type === 'flat' || listing.type === 'room' ? (
              <>
                <h2 className="text-xl font-bold">
                  {listing.type === 'flat' ? 'Spaces & monthly pricing' : 'Room & monthly pricing'}
                </h2>
                <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
                  <table className="w-full text-sm">
                    <thead className="bg-zinc-100 dark:bg-zinc-800">
                      <tr>
                        <th className="px-4 py-2 text-left">Space</th>
                        <th className="px-4 py-2 text-right">Rent/month</th>
                        <th className="px-4 py-2 text-right">Deposit</th>
                        <th className="px-4 py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {listing.rooms.map((r) => (
                        <tr key={r.id} className="border-t border-zinc-200 dark:border-zinc-700">
                          <td className="px-4 py-2">{r.label ?? '—'}</td>
                          <td className="px-4 py-2 text-right">₹{r.rent_per_bed.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-right">₹{r.deposit.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2 text-right">
                            {r.occupied_beds > 0 ? (
                              <span className="font-semibold text-red-600">Occupied</span>
                            ) : (
                              <span className="font-semibold text-green-600">Available</span>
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
                <h2 className="text-xl font-bold">Rooms & pricing</h2>
                <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700">
                  <table className="w-full text-sm">
                    <thead className="bg-zinc-100 dark:bg-zinc-800">
                      <tr>
                        <th className="px-4 py-2 text-left">Room type</th>
                        <th className="px-4 py-2 text-right">Rent / bed</th>
                        <th className="px-4 py-2 text-right">Beds free</th>
                        <th className="px-4 py-2 text-right">Deposit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {listing.rooms.map((r) => {
                        const free = availableBeds(r);
                        return (
                          <tr key={r.id} className="border-t border-zinc-200 dark:border-zinc-700">
                            <td className="px-4 py-2">{ROOM_LABELS[r.room_type]}</td>
                            <td className="px-4 py-2 text-right">₹{r.rent_per_bed.toLocaleString('en-IN')} / month</td>
                            <td className="px-4 py-2 text-right font-semibold">
                              {free === 0 ? (
                                <span className="text-red-600">Full</span>
                              ) : (
                                <span className="text-green-600">
                                  {free} of {r.total_beds} free
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2 text-right">₹{r.deposit.toLocaleString('en-IN')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                  Rent is per bed, per month. Deposit refundable at move-out.
                </p>
              </>
            )}
          </section>

          {/* Amenities */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-xl font-bold">Amenities</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {listing.amenities.map((a) => (
                <span
                  key={a}
                  className="rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  {a}
                </span>
              ))}
            </div>
          </section>

          {/* House rules */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-xl font-bold">House rules</h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              {listing.house_rules || '—'}
            </p>
          </section>

          <ReviewsSection listingId={listing.id} />
          <ReportListing listingId={listing.id} />
        </div>

        {/* Sidebar — Figma frame 03 */}
        <aside className="min-w-0">
          <div className="space-y-4 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm">
                <span className="text-2xl font-bold">₹{rent.toLocaleString('en-IN')}</span>
                <span className="text-zinc-500 dark:text-zinc-400"> /month onwards</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <AvailabilityBadge beds={totalBeds} unit={listing.type === 'flat' ? 'spaces' : 'beds'} />
                {minDeposit > 0 && (
                  <span className="text-sm text-zinc-500 dark:text-zinc-400">
                    Deposit ₹{minDeposit.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
              <div id="book-visit" className="mt-4 scroll-mt-24">
                <BookVisit listingId={listing.id} />
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <ChatCta listingId={listing.id} ownerId={listing.owner_id} />
              <p className="mt-3 text-center text-xs text-zinc-400">
                Zero brokerage — you pay the owner directly, outside the app.
              </p>
            </div>
            <p className="text-center text-xs text-zinc-400">
              Chat and visit booking are free — no brokerage, ever.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
