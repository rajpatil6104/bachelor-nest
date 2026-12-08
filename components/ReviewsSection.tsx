'use client';

import { useCallback, useEffect, useState } from 'react';
import { getReviews } from '@/lib/db';
import { Review } from '@/lib/types';
import ReviewList from './ReviewList';
import ReviewForm from './ReviewForm';
import Stars from './Stars';

// Overall average + count + individual anonymous reviews only — no
// category breakdown or rating split (the Review model has neither,
// audit §B2).
export default function ReviewsSection({ listingId }: { listingId: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);

  const load = useCallback(() => {
    getReviews(listingId).then(setReviews);
  }, [listingId]);

  useEffect(() => {
    load();
  }, [load]);

  const count = reviews.length;
  const avg = count
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10
    : 0;

  return (
    <div className="mt-6 rounded-xl border border-line bg-white p-5">
      <div className="flex items-center gap-3">
        <h2 className="font-display text-lg font-semibold text-ink">Reviews</h2>
        {count > 0 ? (
          <span className="flex items-center gap-1 text-sm text-muted">
            <Stars value={avg} className="text-sm" />
            <span className="font-semibold text-amber-800">{avg}</span>
            <span>({count})</span>
          </span>
        ) : (
          <span className="text-sm text-muted">No ratings yet</span>
        )}
      </div>
      <div className="mt-4">
        <ReviewList reviews={reviews} />
      </div>
      <ReviewForm listingId={listingId} onSubmitted={load} />
    </div>
  );
}
