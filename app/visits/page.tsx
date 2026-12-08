'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarDays } from 'lucide-react';
import { getTenantInquiries } from '@/lib/db';
import { useAuth } from '@/lib/auth';
import { Inquiry } from '@/lib/types';

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  accepted: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  done: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
};

export default function MyVisitsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login?next=/visits');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    getTenantInquiries(user.id).finally(() => setLoading(false)).then(setInquiries);
  }, [user]);

  if (authLoading || loading)
    return <p className="p-8 text-sm text-muted">Loading your visit requests…</p>;

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
        <CalendarDays className="h-6 w-6 text-brand-action" strokeWidth={2} />
        My visits
      </h1>
      <p className="mt-1 text-sm text-muted">
        Track the visit requests you&apos;ve sent to owners.
      </p>

      {inquiries.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line bg-white p-12 text-center text-muted">
          No visit requests yet.{' '}
          <Link href="/search" className="font-medium text-brand-link hover:underline">
            Find a stay
          </Link>{' '}
          and book your first visit.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {inquiries.map((inq) => (
            <Link
              key={inq.id}
              href={`/listing/${inq.listing_id}`}
              className="block rounded-xl border border-line bg-white p-5 transition hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display font-semibold text-ink">{inq.listing_title ?? 'Listing'}</h2>
                  <p className="text-sm text-muted">
                    {inq.listing_locality}, {inq.listing_city}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {inq.preferred_date
                      ? `Requested visit: ${inq.preferred_date}`
                      : 'No date specified'}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[inq.status] ?? STATUS_STYLE.done}`}
                >
                  {inq.status === 'done' ? 'Visit completed' : inq.status}
                </span>
              </div>
              {inq.status === 'accepted' && (
                <p className="mt-2 text-sm text-green-800 dark:text-green-200">
                  The owner accepted! Chat with the owner from the listing page to fix a time.
                </p>
              )}
              {inq.status === 'rejected' && (
                <p className="mt-2 text-sm text-muted">
                  This one didn&apos;t work out — try another stay nearby.
                </p>
              )}
              {inq.status === 'done' && (
                <p className="mt-2 text-sm text-blue-800 dark:text-blue-200">
                  Visit completed — you can now review this stay, or book again, from its page.
                </p>
              )}
              {inq.status === 'pending' && (
                <p className="mt-2 text-sm text-muted">
                  Waiting for the owner to respond.
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
      <p className="mt-8 text-sm text-muted">
        Chat with the owner from My visits once your visit is confirmed.
      </p>
    </div>
  );
}
