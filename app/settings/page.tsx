'use client';

import Link from 'next/link';
import { Bell, KeyRound, Mail, User } from 'lucide-react';
import { useAuth } from '@/lib/auth';

// Email notification preferences only. There is no SMS/WhatsApp in the
// product, no in-app notifications inbox (the navbar bell links to
// /alerts), and account deletion is not self-serve — it is requested by
// email (see Privacy Policy). There is no stored email-preference
// mechanism, so this page is a simple preferences display: the emails
// you get are the ones tied to your own visits and vacancy alerts.

const CONTACT_EMAIL = 'contact.bachelorsnest@gmail.com';

export default function SettingsPage() {
  const { user, loading } = useAuth();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
        <Bell className="h-6 w-6 text-brand-action" strokeWidth={2} />
        Settings
      </h1>
      <p className="mt-1 text-sm text-muted">
        What we email you about, and how you want to hear from us.
      </p>

      <section>
        <h2 className="mt-8 font-display text-xl font-semibold text-ink">Email notifications</h2>
        <div className="mt-3 divide-y divide-zinc-100 rounded-xl border border-line bg-white dark:divide-zinc-800">
          <div className="flex items-start gap-3 p-5">
            <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-action" strokeWidth={2} />
            <div>
              <p className="font-display font-semibold text-ink">Visit updates</p>
              <p className="text-sm text-muted">
                Emails when an owner accepts, declines or completes your visit request.
              </p>
            </div>
            <span className="ml-auto shrink-0 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-900 dark:text-green-200">
              On
            </span>
          </div>
          <div className="flex items-start gap-3 p-5">
            <Bell className="mt-0.5 h-5 w-5 shrink-0 text-brand-action" strokeWidth={2} />
            <div>
              <p className="font-display font-semibold text-ink">Vacancy alert matches</p>
              <p className="text-sm text-muted">
                We email you the moment a matching stay opens up.
              </p>
            </div>
            <span className="ml-auto shrink-0 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-900 dark:text-green-200">
              On
            </span>
          </div>
        </div>
        <p className="mt-2 text-sm text-muted">
          These emails are tied to your own visits and alerts — there are no marketing
          emails. Turn vacancy alerts off anytime from{' '}
          <Link href="/alerts" className="font-medium text-brand-link hover:underline">
            Alerts
          </Link>
          .
        </p>
      </section>

      <section>
        <h2 className="mt-8 font-display text-xl font-semibold text-ink">Your profile</h2>
        {loading ? (
          <p className="mt-3 text-sm text-muted">Loading…</p>
        ) : !user ? (
          <div className="mt-3 rounded-xl border border-line bg-white p-5">
            <p className="flex items-center gap-2 text-sm text-muted">
              <User className="h-4 w-4" strokeWidth={2} />
              You&apos;re not signed in.
            </p>
            <p className="mt-3">
              <Link
                href="/login?next=/settings"
                className="inline-block rounded-lg bg-brand-action px-5 py-2.5 text-sm font-semibold text-on-dark hover:opacity-90"
              >
                Log in
              </Link>
            </p>
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-line bg-white p-5">
            <p className="flex items-center gap-2 font-display font-semibold text-ink">
              <User className="h-5 w-5 text-brand-action" strokeWidth={2} />
              {user.name}
            </p>
            <p className="mt-1 text-sm text-muted">{user.email}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/forgot-password"
                className="flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand-action"
              >
                <KeyRound className="h-4 w-4" strokeWidth={2} />
                Change password
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted">
              To delete your account and personal data, write to{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand-link hover:underline">
                {CONTACT_EMAIL}
              </a>{' '}
              — see the{' '}
              <Link href="/privacy" className="font-medium text-brand-link hover:underline">
                Privacy Policy
              </Link>{' '}
              for what is removed.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
