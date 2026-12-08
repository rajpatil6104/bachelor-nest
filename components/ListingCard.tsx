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
import FavoriteButton from './FavoriteButton';
import NewBadge from './NewBadge';

const GRADIENTS = [
  'from-brand-500 to-navy-800',
  'from-brand-400 to-brand-700',
  'from-navy-700 to-brand-600',
  'from-brand-600 to-navy-900',
];

export default function ListingCard({
  listing,
  index = 0,
  isDemo = false,
}: {
  listing: Listing;
  index?: number;
  /** Demo listings (shown only when no real approved listings exist) get a
      clearly visible Demo badge instead of the Verified badge. */
  isDemo?: boolean;
}) {
  const beds = listingAvailableBeds(listing);
  // Headline price is the cheapest room with a free bed (audit §B1). When
  // the listing is fully full, fall back to the cheapest room overall and
  // let AvailabilityBadge show the Full state.
  const rent = lowestAvailableRent(listing) || minRent(listing);
  const gradient = GRADIENTS[index % GRADIENTS.length];
  return (
    <Link
      href={`/listing/${listing.id}`}
      className="group overflow-hidden rounded-xl border border-line bg-white transition hover:shadow-lg"
    >
      <div className={`relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br ${gradient}`}>
        {listing.photos.length > 0 ? (
          <img
            src={listing.photos[0]}
            alt={listing.title}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          // Figma placeholder: the listing name over the brand gradient.
          // Owner photos when present, gradient when absent — never a stock
          // photo presented as the property.
          <span className="px-4 text-center">
            <span className="block font-display text-base font-bold text-on-dark">{listing.title}</span>
            <span className="mt-0.5 block text-xs text-on-dark/80">
              {listing.locality}, {listing.city}
            </span>
          </span>
        )}
        <div className="absolute right-3 top-3">
          <FavoriteButton listingId={listing.id} />
        </div>
      </div>
      <div className="p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-muted">
              {TYPE_LABELS[listing.type]}
            </span>
            {isDemo ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                Demo
              </span>
            ) : (
              listing.status === 'approved' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-ink">
                  <BadgeCheck size={12} strokeWidth={2} aria-hidden />
                  Verified
                </span>
              )
            )}
            <NewBadge createdAt={listing.created_at} />
          </div>
          <AvailabilityBadge beds={beds} unit={listing.type === 'flat' ? 'spaces' : 'beds'} />
        </div>
        <h3 className="font-display font-semibold leading-snug text-ink group-hover:text-brand-action">
          {listing.title}
        </h3>
        <p className="mt-1 text-sm text-muted">
          {listing.locality}, {listing.city}
        </p>
        <div className="mt-3 flex items-center justify-between">
          {rent > 0 ? (
            <p className="text-sm">
              <span className="text-muted">from </span>
              <span className="text-lg font-bold text-ink">₹{rent.toLocaleString('en-IN')}</span>
              <span className="text-muted">/month onwards</span>
            </p>
          ) : (
            <p className="text-sm text-muted">Price on enquiry</p>
          )}
          {listing.avg_rating != null && listing.avg_rating > 0 && (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-amber-800">
              <Star size={16} strokeWidth={2} fill="currentColor" aria-hidden className="text-accent" />
              {listing.avg_rating}
              {listing.review_count != null && listing.review_count > 0 && (
                <span className="font-normal text-muted">({listing.review_count})</span>
              )}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
