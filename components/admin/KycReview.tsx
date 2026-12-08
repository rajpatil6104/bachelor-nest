'use client';

import { useEffect, useState } from 'react';
import { Check, ExternalLink, FileText, ShieldCheck, X } from 'lucide-react';
import { OwnerProfile, getPendingKyc, getSignedDocUrl, setKycStatus } from '@/lib/db';
import { sendVerifiedEmail } from '@/lib/notify';

function submittedLabel(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function isPdfDoc(path: string): boolean {
  return /\.pdf$/i.test(path.split('?')[0]);
}

export default function KycReview() {
  const [profiles, setProfiles] = useState<OwnerProfile[]>([]);
  const [docUrls, setDocUrls] = useState<Record<string, string>>({});
  const [acting, setActing] = useState<string | null>(null);
  const [emailNote, setEmailNote] = useState('');
  // ID viewer: the owner + document currently opened large.
  const [viewing, setViewing] = useState<{ profile: OwnerProfile; doc: string } | null>(null);

  useEffect(() => {
    getPendingKyc().then(async (ps) => {
      setProfiles(ps);
      const urls: Record<string, string> = {};
      for (const p of ps) {
        for (const doc of p.kyc_docs) {
          try {
            urls[doc] = await getSignedDocUrl(doc);
          } catch {
            /* skip unreadable docs */
          }
        }
      }
      setDocUrls(urls);
    });
  }, []);

  async function decide(id: string, status: 'verified' | 'rejected') {
    setActing(id);
    setEmailNote('');
    // Grab the target BEFORE updating state — sending the email inside the
    // setProfiles updater would fire twice in dev (StrictMode double-invokes
    // updaters) and is a side effect where it doesn't belong.
    const target = profiles.find((p) => p.id === id);
    try {
      await setKycStatus(id, status, target?.email ?? undefined);
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      setViewing((v) => (v && v.profile.id === id ? null : v));
      if (target && status === 'verified') {
        const r = await sendVerifiedEmail(target.email, target.full_name);
        setEmailNote(
          r.sent
            ? `Verification email sent to ${target.email}`
            : r.reason === 'not-configured'
              ? 'Owner verified, but the email was skipped: add GMAIL_USER and GMAIL_APP_PASSWORD to .env.local (exactly those names, no NEXT_PUBLIC_ prefix) and restart the dev server.'
              : r.reason === 'no-email'
                ? 'Owner verified, but they have no email on their profile — the email could not be sent.'
                : `Owner verified, but the email could not be sent (${r.reason}). Check the server logs.`
        );
      }
    } finally {
      setActing(null);
    }
  }

  // Keep the section (and the email note) visible even after the last
  // pending owner is handled — otherwise the note above would never be seen.
  if (profiles.length === 0 && !emailNote) return null;

  return (
    <div className="mt-10">
      <h2 className="flex items-center gap-2 text-xl font-bold text-ink">
        <ShieldCheck className="h-5 w-5 text-brand-action" strokeWidth={2} />
        Owner identity verification
      </h2>
      <p className="mt-1 text-sm text-muted">
        {profiles.length} owner{profiles.length === 1 ? '' : 's'} waiting for KYC review.
      </p>
      {emailNote && (
        <p className="mt-2 flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
          <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{emailNote}</span>
        </p>
      )}

      {/* ID viewer — the admin sees the uploaded document via its signed URL. */}
      {viewing && (
        <div className="mt-4 rounded-xl border border-line bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-lg font-bold text-ink">
                {viewing.profile.full_name ?? 'Unnamed owner'}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {submittedLabel(viewing.profile.created_at)
                  ? `Submitted ${submittedLabel(viewing.profile.created_at)} · `
                  : ''}
                Document: government ID
              </p>
            </div>
            <button
              onClick={() => setViewing(null)}
              aria-label="Close ID viewer"
              className="rounded-lg p-1.5 text-muted hover:bg-neutral-100 hover:text-ink"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
          <div className="mt-4 flex min-h-64 items-center justify-center overflow-hidden rounded-xl border border-line bg-neutral-100">
            {docUrls[viewing.doc] ? (
              isPdfDoc(viewing.doc) ? (
                <a
                  href={docUrls[viewing.doc]}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-2 p-8 text-center text-sm font-medium text-brand-link hover:underline"
                >
                  <FileText className="h-10 w-10 text-muted" strokeWidth={2} />
                  Open ID document (PDF)
                  <span className="flex items-center gap-1 text-xs text-muted">
                    Opens in a new tab <ExternalLink className="h-3 w-3" strokeWidth={2} />
                  </span>
                </a>
              ) : (
                <a href={docUrls[viewing.doc]} target="_blank" rel="noreferrer">
                  <img
                    src={docUrls[viewing.doc]}
                    alt="Verification document"
                    className="max-h-96 w-auto object-contain"
                  />
                </a>
              )
            ) : (
              <p className="p-8 text-sm text-muted">Loading document…</p>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => decide(viewing.profile.id, 'rejected')}
              disabled={acting === viewing.profile.id}
              className="rounded-lg border border-red-300 px-5 py-2 text-sm font-semibold text-red-text hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:hover:bg-red-950"
            >
              Reject ID
            </button>
            <button
              onClick={() => decide(viewing.profile.id, 'verified')}
              disabled={acting === viewing.profile.id}
              className="rounded-lg bg-green-solid px-5 py-2 text-sm font-semibold text-on-dark hover:opacity-90 disabled:opacity-50"
            >
              {acting === viewing.profile.id ? 'Saving…' : 'Approve ID'}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 space-y-4">
        {profiles.map((p) => (
          <div
            key={p.id}
            className="rounded-xl border border-line bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-ink">{p.full_name ?? 'Unnamed owner'}</p>
                <p className="text-sm text-muted">
                  {p.email ?? 'No email'} · {p.phone ?? 'No phone'} · {p.role}
                  {submittedLabel(p.created_at) ? ` · submitted ${submittedLabel(p.created_at)}` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => decide(p.id, 'rejected')}
                  disabled={acting === p.id}
                  className="rounded-lg border border-red-300 px-4 py-1.5 text-sm font-semibold text-red-text hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:hover:bg-red-950"
                >
                  Reject
                </button>
                <button
                  onClick={() => decide(p.id, 'verified')}
                  disabled={acting === p.id}
                  className="rounded-lg bg-green-solid px-4 py-1.5 text-sm font-semibold text-on-dark hover:opacity-90 disabled:opacity-50"
                >
                  {acting === p.id ? 'Saving…' : 'Verify'}
                </button>
              </div>
            </div>
            {p.kyc_docs.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {p.kyc_docs.map((doc) => (
                  <button
                    key={doc}
                    onClick={() => setViewing({ profile: p, doc })}
                    className="h-40 w-32 overflow-hidden rounded-xl border border-line text-left transition hover:border-brand-action focus-visible:outline-2"
                    aria-label="Open ID document in viewer"
                  >
                    {docUrls[doc] ? (
                      isPdfDoc(doc) ? (
                        <span className="flex h-full flex-col items-center justify-center gap-2 bg-neutral-100 p-2 text-center text-xs font-medium text-muted">
                          <FileText className="h-8 w-8" strokeWidth={2} />
                          PDF document
                        </span>
                      ) : (
                        <img src={docUrls[doc]} alt="Verification document" className="h-full w-full object-cover" />
                      )
                    ) : (
                      <span className="flex h-full items-center justify-center p-2 text-center text-xs text-muted">
                        Loading document…
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
