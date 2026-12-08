'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { getOwnerProfile, getOwnerSuspended } from '@/lib/db';

// Landing page for the Google OAuth round-trip (signInWithOAuth redirects
// here with ?code=...). Exchanges the code for a session, waits for the
// auth provider to load the profile, then routes by role:
//   tenant/admin → home / admin dashboard
//   owner, verified → owner dashboard
//   owner, not yet verified → /register?google=1 (ID upload or pending screen)
//   owner, suspended → signed out, back to login with a message
function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, signOut } = useAuth();
  const [phase, setPhase] = useState<'exchanging' | 'ready' | 'error'>('exchanging');
  const [error, setError] = useState('');
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    (async () => {
      const oauthError = searchParams.get('error');
      if (oauthError) {
        setError(
          searchParams.get('error_description') ??
            'Google sign-in was cancelled. Please try again.'
        );
        setPhase('error');
        return;
      }
      const sb = getSupabase();
      if (!sb) {
        setError('Supabase is not connected, so Google sign-in cannot finish.');
        setPhase('error');
        return;
      }
      const code = searchParams.get('code');
      if (code) {
        const { error: exError } = await sb.auth.exchangeCodeForSession(code);
        if (exError) {
          setError('Could not complete Google sign-in. Please try again.');
          setPhase('error');
          return;
        }
      }
      // No code (e.g. hash flow): the session may already exist — the
      // redirect effect below decides from the loaded user.
      setPhase('ready');
    })();
  }, [searchParams]);

  useEffect(() => {
    if (phase !== 'ready' || loading) return;
    if (!user) {
      setError('Google sign-in did not complete. Please go back and try again.');
      setPhase('error');
      return;
    }
    (async () => {
      // No profile row yet (Google login for an email with no account):
      // complete registration first — before any role routing, or the
      // user would silently land on the tenant home.
      if (user.needsRegistration) {
        router.replace('/register?google=1');
        return;
      }
      if (user.role === 'admin') {
        router.replace('/admin');
        return;
      }
      if (user.role === 'owner') {
        if (await getOwnerSuspended(user.id)) {
          await signOut();
          router.replace('/login?suspended=1');
          return;
        }
        const profile = await getOwnerProfile(user.id);
        if (profile?.kyc_status === 'verified') {
          router.replace('/owner');
          return;
        }
        // Not verified yet: Google already proved the email, so the only
        // step left is the government-ID upload (or the pending screen
        // if it was already uploaded).
        router.replace('/register?google=1');
        return;
      }
      router.replace('/');
    })();
  }, [phase, loading, user, router, signOut]);

  if (phase === 'error') {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-text dark:bg-red-950">
          <TriangleAlert className="h-8 w-8" strokeWidth={2} />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">Google sign-in didn&apos;t work</h1>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg bg-brand-action px-6 py-3 font-semibold text-on-dark hover:bg-brand-700"
        >
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 text-center">
      <LoaderCircle className="mx-auto h-9 w-9 animate-spin text-brand-action" strokeWidth={2} />
      <h1 className="mt-4 font-display text-2xl font-bold text-ink">Signing you in with Google…</h1>
      <p className="mt-2 text-sm text-muted">Please wait a moment.</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted">Loading…</p>}>
      <CallbackHandler />
    </Suspense>
  );
}
