'use client';

import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { Listing, listingAvailableBeds, lowestAvailableRent, minRent } from '@/lib/types';
import { escHtml, resolveListingCoords } from '@/lib/geo';

// Search-results map (Leaflet + OpenStreetMap, no API key). Each stay is
// a price pin; listings with a stored pin use it exactly, the rest are
// geocoded from locality + city (cached — see lib/geo.ts). Clicking a pin
// shows a small card linking to the listing.
//
// Pins show the lowest AVAILABLE rent (audit §B1); a fully-full listing
// shows its minimum rent and the popup reports 0 beds available.
// hideWhenEmpty (listing detail page): render nothing at all when no
// listing's coords resolve, instead of an empty map box.
export default function ListingsMap({
  listings,
  hideWhenEmpty = false,
}: {
  listings: Listing[];
  hideWhenEmpty?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const readyRef = useRef<Promise<{ L: any; map: any; layer: any }> | null>(null);
  const [locating, setLocating] = useState(true);
  const [placed, setPlaced] = useState(0);

  function ensureMap() {
    if (!readyRef.current) {
      readyRef.current = (async () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const L: any = (await import('leaflet')).default;
        const map = L.map(containerRef.current).setView([20.5937, 78.9629], 5);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);
        const layer = L.layerGroup().addTo(map);
        return { L, map, layer };
      })();
    }
    return readyRef.current;
  }

  // Unmount cleanup only
  useEffect(() => {
    return () => {
      if (readyRef.current) {
        readyRef.current.then(({ map }) => map.remove()).catch(() => undefined);
        readyRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { L, map, layer } = await ensureMap();
      if (cancelled) return;
      setLocating(true);
      layer.clearLayers();
      let count = 0;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bounds: any[] = [];
      try {
        // Resolve in parallel (the geo queue in lib/geo.ts still spaces the
        // Nominatim requests ~1.1s apart); each lookup now times out at 8s,
        // so one hung lookup can no longer stall the whole map, and the
        // "Locating stays…" state always clears in the finally below.
        const resolved = await Promise.all(
          listings.map(async (l) => ({ l, coords: await resolveListingCoords(l) }))
        );
        if (cancelled) return;
        for (const { l, coords } of resolved) {
          if (!coords) continue;
          const beds = listingAvailableBeds(l);
          const rent = beds > 0 ? lowestAvailableRent(l) : minRent(l);
          const icon = L.divIcon({
            className: 'bn-pin-wrap',
            html: `<div class="bn-pin">₹${rent.toLocaleString('en-IN')}</div>`,
          });
          const marker = L.marker([coords.lat, coords.lng], { icon }).addTo(layer);
          marker.bindPopup(
            `<div style="min-width:190px;font-family:Arial,sans-serif;">` +
              (l.photos[0]
                ? `<img src="${escHtml(l.photos[0])}" alt="" style="width:100%;height:90px;object-fit:cover;border-radius:8px;margin-bottom:6px;" />`
                : '') +
              `<b style="font-size:14px;">${escHtml(l.title)}</b><br/>` +
              `<span style="color:#666;font-size:12px;">${escHtml(l.locality)}, ${escHtml(l.city)}</span><br/>` +
              `<span style="color:${beds > 0 ? '#059669' : '#dc2626'};font-weight:600;font-size:12px;">` +
              `${beds} ${l.type === 'flat' ? 'spaces' : 'beds'} available</span>` +
              `<span style="font-size:12px;"> · ₹${rent.toLocaleString('en-IN')}/mo</span><br/>` +
              `<a href="/listing/${l.id}" style="color:#0e7490;font-weight:600;font-size:13px;">View stay →</a>` +
              `</div>`
          );
          bounds.push([coords.lat, coords.lng]);
          count++;
        }
      } finally {
        if (!cancelled) {
          setPlaced(count);
          setLocating(false);
        }
      }
      if (cancelled) return;
      if (bounds.length === 1) {
        map.setView(bounds[0], 14);
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [40, 40] });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listings]);

  if (hideWhenEmpty && !locating && placed === 0) return null;

  return (
    <div className="relative mt-4">
      <div
        ref={containerRef}
        className="isolate z-0 h-[480px] w-full overflow-hidden rounded-xl border border-line"
      />
      {(locating || (placed === 0 && !locating)) && (
        <p className="pointer-events-none absolute left-3 top-3 z-[500] inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-muted shadow dark:bg-neutral-900/90">
          <MapPin className="h-3.5 w-3.5" strokeWidth={2} />
          {locating ? 'Locating stays…' : 'No locations found for these stays'}
        </p>
      )}
      {!locating && placed > 0 && (
        <p className="pointer-events-none absolute left-3 top-3 z-[500] inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-muted shadow dark:bg-neutral-900/90">
          <MapPin className="h-3.5 w-3.5" strokeWidth={2} />
          {placed} stay{placed === 1 ? '' : 's'} on the map — pins show rent/month
        </p>
      )}
    </div>
  );
}
