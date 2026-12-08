import { Check, Plus, X } from 'lucide-react';
import { WizardDraft } from './types';

export function validateMedia(d: WizardDraft): string | null {
  if (d.photos.length === 0) return 'Add at least 1 photo of your property.';
  return null;
}

export default function StepMedia({
  draft,
  update,
}: {
  draft: WizardDraft;
  update: (patch: Partial<WizardDraft>) => void;
}) {
  const MAX = 8;

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).filter(
      (f) => f.type.startsWith('image/') && f.size <= 5 * 1024 * 1024
    );
    const mapped = files.map((file) => ({ file, preview: URL.createObjectURL(file) }));
    update({ photos: [...draft.photos, ...mapped].slice(0, MAX) });
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-action">Step 3 of 6 · Photos</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-ink">Show off your property.</h2>
        <p className="mt-1 text-sm text-muted">Add at least 1 photo — listings with 5+ photos get far more inquiries.</p>
      </div>

      <div className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
        draft.photos.length >= 5
          ? 'border-green-300 bg-green-50 text-green-800'
          : 'border-line bg-white text-ink'
      }`}>
        {draft.photos.length}/5 photos {draft.photos.length < 5 ? `— add ${5 - draft.photos.length} more` : '— looking great!'}
        <span className="float-right font-normal text-muted">min 1 required</span>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-action bg-brand-50 text-brand-action">
          <Plus size={24} strokeWidth={2} />
          <span className="text-sm font-semibold">Add</span>
          <input type="file" accept="image/*" multiple onChange={handleSelect} className="hidden" />
        </label>
        {draft.photos.map((p, i) => (
          <div key={i} className="relative aspect-square overflow-hidden rounded-xl">
            <img src={p.preview} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-on-dark">
                Cover
              </span>
            )}
            <button
              type="button"
              aria-label={`Remove photo ${i + 1}`}
              onClick={() => {
                URL.revokeObjectURL(p.preview);
                update({ photos: draft.photos.filter((_, j) => j !== i) });
              }}
              className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-on-dark"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">JPG/PNG up to 5 MB each. The first photo becomes your cover.</p>

      <div className="rounded-xl border border-line bg-white p-6">
        <h3 className="font-display text-lg font-bold text-ink">Photo tips</h3>
        <ul className="mt-2 space-y-2 text-sm text-muted">
          <li className="flex gap-2"><Check size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-brand-action" /><span><b className="text-ink">Cover shot:</b> a wide, well-lit exterior or common area as your first photo.</span></li>
          <li className="flex gap-2"><Check size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-brand-action" /><span><b className="text-ink">Show interiors:</b> rooms, kitchen, bathrooms — more detail, more trust.</span></li>
          <li className="flex gap-2"><Check size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-brand-action" /><span><b className="text-ink">Natural light:</b> photos near windows or in daylight look far better.</span></li>
        </ul>
      </div>
    </div>
  );
}
