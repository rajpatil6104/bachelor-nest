'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound, Mail, TriangleAlert } from 'lucide-react';
import { useAuth } from '@/lib/auth';

// Forgot password, Raj's workflow:
//   enter email → 6-digit OTP by email → verify → new password + confirm →
//   submit → back to the login page.
// The three server steps live in /api/password-reset/* and reuse the same
// hashed, single-use, rate-limited OTP store as owner registration.

type Step = 'email' | 'code' | 'password';

const inputCls =
  'w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink outline-none placeholder:text-grey-500 focus:border-brand-action';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { demoMode } = useAuth();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function post(path: string, payload: object) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json().catch(() => ({ ok: false, message: 'Something went wrong. Please try again.' }));
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNote('');
    const data = await post('/api/password-reset/request', { email: email.trim() });
    setBusy(false);
    if (!data.ok) {
      setError(data.message ?? 'Could not send the code. Please try again.');
      return;
    }
    setCode('');
    setStep('code');
  }

  async function handleResend() {
    setBusy(true);
    setError('');
    setNote('');
    const data = await post('/api/password-reset/request', { email: email.trim() });
    setBusy(false);
    if (!data.ok) {
      setError(data.message ?? 'Could not resend the code. Please try again.');
      return;
    }
    setNote('A new code is on its way — the previous one no longer works.');
  }

  async function handleCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNote('');
    const data = await post('/api/password-reset/verify', { email: email.trim(), code });
    setBusy(false);
    if (!data.ok) {
      setError(data.message ?? 'Invalid or expired code. Please try again.');
      return;
    }
    setResetToken(data.resetToken ?? '');
    setStep('password');
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    const data = await post('/api/password-reset/complete', { token: resetToken, password });
    setBusy(false);
    if (!data.ok) {
      setError(data.message ?? 'Could not update the password. Please try again.');
      return;
    }
    router.push('/login?reset=1');
  }

  if (demoMode) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
          <KeyRound className="h-6 w-6 text-brand-action" strokeWidth={2} />
          Forgot your password?
        </h1>
        <div className="mt-6 rounded-xl border border-dashed border-line bg-white p-4 text-sm text-muted">
          You&apos;re in <strong className="text-ink">demo mode</strong> — there&apos;s no real account to reset.
          Demo logins don&apos;t use a password at all; just use the demo buttons on
          the login page.
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          <Link href="/login" className="font-medium text-brand-link hover:underline">
            ← Back to login
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
        <KeyRound className="h-6 w-6 text-brand-action" strokeWidth={2} />
        Forgot your password?
      </h1>
      <p className="mt-1 text-sm text-muted">
        {step === 'email' && "Enter your account email and we'll send you a 6-digit reset code."}
        {step === 'code' && 'Verify the code from your email to continue.'}
        {step === 'password' && 'Almost done — choose a new password.'}
      </p>

      {error && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-text dark:bg-red-950">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{error}</span>
        </p>
      )}
      {note && (
        <p className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
          {note}
        </p>
      )}

      {step === 'email' && (
        <form onSubmit={handleEmail} className="mt-6 space-y-4">
          <input
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address" className={inputCls} autoComplete="email"
          />
          <button
            type="submit" disabled={busy}
            className="w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? 'Sending code…' : 'Send reset code'}
          </button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={handleCode} className="mt-6 space-y-4">
          {/* "Check your inbox" card — the reset-code state from the Login frame. */}
          <div className="rounded-xl border border-line bg-white p-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-action">
              <Mail className="h-6 w-6" strokeWidth={2} />
            </div>
            <h2 className="mt-3 font-display font-bold text-ink">Check your inbox</h2>
            <p className="mt-1 text-sm text-muted">
              We sent a 6-digit code to <b className="text-ink">{email.trim()}</b>. It expires in 10 minutes.
            </p>
          </div>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="------"
            inputMode="numeric"
            autoComplete="one-time-code"
            className="w-full rounded-lg border border-line bg-white px-3 py-3 text-center text-2xl font-bold tracking-[0.5em] text-ink outline-none placeholder:text-grey-500 focus:border-brand-action"
          />
          <button
            type="submit" disabled={busy || code.length !== 6}
            className="w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? 'Verifying…' : 'Verify code'}
          </button>
          <div className="flex items-center justify-between text-sm">
            <button
              type="button" disabled={busy} onClick={() => { setStep('email'); setError(''); setNote(''); }}
              className="font-medium text-muted hover:underline disabled:opacity-50"
            >
              ← Change email
            </button>
            <button
              type="button" disabled={busy} onClick={handleResend}
              className="font-medium text-brand-link hover:underline disabled:opacity-50"
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={handlePassword} className="mt-6 space-y-4">
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 6 characters)" className={`${inputCls} pr-11`} autoComplete="new-password"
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
          <div className="relative">
            <input
              type={showConfirm ? 'text' : 'password'} required value={confirm} onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm new password" className={`${inputCls} pr-11`} autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
            >
              {showConfirm ? <EyeOff className="h-5 w-5" strokeWidth={2} /> : <Eye className="h-5 w-5" strokeWidth={2} />}
            </button>
          </div>
          <p className="text-xs text-muted">Use 6+ characters.</p>
          <button
            type="submit" disabled={busy}
            className="w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        Remembered it?{' '}
        <Link href="/login" className="font-medium text-brand-link hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}
