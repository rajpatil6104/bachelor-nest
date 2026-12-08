'use client';

import { useState } from 'react';

export default function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [active, setActive] = useState(0);

  if (photos.length === 0) {
    return (
      <div className="flex h-56 flex-col items-center justify-center gap-1 bg-gradient-to-br from-brand-500 to-navy-800 px-4 text-center">
        <span className="text-xl font-bold text-white">{title}</span>
        <span className="text-sm text-white/80">Photos coming soon</span>
      </div>
    );
  }

  return (
    <div>
      <div className="relative flex h-72 items-center justify-center overflow-hidden bg-zinc-100 dark:bg-zinc-800 sm:h-96">
        <img
          src={photos[active]}
          alt={`${title} — photo ${active + 1}`}
          className="h-full w-full object-cover"
        />
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
          Photo {active + 1} of {photos.length}
        </span>
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-3">
          {photos.map((src, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === active ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100'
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
