import { Review } from '@/lib/types';
import Stars from './Stars';

// Reviews are anonymous by design: every reviewer shows as
// "Verified bachelor" with the review date — never a name (audit §A4).
export default function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return (
      <p className="text-sm text-muted">
        No reviews yet. Be the first bachelor to share your experience!
      </p>
    );
  }
  return (
    <div className="space-y-4">
      {reviews.map((r) => (
        <div
          key={r.id}
          className="rounded-lg border border-line bg-bg p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-800 text-sm font-bold text-on-dark">
                B
              </div>
              <div>
                <p className="text-sm font-medium text-ink">Verified bachelor</p>
                <p className="text-xs text-muted">
                  {new Date(r.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>
            <Stars value={r.rating} className="text-sm" />
          </div>
          {r.comment && (
            <p className="mt-2 text-sm text-ink">{r.comment}</p>
          )}
        </div>
      ))}
    </div>
  );
}
