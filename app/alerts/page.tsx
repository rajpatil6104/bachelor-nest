'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Trash2 } from 'lucide-react';
import { deleteAlert, getAlerts, getListings } from '@/lib/db';
import { useAuth } from '@/lib/auth';
import { ROOM_LABELS, VacancyAlert } from '@/lib/types';

interface AlertWithMatches extends VacancyAlert {
  matchCount: number | null;
}

export default function AlertsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [alerts, setAlerts] = useState<AlertWithMatches[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login?next=/alerts');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const list = await getAlerts(user.id);
      const withMatches = await Promise.all(
        list.map(async (a) => {
          try {
            let matches = await getListings({
              city: a.city,
              maxBudget: a.max_budget ?? undefined,
              roomType: a.room_type ?? undefined,
            });
            if (a.locality) {
              const loc = a.locality.toLowerCase();
              matches = matches.filter(
                (l) =>
                  l.locality.toLowerCase().includes(loc) ||
                  l.address.toLowerCase().includes(loc)
              );
            }
            return { ...a, matchCount: matches.length };
          } catch {
            return { ...a, matchCount: null };
          }
        })
      );
      setAlerts(withMatches);
      setLoading(false);
    })();
  }, [user]);

  async function handleDelete(id: string) {
    await deleteAlert(id);
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  function viewUrl(a: VacancyAlert) {
    const p = new URLSearchParams();
    p.set('city', a.city);
    if (a.max_budget) p.set('maxBudget', String(a.max_budget));
    if (a.room_type) p.set('roomType', a.room_type);
    return `/search?${p.toString()}`;
  }

  if (authLoading || loading)
    return <p className="p-8 text-sm text-muted">Loading your alerts…</p>;

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
        <Bell className="h-6 w-6 text-brand-action" strokeWidth={2} />
        Vacancy alerts
      </h1>
      <p className="mt-1 text-sm text-muted">
        We email you the moment a matching stay opens up.
      </p>

      {alerts.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line bg-white p-12 text-center text-muted">
          No alerts yet. Search for a city on the{' '}
          <Link href="/search" className="font-medium text-brand-link hover:underline">
            search page
          </Link>{' '}
          and hit “Alert me about new stays”.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {alerts.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-5"
            >
              <div>
                <p className="font-display font-semibold text-ink">
                  {a.city}
                  {a.locality ? ` · ${a.locality}` : ''}
                </p>
                <p className="text-sm text-muted">
                  {a.max_budget ? `Up to ₹${a.max_budget.toLocaleString('en-IN')}/mo` : 'Any budget'}
                  {a.room_type ? ` · ${ROOM_LABELS[a.room_type]}` : ''}
                </p>
                <p className="mt-1 text-sm">
                  {a.matchCount === null ? (
                    <span className="text-grey-500">Couldn&apos;t check just now</span>
                  ) : a.matchCount > 0 ? (
                    <span className="font-semibold text-green-800 dark:text-green-200">
                      {a.matchCount} matching stay{a.matchCount === 1 ? '' : 's'} right now
                    </span>
                  ) : (
                    <span className="text-muted">No matches yet — we&apos;ll keep watching</span>
                  )}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={viewUrl(a)}
                  className="rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-on-dark hover:opacity-90"
                >
                  View matches
                </Link>
                <button
                  onClick={() => handleDelete(a.id)}
                  className="flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 text-sm font-medium text-muted hover:border-red-400 hover:text-red-text"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
