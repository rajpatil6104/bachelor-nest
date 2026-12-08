'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, FileUp, Hourglass, TriangleAlert } from 'lucide-react';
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
  'w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink outline-none placeholder:text-grey-500 focus:border-brand-action';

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
              ? 'bg-brand-action text-on-dark'
              : p.state === 'active'
                ? 'border border-brand-action text-brand-ink'
                : 'border border-line text-muted'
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
              ? 'border-brand-action bg-brand-50 text-brand-ink'
              : 'border-line bg-white text-muted'
          }`}
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                role === o.v ? 'border-brand-action' : 'border-neutral-300'
              }`}
            >
              {role === o.v && <span className="h-2 w-2 rounded-full bg-brand-action" />}
            </span>
            {o.label}
          </span>
          <span className="mt-1 block pl-6 text-xs text-muted">{o.sub}</span>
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
      <p className="text-sm text-muted">
        You&apos;re signed in with Google as <b className="text-ink">{user.email}</b>. Finish setting
        up your account — pick how you&apos;ll use BachelorsNest.
      </p>
      <RolePicker role={role} setRole={setRole} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="reg-first" className="mb-1.5 block text-sm font-semibold text-ink">
            First name
          </label>
          <input id="reg-first" required value={firstName} onChange={(e) => setFirstName(e.target.value)}
            placeholder="First name" className={inputCls} />
        </div>
        <div>
          <label htmlFor="reg-last" className="mb-1.5 block text-sm font-semibold text-ink">
            Last name
          </label>
          <input id="reg-last" required value={lastName} onChange={(e) => setLastName(e.target.value)}
            placeholder="Last name" className={inputCls} />
        </div>
      </div>
      <div>
        <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-semibold text-ink">
          Mobile number (optional)
        </label>
        <input id="reg-phone" value={phone} onChange={(e) => setPhone(e.target.value)}
          placeholder="Mobile number (optional)" inputMode="numeric" className={inputCls} />
      </div>
      {role === 'owner' && (
        <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm">
          <p className="font-semibold text-brand-ink">
            How owner verification works
          </p>
          <ol className="mt-1 space-y-0.5 text-brand-ink">
            <li>1 · Email already verified with Google</li>
            <li>2 · Upload a government ID</li>
            <li>3 · Admin approval — then you can list</li>
          </ol>
        </div>
      )}
      {error && (
        <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-text dark:bg-red-950">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{error}</span>
        </p>
      )}
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
        />
        <span>
          I agree to the{' '}
          <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-brand-link underline">
            Terms of Use
          </a>{' '}
          and{' '}
          <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-brand-link underline">
            Privacy Policy
          </a>
          .
        </span>
      </label>
      <button type="submit" disabled={busy || !agreed}
        className="w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? 'Please wait…' : role === 'owner' ? 'Continue to ID upload' : 'Complete registration'}
      </button>
      {!agreed && (
        <p className="text-center text-xs text-muted">
          Tick the box above to accept the Terms of Use and Privacy Policy to complete your registration.
        </p>
      )}
      {role === 'owner' && (
        <p className="text-center text-xs text-muted">
          With Google, your email is already verified — you&apos;ll only
          need to upload your government ID.
        </p>
      )}
    </form>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted">Loading…</p>}>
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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
      {step === 'pending' ? (
        <div className="text-center">
          <StepPills step="pending" />
          <div className="mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
            <Hourglass className="h-9 w-9" strokeWidth={2} />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink">You&apos;re on the list!</h1>
          <p className="mt-2 text-sm text-muted">
            We&apos;ve received your details and ID proof. Our team will verify them —
            once approved, we&apos;ll email you at <b className="text-ink">{email.trim() || user?.email || ''}</b> and you can log in
            and add your stays.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-brand-action px-6 py-3 font-semibold text-on-dark hover:bg-brand-700"
          >
            Back to home
          </Link>
          <div className="mt-6 rounded-xl border border-line bg-white p-5 text-left">
            <h2 className="font-display font-bold text-ink">What happens next</h2>
            <ol className="mt-2 space-y-1 text-sm text-muted">
              <li>1 · Our team reviews your ID — within 24–48 hours</li>
              <li>2 · We email you once you&apos;re approved</li>
              <li>3 · Log in and add your stays</li>
            </ol>
          </div>
        </div>
      ) : (
        <>
          {(step === 'otp' || step === 'docs') && <StepPills step={step} />}
          <h1 className="text-center font-display text-2xl font-bold text-ink">Create your account</h1>
          <p className="mt-1 text-center text-sm text-muted">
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
                  <label htmlFor="reg-first" className="mb-1.5 block text-sm font-semibold text-ink">
                    First name
                  </label>
                  <input id="reg-first" required value={firstName} onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name" className={inputCls} />
                </div>
                <div>
                  <label htmlFor="reg-last" className="mb-1.5 block text-sm font-semibold text-ink">
                    Last name
                  </label>
                  <input id="reg-last" required value={lastName} onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name" className={inputCls} />
                </div>
              </div>
              <div>
                <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-semibold text-ink">
                  Mobile number
                </label>
                <input id="reg-phone" required value={phone} onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile number" inputMode="numeric" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-email" className="mb-1.5 block text-sm font-semibold text-ink">
                  Email address
                </label>
                <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address" className={inputCls} />
              </div>
              <div>
                <label htmlFor="reg-password" className="mb-1.5 block text-sm font-semibold text-ink">
                  Password
                </label>
                <div className="relative">
                  <input id="reg-password" type={showPassword ? 'text' : 'password'} required minLength={6} value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 6 characters)" className={`${inputCls} pr-11`} />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" strokeWidth={2} /> : <Eye className="h-5 w-5" strokeWidth={2} />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted">Use 6+ characters.</p>
              </div>
              <div>
                <label htmlFor="reg-confirm" className="mb-1.5 block text-sm font-semibold text-ink">
                  Confirm password
                </label>
                <div className="relative">
                  <input id="reg-confirm" type={showConfirm ? 'text' : 'password'} required value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Confirm password" className={`${inputCls} pr-11`} />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
                  >
                    {showConfirm ? <EyeOff className="h-5 w-5" strokeWidth={2} /> : <Eye className="h-5 w-5" strokeWidth={2} />}
                  </button>
                </div>
              </div>

              {role === 'owner' && (
                <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm">
                  <p className="font-semibold text-brand-ink">
                    How owner verification works
                  </p>
                  <ol className="mt-1 space-y-0.5 text-brand-ink">
                    <li>1 · Verify email with a 6-digit code</li>
                    <li>2 · Upload a government ID</li>
                    <li>3 · Admin approval — then you can list</li>
                  </ol>
                </div>
              )}

              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
                />
                <span>
                  I agree to the{' '}
                  <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-brand-link underline">
                    Terms of Use
                  </a>{' '}
                  and{' '}
                  <a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-brand-link underline">
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>

              {error && (
                <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-text dark:bg-red-950">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>{error}</span>
                </p>
              )}

              <button type="submit" disabled={busy}
                className="w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:bg-brand-700 disabled:opacity-50">
                {busy ? 'Please wait…' : role === 'owner' ? 'Send verification code' : 'Create account'}
              </button>

              <div className="flex items-center gap-3 pt-1 text-xs text-muted">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
              </div>
              <GoogleButton
                role={role}
                mode="register"
                disabled={!agreed}
                label={role === 'owner' ? 'Continue with Google as owner' : 'Continue with Google'}
              />
              {!agreed && (
                <p className="text-center text-xs text-muted">
                  Tick the box above to accept the Terms of Use and Privacy Policy to continue with Google.
                </p>
              )}
              {role === 'owner' && (
                <p className="text-center text-xs text-muted">
                  With Google, your email is already verified — you&apos;ll only
                  need to upload your government ID.
                </p>
              )}
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <p className="text-sm text-muted">
                Enter the 6-digit code we emailed to <b className="text-ink">{email.trim()}</b>.
              </p>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                inputMode="numeric"
                className="w-full rounded-lg border border-line bg-white px-3 py-3 text-center text-2xl font-bold tracking-[0.5em] text-ink outline-none placeholder:text-grey-500 focus:border-brand-action"
              />
              {error && (
                <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-text dark:bg-red-950">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>{error}</span>
                </p>
              )}
              {notice && (
                <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
                  {notice}
                </p>
              )}
              <button type="submit" disabled={busy}
                className="w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:bg-brand-700 disabled:opacity-50">
                {busy ? 'Verifying…' : 'Verify code'}
              </button>
              <button type="button" onClick={resendOtp} disabled={busy}
                className="w-full text-sm font-medium text-brand-link hover:underline disabled:opacity-50">
                Didn&apos;t get it? Resend code
              </button>
              <p className="text-center text-xs text-muted">Code expires in 10 minutes.</p>
            </form>
          )}

          {step === 'docs' && (
            <form onSubmit={handleDocs} className="mt-6 space-y-4">
              <div className="rounded-xl border border-line bg-white p-5">
                <h2 className="font-display font-bold text-ink">Owner authentication proof</h2>
                <p className="mt-1 text-sm text-muted">
                  Upload a government photo ID (Aadhaar, PAN, driving licence, passport
                  or voter ID) — image or PDF. Our team reviews it within 24–48 hours.
                </p>
                <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line p-8 text-center hover:border-brand-action">
                  <FileUp className="h-8 w-8 text-muted" strokeWidth={2} />
                  <span className="mt-2 text-sm font-semibold text-ink">
                    {idFile ? idFile.name : 'Tap to upload your ID'}
                  </span>
                  <span className="text-xs text-muted">JPG · PNG · PDF, max 5 MB</span>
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
                <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-text dark:bg-red-950">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>{error}</span>
                </p>
              )}

              {notice && (
                <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
                  {notice}
                </p>
              )}

              <button type="submit" disabled={busy}
                className="w-full rounded-lg bg-brand-action py-3 font-semibold text-on-dark hover:bg-brand-700 disabled:opacity-50">
                {busy ? 'Submitting…' : 'Submit for verification'}
              </button>
              <p className="text-center text-xs text-muted">
                You won&apos;t be able to log in until our team verifies your ID.
              </p>
            </form>
          )}

          {step === 'details' && !needsReg && (
            <p className="mt-6 text-center text-sm text-muted">
              Already have an account?{' '}
              <Link href="/login" className="font-medium text-brand-link hover:underline">
                Log in
              </Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}
