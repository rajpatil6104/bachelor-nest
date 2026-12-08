'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Role, useAuth, PENDING_KEY } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import GoogleButton from '@/components/GoogleButton';
import {
  ensureOwnerProfile,
  getOwnerProfile,
  submitKyc,
  uploadOwnerDocs,
} from '@/lib/db';

type Step = 'details' | 'otp' | 'docs' | 'pending';

const inputCls =
  'w-full rounded-xl border border-zinc-200 px-3 py-2.5 outline-none focus:border-brand-500 dark:border-zinc-700 dark:bg-zinc-800';

// Progress pills for the owner verification steps, as in Figma frames
// 07–09: done steps are teal-filled, the current step is teal-outlined,
// upcoming steps are grey-outlined.
function StepPills({ step }: { step: 'otp' | 'docs' | 'pending' }) {
  const pills =
    step === 'pending'
      ? [
          { label: 'Details ✓', state: 'done' },
          { label: 'Email verified ✓', state: 'done' },
          { label: 'ID uploaded ✓', state: 'done' },
          { label: 'Approval pending', state: 'active' },
        ]
      : step === 'otp'
        ? [
            { label: '1 · Details ✓', state: 'done' },
            { label: '2 · Email OTP', state: 'active' },
            { label: '3 · Upload ID', state: 'todo' },
          ]
        : [
            { label: '1 · Details ✓', state: 'done' },
            { label: '2 · Email OTP ✓', state: 'done' },
            { label: '3 · Upload ID', state: 'active' },
          ];
  return (
    <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
      {pills.map((p) => (
        <span
          key={p.label}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            p.state === 'done'
              ? 'bg-brand-600 text-white'
              : p.state === 'active'
                ? 'border border-brand-600 text-brand-700 dark:text-brand-300'
                : 'border border-zinc-300 text-zinc-500 dark:border-zinc-700 dark:text-zinc-400'
          }`}
        >
          {p.label}
        </span>
      ))}
    </div>
  );
}

// Tenant / owner role picker, as in Figma frame 05 — shared by the email
// signup form and the Google "complete your registration" form.
function RolePicker({ role, setRole }: { role: Role; setRole: (r: Role) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {(
        [
          { v: 'tenant', label: "I'm a Tenant", sub: 'Find a stay' },
          { v: 'owner', label: "I'm a Owner", sub: 'List my property' },
        ] as const
      ).map((o) => (
        <button
          type="button"
          key={o.v}
          onClick={() => setRole(o.v)}
          className={`rounded-xl border-2 px-4 py-3 text-left transition ${
            role === o.v
              ? 'border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
              : 'border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300'
          }`}
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                role === o.v ? 'border-brand-600' : 'border-zinc-300 dark:border-zinc-600'
              }`}
            >
              {role === o.v && <span className="h-2 w-2 rounded-full bg-brand-600" />}
            </span>
            {o.label}
          </span>
          <span className="mt-1 block pl-6 text-xs text-zinc-500 dark:text-zinc-400">{o.sub}</span>
        </button>
      ))}
    </div>
  );
}

import type { AuthUser } from '@/lib/auth';

// "Complete your registration" — shown instead of the email signup form
// when the session's Google email has no profile row yet (login-mode
// Google sign-in). Name is prefilled from the Google account via the
// useState initializers (no effect needed — this only mounts once the
// user is loaded). Tenants finish here; owners go on to the ID upload.
function CompleteRegistrationForm({ user, onComplete }: { user: AuthUser; onComplete: (role: Role) => void }) {
  const { completeRegistration } = useAuth();
  const parts = (user.name ?? '').split(' ').filter(Boolean);
  const [firstName, setFirstName] = useState(parts[0] ?? '');
  const [lastName, setLastName] = useState(parts.slice(1).join(' '));
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('tenant');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!name) {
      setError('Please enter your name.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone && !/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!agreed) {
      setError('Please tick the box to accept the Terms of Use and Privacy Policy.');
      return;
    }
    setError('');
    setBusy(true);
    const res = await completeRegistration(name, role, cleanPhone || undefined);
    setBusy(false);
    if (!res.ok) {
      setError(res.message ?? 'Could not complete registration. Please try again.');
      return;
    }
    onComplete(role);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <p className="text-sm text-zinc-500">
        You&apos;re signed in with Google as <b>{user.email}</b>. Finish setting
        up your account — pick how you&apos;ll use BachelorsNest.
      </p>
      <RolePicker role={role} setRole={setRole} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="reg-first" className="mb-1.5 block text-sm font-semibold">
            First name
          </label>
          <input id="reg-first" required value={firstName} onChange={(e) => setFirstName(e.target.value)}
            placeholder="First name" className={inputCls} />
        </div>
        <div>
          <label htmlFor="reg-last" className="mb-1.5 block text-sm font-semibold">
            Last name
          </label>
          <input id="reg-last" required value={lastName} onChange={(e) => setLastName(e.target.value)}
            placeholder="Last name" className={inputCls} />
        </div>
      </div>
      <div>
        <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-semibold">
          Mobile number (optional)
        </label>
        <input id="reg-phone" value={phone} onChange={(e) => setPhone(e.target.value)}
          placeholder="Mobile number (optional)" inputMode="numeric" className={inputCls} />
      </div>
      {role === 'owner' && (
        <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm dark:bg-brand-950">
          <p className="font-semibold text-brand-800 dark:text-brand-200">
            Owner verification — 3 steps
          </p>
          <ol className="mt-1 space-y-0.5 text-brand-700 dark:text-brand-300">
            <li>1 · Email already verified with Google</li>
            <li>2 · Upload a government ID</li>
            <li>3 · Admin approval — then you can list</li>
          </ol>
        </div>
      )}
      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-zinc-600 dark:text-zinc-300">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
        />
        <span>
          I agree to the{' '}
          <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-brand-700 underline dark:text-brand-400">
            Terms of Use
          </a>{' '}
          and{' '}
          <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-brand-700 underline dark:text-brand-400">
            Privacy Policy
          </a>
          .
        </span>
      </label>
      <button type="submit" disabled={busy || !agreed}
        className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? 'Please wait…' : role === 'owner' ? 'Continue to ID upload' : 'Complete registration'}
      </button>
      {!agreed && (
        <p className="text-center text-xs text-zinc-400">
          Tick the box above to accept the Terms of Use and Privacy Policy to complete your registration.
        </p>
      )}
      {role === 'owner' && (
        <p className="text-center text-xs text-zinc-400">
          With Google, your email is already verified — you&apos;ll only
          need to upload your government ID.
        </p>
      )}
    </form>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<p className="p-8 text-zinc-500">Loading…</p>}>
      <RegisterForm />
    </Suspense>
  );
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signUp, user } = useAuth();
  const [step, setStep] = useState<Step>('details');

  // True when the session's Google email has no profile row yet (login-mode
  // Google sign-in): this page shows the "complete your registration"
  // form instead of the email signup form.
  const needsReg = user?.needsRegistration === true;

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState<Role>('tenant');

  const [otp, setOtp] = useState('');
  const [idFile, setIdFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
  const cleanPhone = phone.replace(/\D/g, '').slice(-10);

  // Google owner signup resumes here: Google already proved the email, so
  // the only step left is the government-ID upload — or the pending screen
  // if the ID was already uploaded. (The ?google=1 flag comes from
  // /auth/callback; the email OTP flow never sets it.)
  useEffect(() => {
    if (searchParams.get('google') !== '1' || !user || user.role !== 'owner') return;
    setEmail(user.email);
    (async () => {
      const p = await getOwnerProfile(user.id);
      if (p?.kyc_status === 'verified') {
        router.replace('/owner');
        return;
      }
      if (p && (p.kyc_docs ?? []).length > 0) {
        setStep('pending');
        return;
      }
      setNotice(
        "You're signed in with Google — your email is already verified. Upload your government ID to finish verification."
      );
      setStep('docs');
    })();
  }, [searchParams, user, router]);

  function validateDetails(): string | null {
    if (!agreed) return 'Please tick the box to accept the Terms of Use and Privacy Policy.';
    if (!firstName.trim() || !lastName.trim()) return 'Please enter your first and last name.';
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) return 'Please enter a valid 10-digit mobile number.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Please enter a valid email address.';
    if (password.length < 6) return 'Password must be at least 6 characters.';
    if (password !== confirm) return 'Passwords do not match.';
    return null;
  }

  async function handleDetails(e: React.FormEvent) {
    e.preventDefault();
    const err = validateDetails();
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setNotice('');

    // Tenants keep the simple email+password signup
    if (role === 'tenant') {
      setBusy(true);
      const res = await signUp(fullName, email.trim(), password, 'tenant', cleanPhone);
      setBusy(false);
      if (!res.ok) {
        setError(res.message ?? 'Signup failed');
        return;
      }
      if (res.message) {
        setNotice(res.message);
        return;
      }
      router.push('/');
      return;
    }

    // Owners: verify email with our own OTP, sent from the app's Gmail —
    // Supabase itself sends nothing in this flow.
    const sb = getSupabase();
    if (!sb) {
      setError('Connect Supabase to enable owner registration, or use a demo login.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: fullName }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.message ?? 'Could not send the code. Please try again.');
        setBusy(false);
        return;
      }
    } catch {
      setError('Could not send the code. Check your connection and try again.');
      setBusy(false);
      return;
    }
    setBusy(false);
    setStep('otp');
    setNotice(`We sent a 6-digit code to ${email.trim()}. Enter it below.`);
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    const code = otp.replace(/\D/g, '');
    if (code.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const vres = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code }),
      });
      const vjson = await vres.json();
      if (!vres.ok || !vjson.ok) {
        setError(vjson.message ?? 'Invalid or expired code. Please try again.');
        setBusy(false);
        return;
      }

      // Code verified — create the account. Supabase sends no email here;
      // "Confirm email" must be OFF in the dashboard (Auth → Providers → Email)
      // so signUp returns a session immediately.
      //
      // IMPORTANT: signUp fires SIGNED_IN, and the auth listener auto-creates
      // the profile via ensureProfile — which defaults to role='tenant' unless
      // PENDING_KEY tells it otherwise. Set it first so owners land as owners.
      try {
        localStorage.setItem(
          PENDING_KEY,
          JSON.stringify({ name: fullName, role: 'owner', phone: cleanPhone })
        );
      } catch {}
      const { data, error } = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName, phone: cleanPhone, role: 'owner' } },
      });
      if (error) {
        setError(error.message);
        setBusy(false);
        return;
      }
      if (!data.session) {
        // Address already registered — work out which case it is
        await handleExistingEmail(sb);
        setBusy(false);
        return;
      }
      const authId = data.session.user.id;
      const existing = await getOwnerProfile(authId);
      if (existing && existing.role !== 'owner') {
        await sb.auth.signOut();
        setBusy(false);
        setStep('details');
        setError('This email is already registered with a different account type.');
        return;
      }
      await ensureOwnerProfile({
        id: authId,
        role: 'owner',
        full_name: fullName,
        phone: cleanPhone,
        email: email.trim(),
      });
      setBusy(false);
      setNotice('');
      setStep('docs');
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  }

  // signUp returned no session => the email is taken. Probe with the given
  // password to give a useful message instead of a dead end.
  async function handleExistingEmail(sb: NonNullable<ReturnType<typeof getSupabase>>) {
    const { data, error } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      if (/email not confirmed/i.test(error.message)) {
        setError(
          'This email needs confirmation — please turn OFF "Confirm email" in Supabase ' +
            '(Authentication → Providers → Email) and try again.'
        );
      } else {
        setError('This email is already registered. Please log in instead.');
      }
      return;
    }
    const p = await getOwnerProfile(data.user.id);
    const isFresh =
      !p || (p.role === 'owner' && p.kyc_status === 'none' && (p.kyc_docs ?? []).length === 0);
    if (isFresh) {
      // Signed in fine but never finished registering (e.g. abandoned halfway,
      // or a profile row was cleaned up) — continue as owner instead of
      // dead-ending. The probe sign-in above already established a session,
      // which the ID-upload step needs.
      await ensureOwnerProfile({
        id: data.user.id,
        role: 'owner',
        full_name: fullName,
        phone: cleanPhone,
        email: email.trim(),
      });
      setNotice('');
      setStep('docs');
      return;
    }
    await sb.auth.signOut();
    if (p?.role === 'owner' && p?.kyc_status === 'verified') {
      setError('This email already has a verified owner account. Please log in.');
    } else if (p?.role === 'owner') {
      setError(
        "You've already registered with this email — your verification is still pending. " +
          "We'll email you once approved."
      );
    } else {
      setError('This email is already registered with a different account type.');
    }
  }

  async function resendOtp() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: fullName }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) setError(json.message ?? 'Could not resend the code.');
      else setNotice('Code resent — check your inbox (and spam folder).');
    } catch {
      setError('Could not resend the code. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDocs(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    if (!idFile) {
      setError('Please upload your government ID to continue.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { data } = await sb.auth.getUser();
      const authId = data.user?.id;
      if (!authId) throw new Error('Session expired. Please start over.');
      const paths = await uploadOwnerDocs(authId, [idFile]);
      await submitKyc(authId, paths);
      await sb.auth.signOut();
      setStep('pending');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Link href="/" className="mb-6 flex items-center justify-center gap-2">
        <img src="/logo.png" alt="BachelorsNest logo" className="h-10 w-auto" />
        <span className="text-xl font-bold tracking-tight text-navy-900 dark:text-white">
          Bachelors<span className="text-brand-600 dark:text-brand-400">Nest</span>
        </span>
      </Link>
      {step === 'pending' ? (
        <div className="text-center">
          <StepPills step="pending" />
          <div className="mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-4xl dark:bg-amber-900">
            ⏳
          </div>
          <h1 className="mt-4 text-2xl font-bold">You're on the list!</h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            We've received your details and ID proof. Our team will verify them —
            once approved, we'll email you at <b>{email.trim() || user?.email || ''}</b> and you can log in
            and add your stays.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-brand-600 px-6 py-3 font-semibold text-white hover:bg-brand-700"
          >
            Back to home
          </Link>
          <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5 text-left dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-bold">What happens next</h2>
            <ol className="mt-2 space-y-1 text-sm text-zinc-600 dark:text-zinc-300">
              <li>1 · Our team reviews your ID — within 24–48 hours</li>
              <li>2 · We email you once you&apos;re approved</li>
              <li>3 · Log in and add your stays</li>
            </ol>
          </div>
        </div>
      ) : (
        <>
          {(step === 'otp' || step === 'docs') && <StepPills step={step} />}
          <h1 className="text-center text-2xl font-bold">Create your account 🎉</h1>
          <p className="mt-1 text-center text-sm text-zinc-500 dark:text-zinc-400">
            {needsReg
              ? "You're signed in with Google — finish setting up your account."
              : role === 'owner' && step !== 'details'
                ? 'Owner verification — step ' + (step === 'otp' ? '2' : '3') + ' of 3'
                : 'One account — pick how you\'ll use BachelorsNest.'}
          </p>

          {step === 'details' && needsReg && user && (
            <CompleteRegistrationForm
              user={user}
              onComplete={(r) => {
                if (r === 'tenant') {
                  router.replace('/');
                } else {
                  setStep('docs');
                }
              }}
            />
          )}

          {step === 'details' && !needsReg && (
            <form onSubmit={handleDetails} className="mt-6 space-y-4">
              <RolePicker role={role} setRole={setRole} />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-first" className="mb-1.5 block text-sm font-semibold">
                    First name
                  </label>
                  <input id="reg-first" required value={firstName} onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name" className={inputCls} />
                </div>
                <div>
                  <label htmlFor="reg-last" className="mb-1.5 block text-sm font-semibold">
                    Last name
                  </label>
                  <input id="reg-last" required value={lastName} onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name" className={inputCls} />
                </div>
              </div>
              <div>
                <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-semibold">
                  Mobile number
                </label>
                <input id="reg-phone" required value={phone} onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile number" inputMode="numeric" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-email" className="mb-1.5 block text-sm font-semibold">
                  Email address
                </label>
                <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-password" className="mb-1.5 block text-sm font-semibold">
                  Password
                </label>
                <input id="reg-password" type="password" required minLength={6} value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-confirm" className="mb-1.5 block text-sm font-semibold">
                  Confirm password
                </label>
                <input id="reg-confirm" type="password" required value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Confirm password" className={inputCls} />
              </div>

              {role === 'owner' && (
                <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm dark:bg-brand-950">
                  <p className="font-semibold text-brand-800 dark:text-brand-200">
                    Owner verification — 3 steps
                  </p>
                  <ol className="mt-1 space-y-0.5 text-brand-700 dark:text-brand-300">
                    <li>1 · Verify email with a 6-digit code</li>
                    <li>2 · Upload a government ID</li>
                    <li>3 · Admin approval — then you can list</li>
                  </ol>
                </div>
              )}

              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-zinc-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
                />
                <span>
                  I agree to the{' '}
                  <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-brand-700 underline dark:text-brand-400">
                    Terms of Use
                  </a>{' '}
                  and{' '}
                  <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-brand-700 underline dark:text-brand-400">
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy}
                className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                {busy ? 'Please wait…' : role === 'owner' ? 'Send verification code' : 'Create account'}
              </button>

              <div className="flex items-center gap-3 pt-1 text-xs text-zinc-400">
                <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                or
                <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
              </div>
              <GoogleButton
                role={role}
                mode="register"
                disabled={!agreed}
                label={role === 'owner' ? 'Continue with Google as owner' : 'Continue with Google'}
              />
              {!agreed && (
                <p className="text-center text-xs text-zinc-400">
                  Tick the box above to accept the Terms of Use and Privacy Policy to continue with Google.
                </p>
              )}
              {role === 'owner' && (
                <p className="text-center text-xs text-zinc-400">
                  With Google, your email is already verified — you&apos;ll only
                  need to upload your government ID.
                </p>
              )}
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <p className="text-sm text-zinc-500">
                Enter the 6-digit code we emailed to <b>{email.trim()}</b>.
              </p>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                inputMode="numeric"
                className="w-full rounded-xl border border-zinc-200 px-3 py-3 text-center text-2xl font-bold tracking-[0.5em] outline-none focus:border-brand-500 dark:border-zinc-700 dark:bg-zinc-800"
              />
              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                  {error}
                </p>
              )}
              {notice && (
                <p className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
                  {notice}
                </p>
              )}
              <button type="submit" disabled={busy}
                className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                {busy ? 'Verifying…' : 'Verify code'}
              </button>
              <button type="button" onClick={resendOtp} disabled={busy}
                className="w-full text-sm font-medium text-brand-600 hover:underline disabled:opacity-50">
                Didn't get it? Resend code
              </button>
              <p className="text-center text-xs text-zinc-400">Code expires in 10 minutes.</p>
            </form>
          )}

          {step === 'docs' && (
            <form onSubmit={handleDocs} className="mt-6 space-y-4">
              <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="font-bold">🛡️ Owner authentication proof</h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Upload a government photo ID (Aadhaar, PAN, driving licence, passport
                  or voter ID) — image or PDF. Our team reviews it within 24–48 hours.
                </p>
                <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 p-8 text-center hover:border-brand-500 dark:border-zinc-700">
                  <span className="text-3xl">📄</span>
                  <span className="mt-2 text-sm font-semibold">
                    {idFile ? idFile.name : 'Tap to upload your ID'}
                  </span>
                  <span className="text-xs text-zinc-400">JPG · PNG · PDF, max 5 MB</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f && f.size > 5 * 1024 * 1024) {
                        setError('File must be under 5 MB.');
                        return;
                      }
                      if (f) setIdFile(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                  {error}
                </p>
              )}

              {notice && (
                <p className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
                  {notice}
                </p>
              )}

              <button type="submit" disabled={busy}
                className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                {busy ? 'Submitting…' : 'Submit for verification'}
              </button>
              <p className="text-center text-xs text-zinc-400">
                You won't be able to log in until our team verifies your ID.
              </p>
            </form>
          )}

          {step === 'details' && !needsReg && (
            <p className="mt-6 text-center text-sm text-zinc-500">
              Already have an account?{' '}
              <Link href="/login" className="font-medium text-brand-600 hover:underline">
                Log in
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
