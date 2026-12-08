'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, Search } from 'lucide-react';
import { getAdminActions, type AdminAction } from '@/lib/db';

const ACTION_TEXT: Record<string, string> = {
  'listing.approved': 'approved listing',
  'listing.rejected': 'rejected listing',
  'owner.kyc_verified': 'verified owner KYC for',
  'owner.kyc_rejected': 'rejected owner KYC for',
  'owner.suspended': 'suspended owner',
  'owner.reinstated': 'reinstated owner',
  'owner.deleted': 'deleted owner account',
};

function relativeTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const secs = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (secs < 60) return 'Just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

type DateRange = 'all' | '7d' | '30d';

const DATE_RANGES: { key: DateRange; label: string }[] = [
  { key: 'all', label: 'All time' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
];

// Audit trail of moderation actions (migration_admin_log.sql). Logging is
// best-effort in lib/db — before the migration runs this simply stays empty.
export default function AdminActivity() {
  const [actions, setActions] = useState<AdminAction[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<DateRange>('all');
  // Captured once at mount — the date filter is relative to page load.
  const [now] = useState(() => Date.now());

  useEffect(() => {
    let on = true;
    getAdminActions()
      .then((rows) => {
        if (on) {
          setActions(rows);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (on) setLoaded(true);
      });
    return () => {
      on = false;
    };
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cutoff =
      range === 'all' ? 0 : now - (range === '7d' ? 7 : 30) * 24 * 60 * 60 * 1000;
    return actions.filter((a) => {
      if (cutoff) {
        const t = new Date(a.createdAt).getTime();
        if (Number.isNaN(t) || t < cutoff) return false;
      }
      if (!q) return true;
      return (
        (a.adminEmail ?? '').toLowerCase().includes(q) ||
        (a.targetLabel ?? '').toLowerCase().includes(q) ||
        (ACTION_TEXT[a.action] ?? a.action).toLowerCase().includes(q)
      );
    });
  }, [actions, query, range, now]);

  return (
    <div id="activity" className="mt-10 scroll-mt-24">
      <h2 className="flex items-center gap-2 text-xl font-bold text-ink">
        <Activity className="h-5 w-5 text-brand-action" strokeWidth={2} />
        Admin activity
      </h2>
      <p className="mt-1 text-sm text-muted">
        The latest moderation actions and who took them.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={2} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search activity…"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm text-ink outline-none placeholder:text-grey-500 focus:border-brand-action"
          />
        </div>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value as DateRange)}
          aria-label="Filter by date"
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-action"
        >
          {DATE_RANGES.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {!loaded ? (
        <p className="mt-6 text-sm text-muted">Loading activity…</p>
      ) : actions.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-medium text-ink">No admin actions logged yet</p>
          <p className="mt-1 text-sm text-muted">
            Actions appear here once moderation happens. If the list stays empty,
            run <code className="rounded bg-neutral-100 px-1 py-0.5 text-xs">supabase/migration_admin_log.sql</code> in
            the Supabase SQL editor first.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-medium text-ink">No activity matches</p>
          <p className="mt-1 text-sm text-muted">Try a different search or date range.</p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
          {visible.map((a) => (
            <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-3 px-4 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="font-medium text-ink">{a.adminEmail ?? 'An admin'}</span>{' '}
                <span className="text-muted">
                  {ACTION_TEXT[a.action] ?? a.action}
                </span>{' '}
                {a.targetLabel && (
                  <span className="font-medium text-ink">“{a.targetLabel}”</span>
                )}
              </span>
              <span className="shrink-0 text-xs text-muted">{relativeTime(a.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
