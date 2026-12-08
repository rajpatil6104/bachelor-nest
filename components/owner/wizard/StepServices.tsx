import { RULE_CHIPS, SERVICE_OPTIONS } from '@/lib/types';
import { WizardDraft } from './types';

export default function StepServices({
  draft,
  update,
}: {
  draft: WizardDraft;
  update: (patch: Partial<WizardDraft>) => void;
}) {
  const toggleService = (id: string) =>
    update({
      services: draft.services.includes(id)
        ? draft.services.filter((x) => x !== id)
        : [...draft.services, id],
    });

  const toggleRule = (r: string) =>
    update({
      rules: draft.rules.includes(r)
        ? draft.rules.filter((x) => x !== r)
        : [...draft.rules, r],
    });

  function addCustomRule() {
    const v = draft.customRule.trim();
    if (v && !draft.rules.includes(v)) update({ rules: [...draft.rules, v], customRule: '' });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-action">Step 5 of 6 · Amenities &amp; rules</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-ink">Services &amp; house rules.</h2>
        <p className="mt-1 text-sm text-muted">What&apos;s included, what&apos;s extra, and what tenants should expect.</p>
      </div>

      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Services</p>
        <div className="space-y-3">
          {SERVICE_OPTIONS.map((s) => {
            const on = draft.services.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleService(s.id)}
                className="flex w-full items-center justify-between rounded-xl border border-line bg-white p-4 text-left"
              >
                <div>
                  <p className="font-bold text-ink">{s.id}</p>
                  <p className="text-sm text-muted">{s.desc}</p>
                </div>
                <span
                  className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? 'bg-brand-action' : 'bg-neutral-300'}`}
                  role="switch"
                  aria-checked={on}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? 'left-6' : 'left-1'}`}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">House rules</p>
        <div className="space-y-4">
          {RULE_CHIPS.map((cat) => (
            <div key={cat.title} className="rounded-xl border border-line bg-white p-5">
              <h3 className="font-display text-lg font-bold text-ink">{cat.title}</h3>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {cat.items.map((r) => {
                  const on = draft.rules.includes(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleRule(r)}
                      className={`rounded-lg border-2 px-3 py-2.5 text-sm font-medium transition ${
                        on
                          ? 'border-brand-action bg-brand-50 text-brand-ink'
                          : 'border-line text-ink'
                      }`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="rounded-xl border border-line bg-white p-5">
            <h3 className="font-display text-lg font-bold text-ink">Custom rule</h3>
            <p className="text-sm text-muted">Not listed above?</p>
            <div className="mt-3 flex gap-2">
              <input
                value={draft.customRule}
                onChange={(e) => update({ customRule: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomRule())}
                placeholder="e.g. No pets…"
                className="flex-1 rounded-lg border border-line bg-white px-4 py-3 text-ink placeholder:text-muted focus:border-brand-action focus:outline-none"
              />
              <button type="button" onClick={addCustomRule}
                className="h-[46px] rounded-lg bg-brand-action px-6 font-semibold text-on-dark hover:opacity-90">
                Add
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
