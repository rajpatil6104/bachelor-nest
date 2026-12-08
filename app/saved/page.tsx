'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bookmark } from 'lucide-react';
import ListingCard from '@/components/ListingCard';
import { getFavoriteListings } from '@/lib/db';
import { useAuth } from '@/lib/auth';
import { Listing } from '@/lib/types';

export default function SavedPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login?next=/saved');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    getFavoriteListings(user.id)
      .then(setListings)
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading || loading)
    return <p className="p-8 text-sm text-muted">Loading your saved stays…</p>;

  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
        <Bookmark className="h-6 w-6 text-brand-action" strokeWidth={2} />
        Saved stays
      </h1>
      <p className="mt-1 text-sm text-muted">
        {listings.length === 0
          ? 'Your shortlist — compare and book when you\u2019re ready.'
          : `${listings.length} stay${listings.length === 1 ? '' : 's'} saved`}
      </p>

      {listings.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line bg-white p-12 text-center text-muted">
          Nothing saved yet. Tap the bookmark on any listing to build your shortlist.{' '}
          <Link href="/search" className="font-medium text-brand-link hover:underline">
            Browse stays
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l, i) => (
            <ListingCard key={l.id} listing={l} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
