'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CheckCircle2, Eye, EyeOff, Home, KeyRound, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Role, useAuth } from '@/lib/auth';
import GoogleButton from '@/components/GoogleButton';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, demoSignIn, demoMode, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    'w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink outline-none placeholder:text-grey-500 focus:border-brand-action';

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-center font-display text-2xl font-bold text-ink">Welcome back</h1>
      <p className="mt-1 text-center text-sm text-muted">Log in to your BachelorsNest account.</p>

      {suspended && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-text dark:bg-red-950">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span>
            Your account has been suspended for violating platform policy. Please contact support if you think this is a mistake.
          </span>
        </p>
      )}

      {resetDone && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span>Password updated — log in with your new password.</span>
        </p>
      )}

      <div className="mt-6">
        <GoogleButton role="tenant" mode="login" />
        <p className="mt-2 text-center text-xs text-muted">
          New here? Sign up on the Register page first — Google login here is
          for existing accounts. If your Google email has no account yet,
          we&apos;ll send you to Register.
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        or log in with email
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-ink">
            Email
          </label>
          <input
            id="login-email"
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address" className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold text-ink">
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Password" className={`${inputCls} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-5 w-5" strokeWidth={2} /> : <Eye className="h-5 w-5" strokeWidth={2} />}
            </button>
          </div>
        </div>
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm font-medium text-brand-link hover:underline">
            Forgot password?
          </Link>
        </div>
        {error && (
          <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-text dark:bg-red-950">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{error}</span>
          </p>
        )}
        <button
          type="submit" disabled={busy}
          className="w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      {demoMode && (
        <div className="mt-6 rounded-xl border border-dashed border-line bg-white p-4">
          <p className="text-sm font-medium text-ink">No Supabase connected yet — try a demo login:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => handleDemo('tenant')}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-brand-50"
            >
              <Home className="h-4 w-4" strokeWidth={2} />
              Demo bachelor
            </button>
            <button
              onClick={() => handleDemo('owner')}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-brand-50"
            >
              <KeyRound className="h-4 w-4" strokeWidth={2} />
              Demo owner
            </button>
            <button
              onClick={() => handleDemo('admin')}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-brand-action px-4 py-2 text-sm font-semibold text-brand-action hover:bg-brand-50"
            >
              <ShieldCheck className="h-4 w-4" strokeWidth={2} />
              Demo admin
            </button>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        New here?{' '}
        <Link href="/register" className="font-medium text-brand-link hover:underline">
          Create an account →
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted">Loading…</p>}>
      <LoginForm />
    </Suspense>
  );
}
