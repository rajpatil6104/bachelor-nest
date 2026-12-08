'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, CheckCircle2, ClipboardList, Flag, ShieldCheck, TriangleAlert, Users } from 'lucide-react';
import { getPendingListings, getReports, getAdminOwners, setListingStatus, type AdminOwner } from '@/lib/db';
import type { ListingReport } from '@/lib/types';
import { notifyEvent } from '@/lib/notify';
import { useAuth } from '@/lib/auth';
import KycReview from '@/components/admin/KycReview';
import ReportsReview from '@/components/admin/ReportsReview';
import OwnersDirectory from '@/components/admin/OwnersDirectory';
import AdminActivity from '@/components/admin/AdminActivity';
import {
  Listing,
  ROOM_LABELS,
  TYPE_LABELS,
} from '@/lib/types';

type Tab = 'review' | 'owners' | 'reports' | 'activity';

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [owners, setOwners] = useState<AdminOwner[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('review');
  const [rejectTarget, setRejectTarget] = useState<Listing | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      router.replace('/login?next=/admin');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    getPendingListings()
      .then(setListings)
      .finally(() => setLoading(false));
    // Stat cards only — the sections below fetch their own rows.
    getReports()
      .then(setReports)
      .catch(() => setReports([]));
    getAdminOwners()
      .then(setOwners)
      .catch(() => setOwners([]));
  }, [user]);

  const stats = (() => {
    const openReports = reports.filter((r) => r.status === 'open');
    const resolved = reports.filter((r) => r.status !== 'open');
    const oldestPending =
      listings.length > 0
        ? listings
            .map((l) => (l.created_at ? new Date(l.created_at).getTime() : NaN))
            .filter((t) => !Number.isNaN(t))
            .sort((a, b) => a - b)[0]
        : undefined;
    const lastResolved =
      resolved.length > 0
        ? resolved
            .map((r) => new Date(r.created_at).getTime())
            .filter((t) => !Number.isNaN(t))
            .sort((a, b) => b - a)[0]
        : undefined;
    const fmt = (t?: number) =>
      t
        ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : undefined;
    const totalListings = owners.reduce((s, o) => s + o.listings.length, 0);
    const liveListings = owners.reduce((s, o) => s + o.liveCount, 0);
    const pendingListings = owners.reduce((s, o) => s + o.pendingCount, 0);
    return [
      {
        label: 'Pending review',
        value: String(listings.length),
        caption: oldestPending ? `Oldest: ${fmt(oldestPending)}` : 'Nothing waiting',
        icon: ClipboardList,
      },
      {
        label: 'Open reports',
        value: String(openReports.length),
        caption: lastResolved ? `Last resolved ${fmt(lastResolved)}` : 'No reports yet',
        icon: Flag,
      },
      {
        label: 'Total owners',
        value: String(owners.length),
        caption: `${owners.filter((o) => o.kyc_status === 'verified').length} verified · ${
          owners.filter((o) => o.kyc_status === 'pending').length
        } pending KYC`,
        icon: Users,
      },
      {
        label: 'Total listings',
        value: String(totalListings),
        caption: `${liveListings} live · ${pendingListings} pending`,
        icon: Building2,
      },
    ];
  })();

  const openReports = reports.filter((r) => r.status === 'open').length;

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: 'review', label: 'Review queue', count: listings.length },
    { key: 'owners', label: 'Owners', count: owners.length },
    { key: 'reports', label: 'Reports', count: openReports },
    { key: 'activity', label: 'Activity' },
  ];

  async function moderate(id: string, status: 'approved' | 'rejected') {
    setActing(id);
    try {
      await setListingStatus(id, status);
      if (status === 'approved') {
        void notifyEvent('listing_approved_alerts', { listingId: id });
      }
      setListings((prev) => prev.filter((l) => l.id !== id));
    } finally {
      setActing(null);
    }
  }

  if (authLoading || loading)
    return <p className="p-8 text-muted">Loading pending listings…</p>;

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-action">
          <ShieldCheck className="h-8 w-8" strokeWidth={2} />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-ink">Admins only</h1>
        <p className="mt-2 text-sm text-muted">
          Log in with an admin account to review listings.
        </p>
        <Link
          href="/login?next=/admin"
          className="mt-6 inline-block rounded-lg bg-brand-action px-6 py-2.5 font-semibold text-on-dark hover:bg-brand-700"
        >
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold text-ink">Admin dashboard</h1>
      <p className="mt-1 text-sm text-muted">
        Review listings, verify owners and keep BachelorsNest safe.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-white p-4">
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <s.icon className="h-4 w-4 text-brand-action" strokeWidth={2} />
              {s.label}
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">{s.value}</p>
            <p className="mt-1 text-xs text-muted">{s.caption}</p>
          </div>
        ))}
      </div>

      {/* Tabs — Review queue, Owners, Reports, Activity (Figma Admin page). */}
      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-line" role="tablist" aria-label="Admin sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded-t-lg px-4 py-2.5 text-sm font-semibold ${
              tab === t.key
                ? 'border-b-2 border-brand-action bg-white text-brand-ink'
                : 'text-muted hover:text-ink'
            }`}
          >
            {t.label}
            {typeof t.count === 'number' && t.count > 0 && (
              <span
                className={`ml-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  tab === t.key ? 'bg-brand-50 text-brand-ink' : 'bg-neutral-100 text-muted'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Reject-listing confirmation, as drawn in Figma (Review queue frame). */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reject listing?"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-line bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-text dark:bg-red-900">
                <TriangleAlert className="h-5 w-5" strokeWidth={2} />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-ink">Reject listing?</h3>
                <p className="mt-1 text-sm text-muted">
                  “{rejectTarget.title}” will not go live. The owner will see your decision.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setRejectTarget(null)}
                disabled={acting === rejectTarget.id}
                className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-neutral-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const l = rejectTarget;
                  setRejectTarget(null);
                  void moderate(l.id, 'rejected');
                }}
                disabled={acting === rejectTarget.id}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-on-dark hover:bg-red-700 disabled:opacity-50"
              >
                {acting === rejectTarget.id ? 'Saving…' : 'Reject listing'}
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'review' && (
        <div id="review-queue" className="scroll-mt-24">
          <h2 className="mt-6 text-lg font-bold text-ink">Review queue</h2>
          <p className="mt-0.5 text-sm text-muted">
            {listings.length === 0
              ? 'Nothing waiting for review'
              : `${listings.length} propert${listings.length === 1 ? 'y' : 'ies'} waiting for verification. Approved listings go live instantly.`}
          </p>

          <KycReview />

          {listings.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-line bg-white p-12 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-green-solid" strokeWidth={2} />
              <p className="mt-3 font-medium text-ink">All caught up!</p>
              <p className="text-sm text-muted">No pending listings right now.</p>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {listings.map((l) => (
                <div
                  key={l.id}
                  className="rounded-xl border border-line bg-white p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                        {TYPE_LABELS[l.type]} · pending
                      </span>
                      <h2 className="mt-2 font-display text-lg font-bold text-ink">{l.title}</h2>
                      <p className="text-sm text-muted">
                        {l.address}, {l.locality}, {l.city}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setRejectTarget(l)}
                        disabled={acting === l.id}
                        className="rounded-lg border border-red-300 px-5 py-2 text-sm font-semibold text-red-text hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:hover:bg-red-950"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => moderate(l.id, 'approved')}
                        disabled={acting === l.id}
                        className="rounded-lg bg-green-solid px-5 py-2 text-sm font-semibold text-on-dark hover:opacity-90 disabled:opacity-50"
                      >
                        {acting === l.id ? 'Saving…' : 'Approve'}
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-ink">{l.description}</p>

                  {l.photos.length > 0 && (
                    <div className="mt-3 flex gap-2 overflow-x-auto">
                      {l.photos.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt={`${l.title} photo ${i + 1}`}
                          className="h-20 w-28 shrink-0 rounded-lg object-cover"
                        />
                      ))}
                    </div>
                  )}

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">Rooms</h3>
                      <ul className="mt-1 space-y-1 text-sm text-muted">
                        {l.rooms.map((r) => (
                          <li key={r.id}>
                            {ROOM_LABELS[r.room_type]} — {r.total_beds} beds · ₹
                            {r.rent_per_bed.toLocaleString('en-IN')}/bed · deposit ₹
                            {r.deposit.toLocaleString('en-IN')}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">Amenities</h3>
                      <p className="mt-1 text-sm text-muted">
                        {l.amenities.join(', ') || '—'}
                      </p>
                      <h3 className="mt-3 text-sm font-semibold text-ink">House rules</h3>
                      <p className="mt-1 text-sm text-muted">
                        {l.house_rules || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'owners' && <OwnersDirectory />}

      {tab === 'reports' && (
        reports.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-line bg-white p-12 text-center">
            <Flag className="mx-auto h-10 w-10 text-muted" strokeWidth={2} />
            <p className="mt-3 font-medium text-ink">No open reports.</p>
            <p className="text-sm text-muted">Reports from tenants will show up here.</p>
          </div>
        ) : (
          <ReportsReview />
        )
      )}

      {tab === 'activity' && <AdminActivity />}
    </div>
  );
}
