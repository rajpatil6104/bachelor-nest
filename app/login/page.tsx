'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Role, useAuth } from '@/lib/auth';
import GoogleButton from '@/components/GoogleButton';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, demoSignIn, demoMode, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const next = searchParams.get('next') ?? '/';
  const resetDone = searchParams.get('reset') === '1';
  const suspended = searchParams.get('suspended') === '1';

  // Owners and admins land on their dashboards, not the browse home.
  // A Google user with no account yet (needsRegistration) is sent to
  // Register instead — the login page must never let them browse as a
  // tenant before they have picked a role.
  useEffect(() => {
    if (user && next === '/') {
      if (user.needsRegistration) {
        router.replace('/register?google=1');
        return;
      }
      router.replace(user.role === 'owner' ? '/owner' : user.role === 'admin' ? '/admin' : '/');
    }
  }, [user, next, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await signIn(email.trim(), password);
    setBusy(false);
    if (!res.ok) {
      setError(res.message ?? 'Login failed');
      return;
    }
    if (next !== '/') router.push(next);
    // when next === '/', the effect above routes by role once the session loads
  }

  function handleDemo(role: Role) {
    demoSignIn(role);
    router.push(role === 'owner' ? '/owner' : role === 'admin' ? '/admin' : '/');
  }

  const inputCls =
    'w-full rounded-xl border border-zinc-200 px-3 py-2.5 outline-none focus:border-brand-500 dark:border-zinc-700 dark:bg-zinc-800';

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Link href="/" className="mb-6 flex items-center justify-center gap-2">
        <img src="/logo.png" alt="BachelorsNest logo" className="h-10 w-auto" />
        <span className="text-xl font-bold tracking-tight text-navy-900 dark:text-white">
          Bachelors<span className="text-brand-600 dark:text-brand-400">Nest</span>
        </span>
      </Link>
      <h1 className="text-center text-2xl font-bold">Welcome back 👋</h1>
      <p className="mt-1 text-center text-sm text-zinc-500 dark:text-zinc-400">Log in to your BachelorsNest account.</p>

      {suspended && (
        <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Your account has been suspended for violating platform policy. Please contact support if you think this is a mistake.
        </p>
      )}

      {resetDone && (
        <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          ✅ Password updated — log in with your new password.
        </p>
      )}

      <div className="mt-6">
        <GoogleButton role="tenant" mode="login" />
        <p className="mt-2 text-center text-xs text-zinc-400">
          New here? Sign up on the Register page first — Google login here is
          for existing accounts. If your Google email has no account yet,
          we&apos;ll send you to Register.
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3 text-xs text-zinc-400">
        <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
        or log in with email
        <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold">
            Email
          </label>
          <input
            id="login-email"
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address" className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold">
            Password
          </label>
          <input
            id="login-password"
            type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Password" className={inputCls}
          />
        </div>
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm font-medium text-brand-600 hover:underline">
            Forgot password?
          </Link>
        </div>
        {error && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}
        <button
          type="submit" disabled={busy}
          className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      {demoMode && (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
          <p className="text-sm font-medium">No Supabase connected yet — try a demo login:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => handleDemo('tenant')}
              className="flex-1 rounded-xl border border-brand-600 px-4 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-50"
            >
              🏠 Demo bachelor
            </button>
            <button
              onClick={() => handleDemo('owner')}
              className="flex-1 rounded-xl border border-brand-600 px-4 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-50"
            >
              🔑 Demo owner
            </button>
            <button
              onClick={() => handleDemo('admin')}
              className="flex-1 rounded-xl border border-brand-600 px-4 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-50"
            >
              🛡️ Demo admin
            </button>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
        New here?{' '}
        <Link href="/register" className="font-medium text-brand-600 hover:underline">
          Create an account →
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="p-8 text-zinc-500">Loading…</p>}>
      <LoginForm />
    </Suspense>
  );
}
