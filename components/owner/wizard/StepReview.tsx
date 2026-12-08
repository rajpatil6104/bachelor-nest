import { Building } from 'lucide-react';
import { TYPE_LABELS } from '@/lib/types';
import { WizardDraft } from './types';

export default function StepReview({
  draft,
  submitting,
  error,
  onSubmit,
}: {
  draft: WizardDraft;
  submitting: boolean;
  error: string;
  onSubmit: () => void;
}) {
  const units = draft.type === 'flat' ? draft.flatSpaces : draft.type === 'room' ? [draft.roomInfo] : draft.rooms;
  const beds = draft.type === 'flat' || draft.type === 'room'
    ? units.filter((u) => u.available).length
    : units.reduce((s, u) => s + u.total_beds, 0);
  const minRent = Math.min(...units.map((u) => u.rent_per_bed));
  const allAmenities = [...new Set([...draft.amenities, ...draft.services])];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-action">Step 6 of 6 · Review &amp; submit</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-ink">Almost there.</h2>
        <p className="mt-1 text-sm text-muted">Review how tenants will see your listing, then publish. We review within 24–48 hours.</p>
      </div>

      <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800">
        Your identity is verified — this listing goes to our team for a quick review and then live.
      </div>

      <div>
        <h3 className="font-display text-lg font-bold text-ink">What tenants will see</h3>
        <p className="text-sm text-muted">A preview of your listing</p>
        <div className="mt-3 overflow-hidden rounded-xl border border-line bg-white">
          <div className="relative flex h-48 items-center justify-center bg-gradient-to-br from-brand-500 to-navy-800">
            {draft.photos[0] ? (
              <img src={draft.photos[0].preview} alt="Cover" className="h-full w-full object-cover" />
            ) : (
              <Building size={48} strokeWidth={2} className="text-on-dark/80" />
            )}
            <span className="absolute left-3 top-3 rounded-lg bg-brand-action px-2 py-1 text-xs font-bold text-on-dark">
              {TYPE_LABELS[draft.type]}
            </span>
            <span className="absolute right-3 top-3 rounded-lg bg-black/50 px-2 py-1 text-xs font-semibold text-on-dark">
              {draft.photos.length} photos
            </span>
            <span className="absolute bottom-3 left-3 text-xl font-bold text-on-dark drop-shadow">
              {draft.title || 'Your property name'}
            </span>
          </div>
          <div className="p-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-bg px-3 py-1 text-ink">
                {draft.type === 'flat' ? `${beds} spaces` : `${beds} beds`}
              </span>
              <span className="rounded-full bg-bg px-3 py-1 text-ink">
                {units.length} room{units.length === 1 ? '' : 's'}
              </span>
              <span className="rounded-full bg-bg px-3 py-1 text-ink">
                {allAmenities.length} amenities
              </span>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-sm text-muted">
                FROM<br />
                <span className="text-2xl font-bold text-ink">
                  ₹{minRent.toLocaleString('en-IN')}
                </span>
                <span className="text-muted">/{draft.type === 'flat' || draft.type === 'room' ? 'mo' : 'bed/mo'}</span>
              </p>
              <p className="text-sm text-muted">
                AMENITIES<br />
                <span className="text-2xl font-bold text-ink">{allAmenities.length}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {error && <p className="text-sm text-red-text">{error}</p>}

      <button
        type="button"
        onClick={onSubmit}
        disabled={submitting}
        className="h-[46px] w-full rounded-lg bg-brand-action text-lg font-bold text-on-dark hover:opacity-90 disabled:opacity-50"
      >
        {submitting ? 'Publishing…' : 'Create Building'}
      </button>
    </div>
  );
}
