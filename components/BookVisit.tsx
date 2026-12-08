'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, Info } from 'lucide-react';
import { createInquiry } from '@/lib/db';
import { notifyEvent } from '@/lib/notify';
import { useAuth } from '@/lib/auth';

// Date-only visit booking (audit §B2: no time field). On a demo listing
// visits are disabled entirely — isDemo shows a short note instead.
export default function BookVisit({
  listingId,
  isDemo = false,
}: {
  listingId: string;
  isDemo?: boolean;
}) {
  const { user } = useAuth();
  const [date, setDate] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  if (isDemo) {
    return (
      <div className="rounded-lg border border-line bg-bg p-4 text-sm text-muted">
        <p className="inline-flex items-center gap-1.5 font-semibold text-ink">
          <Info className="h-4 w-4" strokeWidth={2} />
          Sample listing
        </p>
        <p className="mt-1">
          This is a demo stay shown until real listings appear — visits
          can&apos;t be booked on it.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">
        <Link href={`/login?next=/listing/${listingId}`} className="font-medium text-brand-link hover:underline">
          Log in
        </Link>{' '}
        to book a visit to this place.
      </div>
    );
  }

  if (user.role !== 'tenant') {
    return null;
  }

  if (sent) {
    return (
      <div className="rounded-lg bg-green-50 p-4 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
          Visit request sent!
        </span>{' '}
        The owner will accept it soon — track it under{' '}
        <Link href="/visits" className="font-semibold underline">
          My visits
        </Link>
        .
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const inquiryId = await createInquiry({
        listing_id: listingId,
        tenant_id: user!.id,
        kind: 'visit',
        preferred_date: date || undefined,
        message: message || undefined,
      });
      if (inquiryId) void notifyEvent('visit_requested', { inquiryId });
      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not send the request. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const today = new Date().toISOString().split('T')[0];
  const inputCls =
    'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-action';

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-line p-4">
      <h3 className="inline-flex items-center gap-2 font-semibold text-ink">
        <CalendarDays className="h-5 w-5 text-brand-action" strokeWidth={2} />
        Book a visit
      </h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <input
          type="date"
          required
          min={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputCls}
          aria-label="Preferred visit date"
        />
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Message for owner (optional)"
          className={inputCls}
        />
      </div>
      {error && <p className="mt-2 text-sm text-red-text">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-3 w-full rounded-lg bg-brand-action py-2.5 font-semibold text-on-dark hover:opacity-90 disabled:opacity-50"
      >
        {busy ? 'Sending…' : 'Request visit'}
      </button>
    </form>
  );
}
