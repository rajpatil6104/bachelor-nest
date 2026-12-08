'use client';

import { useState } from 'react';

export default function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [active, setActive] = useState(0);

  if (photos.length === 0) {
    return (
      <div className="flex h-56 flex-col items-center justify-center gap-1 rounded-xl bg-gradient-to-br from-brand-500 to-navy-800 px-4 text-center">
        <span className="font-display text-xl font-bold text-on-dark">{title}</span>
        <span className="text-sm text-on-dark/80">Photos coming soon</span>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="relative flex h-72 items-center justify-center overflow-hidden bg-neutral-100 sm:h-96">
        <img
          src={photos[active]}
          alt={`${title} — photo ${active + 1}`}
          className="h-full w-full object-cover"
        />
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-on-dark">
          Photo {active + 1} of {photos.length}
        </span>
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-3">
          {photos.map((src, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === active ? 'border-brand-action' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={src} alt={`Thumbnail ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
