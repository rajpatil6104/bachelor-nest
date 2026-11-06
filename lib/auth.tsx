'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getSupabase, isSupabaseConfigured } from './supabase';
import { getOwnerProfile, getOwnerSuspended } from './db';

export type Role = 'owner' | 'tenant' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  demo?: boolean;
}

interface AuthResult {
  ok: boolean;
  message?: string;
}

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  demoMode: boolean;
  signUp: (name: string, email: string, password: string, role: Role, phone?: string) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: (role: Role) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  demoSignIn: (role: Role) => void;
}

const Ctx = createContext<AuthCtx | null>(null);
const DEMO_KEY = 'bn-demo-user';
// Set before any signUp so ensureProfile creates the profile with the right
// role. The owner OTP flow sets this too — without it, the auto-created
// profile would default to role='tenant'.
export const PENDING_KEY = 'bn-pending-signup';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const demoMode = !isSupabaseConfigured();

  // Ensure a row exists in public.profiles for this auth user
  async function ensureProfile(sb: any, authId: string, email: string, displayName?: string): Promise<AuthUser> {
    const { data, error } = await sb.from('profiles').select('*').eq('id', authId).maybeSingle();
    if (data) {
      return { id: data.id, email, name: data.full_name ?? email, role: data.role };
    }
    if (error) {
      // The profile read itself failed (RLS / network) — that is NOT proof
      // the row is missing. Never upsert here: a blind upsert would
      // overwrite the stored role (e.g. owner -> 'tenant') and, on sign-in,
      // silently defeat the suspension check. Return an in-memory user
      // only and leave the database row untouched.
      return { id: authId, email, name: displayName ?? email.split('@')[0], role: 'tenant' };
    }
    let pending: { name: string; role: Role; phone?: string } | null = null;
    try {
      pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null');
    } catch {}
    // Google users carry their real name in user_metadata; email/password
    // users carry it in PENDING_KEY. Fall back to the email prefix.
    const name = displayName ?? pending?.name ?? email.split('@')[0];
    const role = pending?.role ?? 'tenant';
    // Upsert (not insert): the owner OTP flow may race this callback against
    // its own ensureOwnerProfile — both write role='owner', so last-write-wins
    // is harmless here.
    await sb
      .from('profiles')
      .upsert(
        { id: authId, role, full_name: name, email, phone: pending?.phone ?? null },
        { onConflict: 'id' }
      );
    try {
      localStorage.removeItem(PENDING_KEY);
    } catch {}
    return { id: authId, email, name, role };
  }

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      // Demo mode: restore demo session from localStorage
      try {
        const raw = localStorage.getItem(DEMO_KEY);
        if (raw) setUser(JSON.parse(raw));
      } catch {}
      setLoading(false);
      return;
    }
    sb.auth.getSession().then(async ({ data }) => {
      if (data.session?.user) {
        const u = data.session.user;
        setUser(await ensureProfile(sb, u.id, u.email ?? '', u.user_metadata?.full_name));
      }
      setLoading(false);
    });
    const { data: sub } = sb.auth.onAuthStateChange(async (_evt, session) => {
      if (session?.user) {
        setUser(await ensureProfile(sb, session.user.id, session.user.email ?? '', session.user.user_metadata?.full_name));
      } else {
        setUser(null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signUp(name: string, email: string, password: string, role: Role, phone?: string): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) return { ok: false, message: 'Connect Supabase to enable real signup, or use a demo login.' };
    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify({ name, role, phone: phone ?? null }));
    } catch {}
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) return { ok: false, message: error.message };
    if (!data.session) {
      return {
        ok: true,
        message: 'Account created! Check your email to confirm, then log in. (Tip: you can turn off email confirmation in Supabase → Authentication → Providers → Email.)',
      };
    }
    const u = data.session.user;
    setUser(await ensureProfile(sb, u.id, u.email ?? '', name));
    return { ok: true };
  }

  // Google sign-in. Stores the chosen role first so ensureProfile creates
  // the profile with it (same PENDING_KEY mechanism as email signup), then
  // hands the browser to Google; Supabase returns it to /auth/callback,
  // which finishes the session and routes by role. Owners still need the
  // government-ID step — the callback sends them to /register?google=1.
  // Requires the Google provider enabled in Supabase (Auth → Providers →
  // Google) with a Google Cloud OAuth client whose redirect URI is the
  // Supabase callback URL; until then this returns a clear error.
  async function signInWithGoogle(role: Role): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) {
      return { ok: false, message: 'Google sign-in needs Supabase connected — use a demo login for now.' };
    }
    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify({ name: null, role, phone: null }));
    } catch {}
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  async function signIn(email: string, password: string): Promise<AuthResult> {
    const sb = getSupabase();
    if (!sb) return { ok: false, message: 'Connect Supabase to enable real login, or use a demo login.' };
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, message: error.message };
    const u = data.session.user;
    const authUser = await ensureProfile(sb, u.id, u.email ?? '');
    // Suspended owners are locked out entirely (policy enforcement).
    // Checked on every sign-in, not only when the role reads as 'owner':
    // a failed profile read must never be able to hide a suspension.
    if (await getOwnerSuspended(authUser.id)) {
      await sb.auth.signOut();
      setUser(null);
      return {
        ok: false,
        message:
          'Your account has been suspended for violating platform policy. Please contact support if you think this is a mistake.',
      };
    }
    // Owners can't log in until an admin verifies their ID
    if (authUser.role === 'owner') {
      const profile = await getOwnerProfile(authUser.id);
      if (profile) {
        if (profile.kyc_status !== 'verified') {
          await sb.auth.signOut();
          setUser(null);
          return {
            ok: false,
            message:
              profile.kyc_status === 'rejected'
                ? 'Your owner verification was rejected. Please contact support.'
                : "Your owner account is pending verification. We'll email you once approved — then you can log in.",
          };
        }
      }
    }
    setUser(authUser);
    return { ok: true };
  }

  async function signOut() {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    try {
      localStorage.removeItem(DEMO_KEY);
    } catch {}
    setUser(null);
  }

  function demoSignIn(role: Role) {
    const names: Record<Role, string> = {
      owner: 'Demo Owner',
      tenant: 'Demo Bachelor',
      admin: 'Demo Admin',
    };
    const emails: Record<Role, string> = {
      owner: 'owner@demo.in',
      tenant: 'bachelor@demo.in',
      admin: 'admin@demo.in',
    };
    const ids: Record<Role, string> = {
      owner: 'owner-1',
      tenant: 'tenant-1',
      admin: 'admin-1',
    };
    const demo: AuthUser = {
      id: ids[role],
      email: emails[role],
      name: names[role],
      role,
      demo: true,
    };
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(demo));
    } catch {}
    setUser(demo);
  }

  return (
    <Ctx.Provider value={{ user, loading, demoMode, signUp, signIn, signInWithGoogle, signOut, demoSignIn }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
