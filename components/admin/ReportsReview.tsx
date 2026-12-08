'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Flag, TriangleAlert } from 'lucide-react';
import { getReports, setListingStatus, setReportStatus } from '@/lib/db';
import { ListingReport } from '@/lib/types';

// Admin queue for tenant-reported listings: resolve (looked into it),
// dismiss (not a problem), or take the listing down entirely.
export default function ReportsReview() {
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    getReports()
      .then(setReports)
      .catch(() => setReports([]))
      .finally(() => setLoading(false));
  }, []);

  const openCount = reports.filter((r) => r.status === 'open').length;

  async function act(
    report: ListingReport,
    action: 'resolved' | 'dismissed' | 'takedown'
  ) {
    setActing(report.id);
    setNote('');
    try {
      if (action === 'takedown') {
        await setListingStatus(report.listing_id, 'rejected');
        await setReportStatus(report.id, 'resolved');
        setNote('Listing taken down and report resolved.');
      } else {
        await setReportStatus(report.id, action);
        setNote(action === 'resolved' ? 'Report resolved.' : 'Report dismissed.');
      }
      setReports((prev) =>
        prev.map((r) =>
          r.id === report.id
            ? { ...r, status: action === 'dismissed' ? 'dismissed' : 'resolved' }
            : r
        )
      );
    } catch {
      setNote('Something went wrong. Please try again.');
    } finally {
      setActing(null);
    }
  }

  if (loading) return null;
  if (reports.length === 0) return null;

  return (
    <section id="reports" className="mt-10 scroll-mt-24">
      <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold text-ink">
        <Flag className="h-5 w-5 text-red-text" strokeWidth={2} />
        Listing reports
        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-900 dark:text-red-200">
          {openCount} open
        </span>
      </h2>
      {note && (
        <p className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-ink">
          {note}
        </p>
      )}
      <div className="mt-3 space-y-3">
        {reports.map((r) => (
          <div
            key={r.id}
            className={`rounded-xl border p-4 ${
              r.status === 'open'
                ? 'border-red-200 bg-white dark:border-red-900'
                : 'border-line bg-neutral-100 opacity-70'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="text-sm">
                <Link
                  href={`/listing/${r.listing_id}`}
                  className="font-semibold text-brand-link hover:underline"
                >
                  {r.listing_title}
                </Link>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-900 dark:text-red-200">
                    {r.reason}
                  </span>
                  <span>
                    reported by {r.reporter_name}
                    {' · '}
                    {new Date(r.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </p>
                {r.details && (
                  <p className="mt-1 italic text-muted">
                    “{r.details}”
                  </p>
                )}
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  r.status === 'open'
                    ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                    : r.status === 'resolved'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      : 'bg-neutral-200 text-neutral-600'
                }`}
              >
                {r.status}
              </span>
            </div>
            {r.status === 'open' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => act(r, 'takedown')}
                  disabled={acting === r.id}
                  className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-semibold text-on-dark hover:bg-red-700 disabled:opacity-50"
                >
                  Take down listing
                </button>
                <button
                  onClick={() => act(r, 'resolved')}
                  disabled={acting === r.id}
                  className="flex items-center gap-1.5 rounded-lg bg-green-solid px-4 py-1.5 text-sm font-semibold text-on-dark hover:opacity-90 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" strokeWidth={2} />
                  Resolved
                </button>
                <button
                  onClick={() => act(r, 'dismissed')}
                  disabled={acting === r.id}
                  className="rounded-lg border border-line bg-white px-4 py-1.5 text-sm font-semibold text-ink hover:bg-neutral-100 disabled:opacity-50"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {openCount === 0 && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted">
          <TriangleAlert className="h-4 w-4" strokeWidth={2} />
          No open reports.
        </p>
      )}
    </section>
  );
}
