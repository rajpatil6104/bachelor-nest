'use client';

import { useState } from 'react';
import { GoogleMode, Role, useAuth } from '@/lib/auth';

// The standard Google "G" mark (official brand colours).
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}

// One-tap Google sign-in. `role` decides the account created for a brand-new
// user (login page passes 'tenant'; the register page passes the role the
// user picked). Existing users just sign in, whatever their stored role is.
// In demo mode (no Supabase) the button explains itself instead of failing.
// `disabled` lets the register page lock Google sign-up behind the
// Terms/Privacy checkbox — nobody registers with Google before agreeing.
// `mode` is 'login' on the login page (never creates an account) and
// 'register' on the register page (creates the profile as today).
export default function GoogleButton({ role, label, disabled, mode }: { role: Role; label?: string; disabled?: boolean; mode?: GoogleMode }) {
  const { signInWithGoogle, demoMode } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handle() {
    if (demoMode) {
      setError('Google sign-in needs Supabase connected. Use a demo login for now.');
      return;
    }
    setBusy(true);
    setError('');
    const res = await signInWithGoogle(role, mode ?? 'register');
    if (!res.ok) {
      setError(res.message ?? 'Google sign-in failed. Please try again.');
      setBusy(false);
    }
    // On success the browser leaves for Google; /auth/callback finishes it.
  }

  return (
    <div>
      <button
        type="button"
        onClick={handle}
        disabled={busy || disabled}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-zinc-300 bg-white px-4 py-3 font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        <GoogleMark />
        {busy ? 'Opening Google…' : (label ?? 'Continue with Google')}
      </button>
      {error && (
        <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
