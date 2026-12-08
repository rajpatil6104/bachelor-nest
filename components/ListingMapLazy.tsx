'use client';

import dynamic from 'next/dynamic';
import type { Listing } from '@/lib/types';

// Leaflet needs the browser, so the map is client-only. `ssr: false` is not
// allowed in Server Components (Next 16) — this tiny client wrapper is the
// documented way for a server page (e.g. the listing detail page) to use it.
const ListingsMap = dynamic(() => import('@/components/ListingsMap'), { ssr: false });

export default function ListingMapLazy({
  listings,
  hideWhenEmpty = false,
}: {
  listings: Listing[];
  hideWhenEmpty?: boolean;
}) {
  return <ListingsMap listings={listings} hideWhenEmpty={hideWhenEmpty} />;
}
