'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import SearchResultRow from '@/components/SearchResultRow';
import dynamic from 'next/dynamic';

const ListingsMap = dynamic(() => import('@/components/ListingsMap'), { ssr: false });
import { createAlert, getListings } from '@/lib/db';
import { useAuth } from '@/lib/auth';
import { AMENITY_OPTIONS, Listing, ListingType, RoomType, SearchFilters, minRent } from '@/lib/types';

const TYPE_OPTIONS: { value: ListingType; label: string }[] = [
  { value: 'pg', label: 'PG' },
  { value: 'hostel', label: 'Hostel' },
  { value: 'room', label: 'Room' },
  { value: 'flat', label: 'Flat' },
  { value: 'coliving', label: 'Co-living' },
];

// Figma search sidebar shows the most common amenities as checkboxes;
// the full list lives in the listing wizard.
const SIDEBAR_AMENITIES = ['WiFi', 'Food included', 'Power backup', 'Parking', 'AC', 'Laundry'];

type Sort = 'recommended' | 'price-asc' | 'price-desc' | 'rating';

function SearchResults() {
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertSaved, setAlertSaved] = useState(false);
  const [alertBusy, setAlertBusy] = useState(false);
  const [alertError, setAlertError] = useState('');
  const [view, setView] = useState<'list' | 'map'>('list');

  const [city, setCity] = useState(params.get('city') ?? '');
  const [maxBudget, setMaxBudget] = useState(params.get('maxBudget') ?? '');
  const [types, setTypes] = useState<ListingType[]>(
    params.get('type') ? [(params.get('type') as ListingType)] : []
  );
  const [roomType, setRoomType] = useState<RoomType | ''>((params.get('roomType') as RoomType) ?? '');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('recommended');

  useEffect(() => {
    setLoading(true);
    const filters: SearchFilters = {
      city: city || undefined,
      maxBudget: maxBudget ? Number(maxBudget) : undefined,
      roomType: roomType || undefined,
    };
    getListings(filters).then((data) => {
      setListings(data);
      setLoading(false);
    });
  }, [city, maxBudget, roomType]);

  // Stay type + amenities refine the server-filtered results on the client,
  // so the sidebar can offer multi-select checkboxes.
  const visible = useMemo(() => {
    let out = listings;
    if (types.length > 0) out = out.filter((l) => types.includes(l.type));
    if (amenities.length > 0)
      out = out.filter((l) => amenities.every((a) => l.amenities.includes(a)));
    if (sort === 'price-asc') out = [...out].sort((a, b) => minRent(a) - minRent(b));
    if (sort === 'price-desc') out = [...out].sort((a, b) => minRent(b) - minRent(a));
    if (sort === 'rating')
      out = [...out].sort((a, b) => (b.avg_rating ?? 0) - (a.avg_rating ?? 0));
    return out;
  }, [listings, types, amenities, sort]);

  function toggleType(t: ListingType) {
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  function toggleAmenity(a: string) {
    setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  function clearAll() {
    setCity('');
    setMaxBudget('');
    setTypes([]);
    setRoomType('');
    setAmenities([]);
    setSort('recommended');
  }

  async function handleCreateAlert() {
    if (!user) {
      router.push('/login?next=/search');
      return;
    }
    if (user.role !== 'tenant' || !city.trim()) return;
    setAlertBusy(true);
    setAlertError('');
    try {
      await createAlert(user.id, {
        city: city.trim(),
        maxBudget: maxBudget ? Number(maxBudget) : undefined,
        roomType: roomType || undefined,
      });
      setAlertSaved(true);
      setTimeout(() => setAlertSaved(false), 3500);
    } catch {
      setAlertError('Could not save the alert. Please try again.');
    } finally {
      setAlertBusy(false);
    }
  }

  const inputCls =
    'w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-zinc-700 dark:bg-zinc-800';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">{city.trim() ? `Stays in ${city.trim()}` : 'Find your stay'}</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        {loading
          ? 'Searching…'
          : `${visible.length} stay${visible.length === 1 ? '' : 's'} found · Live vacancy updated by owners`}
      </p>

      <div className="mt-6 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
        {/* Filters sidebar — Figma frame 02 */}
        <aside className="mb-6 lg:mb-0">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-20 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Filters</h2>
              <button onClick={clearAll} className="text-sm font-medium text-brand-600 hover:underline">
                Clear all
              </button>
            </div>

            <label className="mt-4 block text-sm font-semibold" htmlFor="f-city">
              City
            </label>
            <input
              id="f-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Bengaluru"
              className={`${inputCls} mt-1.5`}
            />

            <label className="mt-4 block text-sm font-semibold" htmlFor="f-budget">
              Max budget
            </label>
            <input
              id="f-budget"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              type="number"
              placeholder="₹8,000 / month"
              className={`${inputCls} mt-1.5`}
            />

            <label className="mt-4 block text-sm font-semibold" htmlFor="f-slider">
              Budget
            </label>
            <input
              id="f-slider"
              type="range"
              min={3000}
              max={15000}
              step={500}
              value={maxBudget ? Math.min(15000, Math.max(3000, Number(maxBudget))) : 15000}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="mt-2 w-full accent-brand-600"
            />
            <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>₹3,000</span>
              <span>₹15,000</span>
            </div>

            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">Stay type</legend>
              <div className="mt-2 space-y-2">
                {TYPE_OPTIONS.map((o) => (
                  <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={types.includes(o.value)}
                      onChange={() => toggleType(o.value)}
                      className="h-4 w-4 accent-brand-600"
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="mt-4 block text-sm font-semibold" htmlFor="f-room">
              Sharing
            </label>
            <select
              id="f-room"
              value={roomType}
              onChange={(e) => setRoomType(e.target.value as RoomType | '')}
              className={`${inputCls} mt-1.5`}
            >
              <option value="">Any sharing</option>
              <option value="single">Single</option>
              <option value="double">Double sharing</option>
              <option value="triple">Triple sharing</option>
              <option value="dorm">Dorm</option>
            </select>

            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">Amenities</legend>
              <div className="mt-2 space-y-2">
                {SIDEBAR_AMENITIES.filter((a) => AMENITY_OPTIONS.includes(a)).map((a) => (
                  <label key={a} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={amenities.includes(a)}
                      onChange={() => toggleAmenity(a)}
                      className="h-4 w-4 accent-brand-600"
                    />
                    {a}
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              onClick={handleCreateAlert}
              disabled={alertBusy || !city.trim()}
              title={city.trim() ? 'Get notified when matching stays appear' : 'Enter a city first'}
              className="mt-5 w-full rounded-full border border-brand-600 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-40 dark:border-brand-500 dark:text-brand-300 dark:hover:bg-brand-950"
            >
              {alertSaved ? '🔔 Alert saved!' : '🔔 Alert me about new stays'}
            </button>
            {alertError && <p className="mt-2 text-sm text-red-600">{alertError}</p>}
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold">
              {loading ? 'Searching…' : `${visible.length} stay${visible.length === 1 ? '' : 's'} found`}
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="sr-only">
                Sort results
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="rounded-full border border-zinc-300 px-3 py-1.5 text-sm font-medium outline-none dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="rating">Rating</option>
              </select>
              <div className="flex gap-2">
                <button
                  onClick={() => setView('list')}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                    view === 'list'
                      ? 'bg-brand-600 text-white'
                      : 'border border-zinc-300 hover:border-brand-500 dark:border-zinc-700'
                  }`}
                >
                  ☰ List
                </button>
                <button
                  onClick={() => setView('map')}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                    view === 'map'
                      ? 'bg-brand-600 text-white'
                      : 'border border-zinc-300 hover:border-brand-500 dark:border-zinc-700'
                  }`}
                >
                  🗺️ Map
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <p className="mt-8 text-zinc-500">Searching…</p>
          ) : visible.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 p-12 text-center text-zinc-500">
              No stays match your filters. Try widening the budget or city — or save an
              alert from the sidebar and we&apos;ll watch for new ones.
            </div>
          ) : view === 'map' ? (
            <div className="mt-4">
              <ListingsMap listings={visible} />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {visible.map((l, i) => (
                <SearchResultRow key={l.id} listing={l} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="p-8 text-zinc-500">Loading…</p>}>
      <SearchResults />
    </Suspense>
  );
}
