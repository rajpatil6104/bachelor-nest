import { Star } from 'lucide-react';

// Star row — the stars themselves use the warm amber accent (an icon, so
// the 3:1 graphics threshold applies); any rating *number* next to them
// must use text-amber-800 (audit §A10: plain amber text fails AA).
export default function Stars({ value, className = 'text-base' }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${className}`} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={16}
          strokeWidth={2}
          aria-hidden
          className={i <= Math.round(value) ? 'text-accent' : 'text-neutral-300'}
          fill={i <= Math.round(value) ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  );
}
