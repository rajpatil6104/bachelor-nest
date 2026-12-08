'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Bell, Info, List, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import SearchResultRow from '@/components/SearchResultRow';
import dynamic from 'next/dynamic';

const ListingsMap = dynamic(() => import('@/components/ListingsMap'), { ssr: false });
import { createAlert, getListings, isDemoListing } from '@/lib/db';
import { useAuth } from '@/lib/auth';
import {
  AMENITY_OPTIONS,
  Listing,
  ListingType,
  RoomType,
  SearchFilters,
  listingAvailableBeds,
  lowestAvailableRent,
  minRent,
} from '@/lib/types';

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
// Gender filter: a stay matches when it allows the chosen gender —
// 'any' stays accept everyone, so they match both Boys and Girls.
type GenderFilter = '' | 'male' | 'female';

const GENDER_LABELS: Record<Exclude<GenderFilter, ''>, string> = {
  male: 'Boys',
  female: 'Girls',
};

// Headline price for sorting: cheapest room with a free bed; a
// fully-full listing sorts on its minimum rent (audit §B1).
const sortRent = (l: Listing) =>
  listingAvailableBeds(l) > 0 ? lowestAvailableRent(l) : minRent(l);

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
  const [sheetOpen, setSheetOpen] = useState(false);

  const [city, setCity] = useState(params.get('city') ?? '');
  const [maxBudget, setMaxBudget] = useState(params.get('maxBudget') ?? '');
  const [types, setTypes] = useState<ListingType[]>(
    params.get('type') ? [(params.get('type') as ListingType)] : []
  );
  const [roomType, setRoomType] = useState<RoomType | ''>((params.get('roomType') as RoomType) ?? '');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('recommended');
  const [gender, setGender] = useState<GenderFilter>(
    (params.get('gender') as GenderFilter) ?? ''
  );
  const [availableNow, setAvailableNow] = useState(params.get('availableNow') === '1');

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

  // Stay type + amenities + gender + available-now refine the
  // server-filtered results on the client, so the sidebar can offer
  // multi-select checkboxes.
  const visible = useMemo(() => {
    let out = listings;
    if (types.length > 0) out = out.filter((l) => types.includes(l.type));
    if (amenities.length > 0)
      out = out.filter((l) => amenities.every((a) => l.amenities.includes(a)));
    if (gender)
      out = out.filter((l) => l.gender_allowed === gender || l.gender_allowed === 'any');
    if (availableNow) out = out.filter((l) => listingAvailableBeds(l) > 0);
    if (sort === 'price-asc') out = [...out].sort((a, b) => sortRent(a) - sortRent(b));
    if (sort === 'price-desc') out = [...out].sort((a, b) => sortRent(b) - sortRent(a));
    if (sort === 'rating')
      out = [...out].sort((a, b) => (b.avg_rating ?? 0) - (a.avg_rating ?? 0));
    return out;
  }, [listings, types, amenities, sort, gender, availableNow]);

  const showingDemo = visible.some(isDemoListing);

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
    setGender('');
    setAvailableNow(false);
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

  // Active-filter chips (each removable) + Clear all.
  const chips: { key: string; label: string; clear: () => void }[] = [
    ...(city.trim()
      ? [{ key: 'city', label: `City: ${city.trim()}`, clear: () => setCity('') }]
      : []),
    ...(maxBudget
      ? [{ key: 'budget', label: `Up to ₹${Number(maxBudget).toLocaleString('en-IN')}`, clear: () => setMaxBudget('') }]
      : []),
    ...types.map((t) => ({
      key: `type-${t}`,
      label: TYPE_OPTIONS.find((o) => o.value === t)?.label ?? t,
      clear: () => toggleType(t),
    })),
    ...(roomType
      ? [{ key: 'room', label: roomType === 'single' ? 'Single' : `${roomType} sharing`, clear: () => setRoomType('') }]
      : []),
    ...(gender
      ? [{ key: 'gender', label: GENDER_LABELS[gender], clear: () => setGender('') }]
      : []),
    ...(availableNow
      ? [{ key: 'avail', label: 'Available now', clear: () => setAvailableNow(false) }]
      : []),
    ...amenities.map((a) => ({
      key: `am-${a}`,
      label: a,
      clear: () => toggleAmenity(a),
    })),
  ];

  const activeFilterCount = chips.length;

  const inputCls =
    'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-action';

  const filterPanel = (idPrefix: string) => (
    <div className="rounded-xl border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-ink">Filters</h2>
        <button onClick={clearAll} className="text-sm font-medium text-brand-link hover:underline">
          Clear all
        </button>
      </div>

      <label className="mt-4 block text-sm font-semibold text-ink" htmlFor={`${idPrefix}-city`}>
        City
      </label>
      <input
        id={`${idPrefix}-city`}
        value={city}
        onChange={(e) => setCity(e.target.value)}
        placeholder="Bengaluru"
        className={`${inputCls} mt-1.5`}
      />

      <label className="mt-4 block text-sm font-semibold text-ink" htmlFor={`${idPrefix}-budget`}>
        Max budget
      </label>
      <input
        id={`${idPrefix}-budget`}
        value={maxBudget}
        onChange={(e) => setMaxBudget(e.target.value)}
        type="number"
        min={3000}
        max={15000}
        step={500}
        placeholder="₹8,000 / month"
        className={`${inputCls} mt-1.5`}
      />

      <label className="mt-4 block text-sm font-semibold text-ink" htmlFor={`${idPrefix}-slider`}>
        Budget
      </label>
      <input
        id={`${idPrefix}-slider`}
        type="range"
        min={3000}
        max={15000}
        step={500}
        value={maxBudget ? Math.min(15000, Math.max(3000, Number(maxBudget))) : 15000}
        onChange={(e) => setMaxBudget(e.target.value)}
        className="mt-2 w-full accent-brand-600"
      />
      <div className="flex justify-between text-xs text-muted">
        <span>₹3,000</span>
        <span>₹15,000</span>
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-ink">Stay type</legend>
        <div className="mt-2 space-y-2">
          {TYPE_OPTIONS.map((o) => (
            <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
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

      <label className="mt-4 block text-sm font-semibold text-ink" htmlFor={`${idPrefix}-room`}>
        Sharing
      </label>
      <select
        id={`${idPrefix}-room`}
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

      <label className="mt-4 block text-sm font-semibold text-ink" htmlFor={`${idPrefix}-gender`}>
        Gender
      </label>
      <select
        id={`${idPrefix}-gender`}
        value={gender}
        onChange={(e) => setGender(e.target.value as GenderFilter)}
        className={`${inputCls} mt-1.5`}
      >
        <option value="">Anyone</option>
        <option value="male">Boys</option>
        <option value="female">Girls</option>
      </select>

      <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          checked={availableNow}
          onChange={(e) => setAvailableNow(e.target.checked)}
          className="h-4 w-4 accent-brand-600"
        />
        Available now
      </label>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-ink">Amenities</legend>
        <div className="mt-2 space-y-2">
          {SIDEBAR_AMENITIES.filter((a) => AMENITY_OPTIONS.includes(a)).map((a) => (
            <label key={a} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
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
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-brand-50 disabled:opacity-40 dark:hover:bg-brand-950"
      >
        <Bell className="h-4 w-4" strokeWidth={2} />
        {alertSaved ? 'Alert saved!' : 'Alert me about new stays'}
      </button>
      {alertError && <p className="mt-2 text-sm text-red-text">{alertError}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl bg-bg px-4 py-8">
      <h1 className="font-display text-2xl font-bold text-ink">
        {city.trim() ? `Stays in ${city.trim()}` : 'Find your stay'}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {loading
          ? 'Searching…'
          : `${visible.length} stay${visible.length === 1 ? '' : 's'} found · Live vacancy updated by owners`}
      </p>

      {showingDemo && !loading && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span>
            These are <strong>sample listings</strong> shown until real stays
            are listed. Booking a visit and chat are disabled on samples.
          </span>
        </div>
      )}

      {/* Mobile filters button — opens the bottom sheet (Figma 122:3210) */}
      <button
        onClick={() => setSheetOpen(true)}
        className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" strokeWidth={2} />
        Filters
        {activeFilterCount > 0 && (
          <span className="rounded-full bg-brand-action px-2 py-0.5 text-xs font-bold text-on-dark">
            {activeFilterCount}
          </span>
        )}
      </button>

      <div className="mt-6 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
        {/* Filters sidebar — desktop */}
        <aside className="mb-6 hidden lg:mb-0 lg:block">
          <div className="lg:sticky lg:top-20">{filterPanel('d')}</div>
        </aside>

        {/* Results */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold text-ink">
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
                className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink outline-none"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="rating">Rating</option>
              </select>
              <div className="flex gap-2" role="group" aria-label="Result view">
                <button
                  onClick={() => setView('list')}
                  aria-pressed={view === 'list'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${
                    view === 'list'
                      ? 'bg-brand-action text-on-dark'
                      : 'border border-line bg-white text-ink hover:border-brand-action'
                  }`}
                >
                  <List className="h-4 w-4" strokeWidth={2} />
                  List
                </button>
                <button
                  onClick={() => setView('map')}
                  aria-pressed={view === 'map'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${
                    view === 'map'
                      ? 'bg-brand-action text-on-dark'
                      : 'border border-line bg-white text-ink hover:border-brand-action'
                  }`}
                >
                  <MapIcon className="h-4 w-4" strokeWidth={2} />
                  Map
                </button>
              </div>
            </div>
          </div>

          {/* Filter-summary chips */}
          {chips.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <button
                  key={c.key}
                  onClick={c.clear}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink hover:border-brand-action"
                  aria-label={`Remove filter ${c.label}`}
                >
                  {c.label}
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              ))}
              <button
                onClick={clearAll}
                className="text-xs font-medium text-brand-link hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {loading ? (
            <p className="mt-8 text-muted">Searching…</p>
          ) : visible.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-line bg-white p-12 text-center text-muted">
              No stays match your filters. Try widening your budget or city — or save an
              alert from the sidebar and we&apos;ll watch for new ones.
            </div>
          ) : view === 'map' ? (
            <div className="mt-4">
              <p className="text-sm text-muted">
                {visible.length} stay{visible.length === 1 ? '' : 's'} found · Tap a pin to see the stay
              </p>
              <ListingsMap listings={visible} />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {visible.map((l, i) => (
                <SearchResultRow key={l.id} listing={l} index={i} isDemo={isDemoListing(l)} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile filters bottom sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button
            aria-label="Close filters"
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
            {filterPanel('m')}
            <button
              onClick={() => setSheetOpen(false)}
              className="mt-4 w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:opacity-90"
            >
              Show {visible.length} stay{visible.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted">Loading…</p>}>
      <SearchResults />
    </Suspense>
  );
}
