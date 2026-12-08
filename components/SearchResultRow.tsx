import Link from 'next/link';
import { Listing, TYPE_LABELS, listingAvailableBeds, minRent } from '@/lib/types';
import AvailabilityBadge from './AvailabilityBadge';

const GRADIENTS = [
  'from-brand-500 to-navy-800',
  'from-brand-400 to-brand-700',
  'from-navy-700 to-brand-600',
  'from-brand-600 to-navy-900',
];

// Horizontal result row for the search page, as in Figma frame 02:
// photo left, details right, with a Verified pill, amenity pills,
// price + rating + live beds, and a View details button.
export default function SearchResultRow({ listing, index = 0 }: { listing: Listing; index?: number }) {
  const beds = listingAvailableBeds(listing);
  const rent = minRent(listing);
  const gradient = GRADIENTS[index % GRADIENTS.length];
  return (
    <Link
      href={`/listing/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:shadow-lg sm:flex-row dark:border-zinc-800 dark:bg-zinc-900"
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
            <span className="block text-base font-bold text-white">{listing.title}</span>
            <span className="mt-0.5 block text-xs text-white/80">
              {listing.locality}, {listing.city}
            </span>
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-bold leading-snug group-hover:text-brand-600">{listing.title}</h3>
            <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
              {listing.locality}, {listing.city}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">
            ✓ Verified
          </span>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {TYPE_LABELS[listing.type]}
          </span>
          {listing.amenities.slice(0, 3).map((a) => (
            <span
              key={a}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {a}
            </span>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
          <p className="text-sm">
            <span className="text-lg font-bold">₹{rent.toLocaleString('en-IN')}</span>
            <span className="text-zinc-500 dark:text-zinc-400">/month onwards</span>
            {listing.avg_rating && (
              <span className="ml-2 font-medium text-amber-600">
                ★ {listing.avg_rating} ({listing.review_count})
              </span>
            )}
          </p>
          <span className="flex items-center gap-2">
            <AvailabilityBadge beds={beds} unit={listing.type === 'flat' ? 'spaces' : 'beds'} />
            <span className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white group-hover:bg-brand-700">
              View details →
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}
