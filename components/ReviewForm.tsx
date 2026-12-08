'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, Star } from 'lucide-react';
import { getMyReview, hasCompletedVisit, submitReview } from '@/lib/db';
import { useAuth } from '@/lib/auth';

// Overall rating + comment only — no per-category inputs (the Review
// model has no categories, audit §B2). Unlocks after a completed visit;
// a tenant who already reviewed can edit theirs.
export default function ReviewForm({
  listingId,
  onSubmitted,
}: {
  listingId: string;
  onSubmitted: () => void;
}) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [existing, setExisting] = useState(false);
  const [visited, setVisited] = useState(false);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role === 'tenant') {
      Promise.all([
        getMyReview(listingId, user.id),
        hasCompletedVisit(user.id, listingId),
      ]).then(([r, done]) => {
        if (r) {
          setExisting(true);
          setRating(r.rating);
          setComment(r.comment ?? '');
        }
        setVisited(done);
        setChecked(true);
      });
    }
  }, [user, listingId]);

  if (!user) {
    return (
      <div className="mt-4 rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">
        <Link href={`/login?next=/listing/${listingId}`} className="font-medium text-brand-link hover:underline">
          Log in
        </Link>{' '}
        as a bachelor to write a review.
      </div>
    );
  }
  if (user.role !== 'tenant') return null;

  // Reviews unlock only after a completed visit (owner confirmed it happened).
  // A tenant who already reviewed can keep editing theirs.
  if (checked && !existing && !visited) {
    return (
      <div className="mt-4 rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">
        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
          <Lock className="h-4 w-4" strokeWidth={2} />
          Reviews unlock after a visit.
        </span>{' '}
        <Link href="#book-visit" className="font-medium text-brand-link hover:underline">
          Book a visit
        </Link>{' '}
        — once the owner confirms the visit happened, you can review this stay.
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      setError('Please pick a star rating.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await submitReview(listingId, user!.id, rating, comment);
      setExisting(true);
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your review.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-lg border border-line bg-white p-4">
      <h3 className="font-semibold text-ink">
        {existing ? 'Your review (edit anytime)' : 'Write a review'}
      </h3>
      <div className="mt-2 flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => setRating(i)}
            onMouseEnter={() => setHover(i)}
            aria-label={`${i} star${i > 1 ? 's' : ''}`}
            className="transition"
          >
            <Star
              className={`h-8 w-8 ${
                i <= (hover || rating)
                  ? 'fill-amber-500 text-amber-500'
                  : 'fill-neutral-200 text-neutral-300 dark:fill-neutral-700 dark:text-neutral-700'
              }`}
              strokeWidth={2}
            />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        maxLength={500}
        placeholder="How was the stay? Food, owner, rules, location…"
        className="mt-3 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-action"
      />
      {error && <p className="mt-1 text-sm text-red-text">{error}</p>}
      <button
        type="submit"
        disabled={saving}
        className="mt-3 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-on-dark hover:opacity-90 disabled:opacity-60"
      >
        {saving ? 'Saving…' : existing ? 'Update review' : 'Post review'}
      </button>
    </form>
  );
}
