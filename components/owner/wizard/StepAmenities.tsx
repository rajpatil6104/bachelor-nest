import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { AMENITY_CATEGORIES } from '@/lib/types';
import { WizardDraft } from './types';

export default function StepAmenities({
  draft,
  update,
}: {
  draft: WizardDraft;
  update: (patch: Partial<WizardDraft>) => void;
}) {
  const [custom, setCustom] = useState('');

  const toggle = (a: string) =>
    update({
      amenities: draft.amenities.includes(a)
        ? draft.amenities.filter((x) => x !== a)
        : [...draft.amenities, a],
    });

  function addCustom() {
    const v = custom.trim();
    if (v && !draft.amenities.includes(v)) update({ amenities: [...draft.amenities, v] });
    setCustom('');
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-action">Step 4 of 6 · Amenities</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-ink">What&apos;s in the building?</h2>
        <p className="mt-1 text-sm text-muted">Tick the shared facilities tenants will have access to.</p>
      </div>

      {AMENITY_CATEGORIES.map((cat) => (
        <div key={cat.title} className="rounded-xl border border-line bg-white p-6">
          <h3 className="font-display text-lg font-bold text-ink">{cat.title}</h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {cat.items.map((a) => {
              const on = draft.amenities.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggle(a)}
                  className={`flex items-center gap-2 rounded-lg border-2 px-4 py-3 text-left font-medium transition ${
                    on
                      ? 'border-brand-action bg-brand-50 text-brand-ink'
                      : 'border-line text-ink'
                  }`}
                >
                  {on && <Check size={16} strokeWidth={2} className="shrink-0 text-brand-action" />}{a}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="rounded-xl border border-line bg-white p-6">
        <h3 className="font-display text-lg font-bold text-ink">Anything custom?</h3>
        <p className="text-sm text-muted">Add amenities unique to your building — e.g. “rooftop terrace”.</p>
        <div className="mt-3 flex gap-2">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustom())}
            placeholder="Type and press Add…"
            className="flex-1 rounded-lg border border-line bg-white px-4 py-3 text-ink placeholder:text-muted focus:border-brand-action focus:outline-none"
          />
          <button type="button" onClick={addCustom}
            className="h-[46px] rounded-lg bg-brand-action px-6 font-semibold text-on-dark hover:opacity-90">
            Add
          </button>
        </div>
        {draft.amenities.filter((a) => !AMENITY_CATEGORIES.some((c) => c.items.includes(a))).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {draft.amenities
              .filter((a) => !AMENITY_CATEGORIES.some((c) => c.items.includes(a)))
              .map((a) => (
                <span key={a} className="flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-ink">
                  {a}
                  <button type="button" aria-label={`Remove ${a}`} onClick={() => toggle(a)} className="font-bold"><X size={16} strokeWidth={2} /></button>
                </span>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
