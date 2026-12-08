'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BedDouble,
  BedSingle,
  Building,
  CalendarDays,
  Check,
  Eye,
  Heart,
  KeyRound,
  MessageCircle,
  Minus,
  Percent,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import { deleteListing, getOwnerListings, getOwnerInquiries, getOwnerStats, setInquiryStatus } from '@/lib/db';
import { notifyEvent } from '@/lib/notify';
import { getSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import OwnerGate from '@/components/owner/OwnerGate';
import {
  Inquiry,
  Listing,
  ListingStats,
  ROOM_LABELS,
  TYPE_LABELS,
  availableBeds,
  listingAvailableBeds,
} from '@/lib/types';

function statusPill(status: string) {
  if (status === 'approved' || status === 'accepted')
    return 'bg-green-100 text-green-800';
  if (status === 'rejected')
    return 'bg-red-100 text-red-800';
  if (status === 'done')
    return 'bg-blue-100 text-blue-800';
  return 'bg-amber-100 text-amber-800';
}

export default function OwnerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [listingStats, setListingStats] = useState<Record<string, ListingStats>>({});
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'owner')) {
      router.replace('/login?next=/owner');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || user.role !== 'owner') return;
    Promise.all([getOwnerListings(user.id), getOwnerInquiries(user.id)]).then(
      ([l, inq]) => {
        setListings(l);
        // Rejected visit cards are not kept in the owner's inbox
        setInquiries(inq.filter((i) => i.status !== 'rejected'));
        setLoading(false);
      }
    );
    // Analytics are decorative — never let them break the dashboard
    // (e.g. before migration_analytics.sql has been run).
    getOwnerStats(user.id)
      .then(setListingStats)
      .catch(() => setListingStats({}));
  }, [user]);

  const stats = useMemo(() => {
    const totalBeds = listings.reduce((s, l) => s + l.rooms.reduce((a, r) => a + r.total_beds, 0), 0);
    const freeBeds = listings.reduce((s, l) => s + listingAvailableBeds(l), 0);
    const occupied = totalBeds - freeBeds;
    return {
      buildings: listings.length,
      active: listings.filter((l) => l.status === 'approved').length,
      totalBeds,
      freeBeds,
      occupancy: totalBeds ? Math.round((occupied / totalBeds) * 100) : 0,
    };
  }, [listings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter((l) =>
      `${l.title} ${l.locality} ${l.city}`.toLowerCase().includes(q)
    );
  }, [listings, query]);

  const adjustOccupied = async (listingId: string, roomId: string, delta: number) => {
    setListings((prev) =>
      prev.map((l) =>
        l.id === listingId
          ? {
              ...l,
              rooms: l.rooms.map((r) => {
                if (r.id !== roomId) return r;
                const next = Math.min(r.total_beds, Math.max(0, r.occupied_beds + delta));
                return { ...r, occupied_beds: next };
              }),
            }
          : l
      )
    );
    const sb = getSupabase();
    if (sb) {
      const room = listings
        .find((l) => l.id === listingId)
        ?.rooms.find((r) => r.id === roomId);
      if (room) {
        const next = Math.min(room.total_beds, Math.max(0, room.occupied_beds + delta));
        await sb.from('rooms').update({ occupied_beds: next }).eq('id', roomId);
      }
    }
  };

  const moderateInquiry = async (id: string, status: 'accepted' | 'rejected' | 'done') => {
    setActing(id);
    try {
      await setInquiryStatus(id, status);
      void notifyEvent(
        status === 'accepted'
          ? 'visit_accepted'
          : status === 'rejected'
            ? 'visit_rejected'
            : 'visit_done',
        { inquiryId: id }
      );
      setInquiries((prev) =>
        status === 'rejected'
          ? prev.filter((i) => i.id !== id) // rejected card disappears
          : prev.map((i) => (i.id === id ? { ...i, status } : i))
      );
    } finally {
      setActing(null);
    }
  };

  const removeListing = async (id: string) => {
    setRemoving(true);
    try {
      await deleteListing(id);
      setListings((prev) => prev.filter((l) => l.id !== id));
      setNotice('Listing removed permanently.');
    } catch {
      setNotice('Could not remove the listing. Please try again.');
    } finally {
      setRemoving(false);
      setConfirmRemoveId(null);
    }
  };

  if (authLoading || loading) return <p className="p-8 text-muted">Loading your dashboard…</p>;
  if (!user || user.role !== 'owner') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-action">
          <KeyRound size={40} strokeWidth={2} />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-ink">Owners only</h1>
        <p className="mt-2 text-sm text-muted">Log in with an owner account to manage your properties.</p>
        <Link href="/login?next=/owner"
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-brand-action px-6 font-semibold text-on-dark hover:opacity-90">
          Log in
        </Link>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Buildings', value: String(stats.buildings), icon: Building, tint: 'bg-bg text-ink' },
    { label: 'Active Listings', value: String(stats.active), icon: Check, tint: 'bg-green-50 text-green-800' },
    { label: 'Total Beds', value: String(stats.totalBeds), icon: BedDouble, tint: 'bg-red-50 text-red-text' },
    { label: 'Available Beds', value: String(stats.freeBeds), icon: BedSingle, tint: 'bg-blue-50 text-blue-900' },
    { label: 'Occupancy Rate', value: `${stats.occupancy}%`, icon: Percent, tint: 'bg-purple-50 text-purple-900' },
  ];

  return (
    <OwnerGate>
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">Buildings</h1>
        <Link
          href="/owner/add"
          className="inline-flex h-10 items-center gap-1 rounded-lg bg-brand-action px-5 font-semibold text-on-dark hover:opacity-90"
        >
          <Plus size={20} strokeWidth={2} /> Add listing
        </Link>
      </div>

      {notice && (
        <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-ink">
          {notice}
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-white p-4">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tint}`}>
              <s.icon size={20} strokeWidth={2} />
            </span>
            <p className="mt-3 font-display text-3xl font-bold text-ink">{s.value}</p>
            <p className="mt-1 text-sm text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Buildings list */}
      <div className="mt-8">
        <h2 className="font-display text-lg font-bold text-ink">Your buildings</h2>
        <div className="relative mt-3">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">
            <Search size={20} strokeWidth={2} />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search buildings…"
            className="w-full rounded-lg border border-line bg-white py-3 pl-11 pr-4 text-ink placeholder:text-muted focus:border-brand-action focus:outline-none"
          />
        </div>

        {filtered.length === 0 && (
          <div className="mt-6 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
              <Building size={40} strokeWidth={2} />
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-ink">List your first property</h2>
            <p className="mx-auto mt-2 max-w-md text-muted">
              Get started by adding your property. Once listed, you&apos;ll unlock leads,
              visit requests, chats, and more.
            </p>
            <Link href="/owner/add"
              className="mt-6 inline-flex h-[46px] items-center rounded-lg bg-brand-action px-8 font-bold text-on-dark hover:opacity-90">
              <Plus size={20} strokeWidth={2} /> Add PG/Flat/Hostel
            </Link>
          </div>
        )}

        <div className="mt-4 space-y-4">
          {filtered.map((l) => (
            <div key={l.id}
              className="overflow-hidden rounded-xl border border-line bg-white">
              <div className="flex gap-4 p-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-500 to-navy-800">
                  {l.photos[0] ? (
                    <img src={l.photos[0]} alt={l.title} className="h-full w-full object-cover" />
                  ) : (
                    <Building size={32} strokeWidth={2} className="text-on-dark/80" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="rounded-full bg-bg px-2 py-0.5 text-xs font-medium text-ink">
                        {TYPE_LABELS[l.type]}
                      </span>
                      <h3 className="mt-1 truncate font-bold text-ink">{l.title}</h3>
                      <p className="truncate text-sm text-muted">
                        {l.locality}, {l.city} ·{' '}
                        <span className="font-semibold text-green-800">
                          {listingAvailableBeds(l)} {l.type === 'flat' ? 'spaces' : 'beds'} free
                        </span>
                        {(() => {
                          const beds = l.rooms.reduce((a, r) => a + r.total_beds, 0);
                          const occ = beds
                            ? Math.round(((beds - listingAvailableBeds(l)) / beds) * 100)
                            : 0;
                          return <span> · Occupancy {occ}%</span>;
                        })()}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusPill(l.status)}`}>
                      {l.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 px-4 pb-4">
                {l.rooms.map((r) => (
                  <div key={r.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-bg px-4 py-3">
                    <div className="text-sm text-ink">
                      <span className="font-medium">{r.label || ROOM_LABELS[r.room_type]}</span>
                      <span className="text-muted">
                        {' '}· ₹{r.rent_per_bed.toLocaleString('en-IN')}
                        {l.type === 'flat' || l.type === 'room' ? '/mo' : '/bed'} · {availableBeds(r)} of {r.total_beds} free
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs text-muted">Occupied: {r.occupied_beds}</span>
                      <button onClick={() => adjustOccupied(l.id, r.id, -1)} disabled={r.occupied_beds === 0}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink disabled:opacity-30"
                        aria-label="Decrease occupied"><Minus size={16} strokeWidth={2} /></button>
                      <button onClick={() => adjustOccupied(l.id, r.id, 1)} disabled={r.occupied_beds === r.total_beds}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink disabled:opacity-30"
                        aria-label="Increase occupied"><Plus size={16} strokeWidth={2} /></button>
                    </div>
                  </div>
                ))}
                {listingStats[l.id] && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-xl bg-bg px-4 py-2.5 text-sm text-muted">
                    <span className="inline-flex items-center gap-1"><Eye size={16} strokeWidth={2} /> {listingStats[l.id].views} views</span>
                    <span className="inline-flex items-center gap-1"><Heart size={16} strokeWidth={2} /> {listingStats[l.id].saves} saves</span>
                    <span className="inline-flex items-center gap-1"><CalendarDays size={16} strokeWidth={2} /> {listingStats[l.id].inquiries} enquiries</span>
                    <span className="inline-flex items-center gap-1"><Check size={16} strokeWidth={2} /> {listingStats[l.id].visitsDone} visits done</span>
                    {listingStats[l.id].avgRating != null && (
                      <span className="inline-flex items-center gap-1"><Star size={16} strokeWidth={2} className="text-amber-800" /> {listingStats[l.id].avgRating} ({listingStats[l.id].reviewCount} reviews)</span>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/owner/edit/${l.id}`}
                    className="inline-flex h-8 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-bg"
                  >
                    Edit
                  </Link>
                  <Link
                    href={`/listing/${l.id}`}
                    className="inline-flex h-8 items-center rounded-lg bg-navy-800 px-4 text-sm font-semibold text-on-dark hover:bg-navy-900"
                  >
                    View listing
                  </Link>
                  {confirmRemoveId === l.id ? (
                    <span className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-red-text">Remove permanently?</span>
                      <button onClick={() => removeListing(l.id)} disabled={removing}
                        className="h-8 rounded-lg bg-red-600 px-3 text-xs font-semibold text-on-dark hover:bg-red-700 disabled:opacity-50">
                        {removing ? 'Removing…' : 'Yes, remove'}
                      </button>
                      <button onClick={() => setConfirmRemoveId(null)} disabled={removing}
                        className="h-8 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink disabled:opacity-50">
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button onClick={() => setConfirmRemoveId(l.id)}
                      className="text-sm font-medium text-red-text hover:underline">
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Visit requests */}
      {inquiries.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-lg font-bold text-ink">
            Visit requests{' '}
            <span className="ml-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-ink">
              {inquiries.filter((i) => i.status === 'pending').length} pending
            </span>
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="px-4 py-3 font-semibold">Listing</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Visit date</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.map((inq) => (
                  <tr key={inq.id} className="border-b border-line align-top last:border-b-0">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{inq.listing_title}</p>
                      <p className="text-xs text-muted">
                        {[inq.listing_locality, inq.listing_city].filter(Boolean).join(', ')}
                      </p>
                      {inq.message && (
                        <p className="mt-1 text-xs text-muted">“{inq.message}”</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink">
                      {inq.preferred_date ?? 'No date specified'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${statusPill(inq.status)}`}>
                        {inq.status === 'done' ? 'visit completed' : inq.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {inq.status === 'pending' && (
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/chat?listing=${inq.listing_id}&with=${inq.tenant_id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand-action px-3 text-sm font-semibold text-brand-action hover:bg-brand-50"
                          >
                            <MessageCircle size={16} strokeWidth={2} /> Chat
                          </Link>
                          <button onClick={() => moderateInquiry(inq.id, 'rejected')} disabled={acting === inq.id}
                            className="h-8 rounded-lg border border-red-300 px-3 text-sm font-semibold text-red-text hover:bg-red-50 disabled:opacity-50">
                            Decline
                          </button>
                          <button onClick={() => moderateInquiry(inq.id, 'accepted')} disabled={acting === inq.id}
                            className="h-8 rounded-lg bg-green-solid px-3 text-sm font-semibold text-on-dark hover:opacity-90 disabled:opacity-50">
                            {acting === inq.id ? 'Saving…' : 'Accept'}
                          </button>
                        </div>
                      )}
                      {inq.status === 'accepted' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted">Did the visit happen?</span>
                          <button onClick={() => moderateInquiry(inq.id, 'done')} disabled={acting === inq.id}
                            className="h-8 rounded-lg bg-brand-action px-3 text-sm font-semibold text-on-dark hover:opacity-90 disabled:opacity-50">
                            {acting === inq.id ? 'Saving…' : 'Mark visited'}
                          </button>
                        </div>
                      )}
                      {inq.status === 'done' && (
                        <p className="text-xs text-blue-800">
                          Visit confirmed — the tenant can now review this stay.
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
    </OwnerGate>
  );
}
