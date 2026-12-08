import Link from 'next/link';
import { BadgeCheck, Star } from 'lucide-react';
import {
  Listing,
  TYPE_LABELS,
  listingAvailableBeds,
  lowestAvailableRent,
  minRent,
} from '@/lib/types';
import AvailabilityBadge from './AvailabilityBadge';

// Horizontal result row for the search page, as in Figma frame 02:
// photo left, details right, with a Verified pill, amenity pills,
// price + rating + live beds, and a View details button.
//
// Headline price is the cheapest room WITH a free bed (audit §B1). A
// fully-full listing shows its minimum rent with a "Full" badge instead
// (AvailabilityBadge already renders "Full" when beds === 0).
export default function SearchResultRow({
  listing,
  index = 0,
  isDemo = false,
}: {
  listing: Listing;
  index?: number;
  isDemo?: boolean;
}) {
  const beds = listingAvailableBeds(listing);
  const rent =
    beds > 0 ? lowestAvailableRent(listing) : minRent(listing);
  const gradient = GRADIENTS[index % GRADIENTS.length];
  return (
    <Link
      href={`/listing/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white transition hover:shadow-lg sm:flex-row"
    >
      <div
        className={`relative flex h-44 shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br sm:h-auto sm:w-64 ${gradient}`}
      >
        {listing.photos.length > 0 ? (
          <img
            src={listing.photos[0]}
            alt={listing.title}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <span className="px-4 text-center">
            <span className="block text-base font-bold text-on-dark">{listing.title}</span>
            <span className="mt-0.5 block text-xs text-on-dark/80">
              {listing.locality}, {listing.city}
            </span>
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display font-bold leading-snug text-ink group-hover:text-brand-action">
              {listing.title}
            </h3>
            <p className="mt-0.5 text-sm text-muted">
              {listing.locality}, {listing.city}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1.5">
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
          </span>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
            {TYPE_LABELS[listing.type]}
          </span>
          {listing.amenities.slice(0, 3).map((a) => (
            <span
              key={a}
              className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
            >
              {a}
            </span>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
          <p className="text-sm text-ink">
            <span className="text-lg font-bold">₹{rent.toLocaleString('en-IN')}</span>
            <span className="text-muted">/month onwards</span>
            {listing.avg_rating ? (
              <span className="ml-2 inline-flex items-center gap-1 font-medium text-amber-800">
                <Star className="h-4 w-4 fill-amber-800" strokeWidth={2} />
                {listing.avg_rating} ({listing.review_count})
              </span>
            ) : null}
          </p>
          <span className="flex items-center gap-2">
            <AvailabilityBadge beds={beds} unit={listing.type === 'flat' ? 'spaces' : 'beds'} />
            <span className="rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-on-dark group-hover:opacity-90">
              View details →
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}

const GRADIENTS = [
  'from-brand-500 to-navy-800',
  'from-brand-400 to-brand-700',
  'from-navy-700 to-brand-600',
  'from-brand-600 to-navy-900',
];
