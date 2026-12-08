'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Building2,
  CalendarDays,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { getUnreadCount } from '@/lib/db';
import ThemeToggle from './ThemeToggle';

interface MenuLink {
  href: string;
  label: string;
  icon: LucideIcon;
  show: boolean;
  badge?: number;
}

// Auth routes render the Minimal (logo-only) navbar variant.
const AUTH_ROUTES = ['/login', '/register', '/forgot-password', '/auth/callback'];

function UnreadBadge({ count, className = '' }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-on-dark ${className}`}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}

export default function Navbar() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const isAuthRoute =
    AUTH_ROUTES.includes(pathname) || pathname.startsWith('/auth/');

  useEffect(() => {
    if (!user || user.role === 'admin') {
      setUnread(0);
      return;
    }
    const load = () => getUnreadCount(user.id).then(setUnread).catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [user]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open ]);

  async function handleLogout() {
    setOpen(false);
    await signOut();
    router.push('/');
  }

  // Logged-out visitors see the short public nav: Find a stay, List your
  // property, Log in, Sign up. The logo links home.
  const publicLinks: MenuLink[] = [
    { href: '/search', label: 'Find a stay', icon: Search, show: true },
    { href: '/register', label: 'List your property', icon: Building2, show: true },
  ];

  const links: MenuLink[] = [
    { href: '/', label: 'Home', icon: Home, show: user?.role !== 'owner' && user?.role !== 'admin' },
    { href: '/search', label: 'Find a stay', icon: Search, show: user?.role !== 'owner' && user?.role !== 'admin' },
    { href: '/owner', label: 'Dashboard', icon: LayoutDashboard, show: user?.role === 'owner' },
    { href: '/owner/add', label: 'Add listing', icon: Plus, show: user?.role === 'owner' },
    { href: '/owner/profile', label: 'Profile', icon: Users, show: user?.role === 'owner' },
    { href: '/admin#review-queue', label: 'Review queue', icon: ShieldCheck, show: user?.role === 'admin' },
    { href: '/admin#owners', label: 'Owners', icon: Users, show: user?.role === 'admin' },
    { href: '/admin#reports', label: 'Reports', icon: ShieldCheck, show: user?.role === 'admin' },
    { href: '/admin#activity', label: 'Activity', icon: Bell, show: user?.role === 'admin' },
    { href: '/visits', label: 'My visits', icon: CalendarDays, show: user?.role === 'tenant' },
    { href: '/saved', label: 'Saved', icon: Heart, show: user?.role === 'tenant' },
    { href: '/alerts', label: 'Alerts', icon: Bell, show: user?.role === 'tenant' },
    { href: '/flatmates', label: 'Flatmates', icon: Users, show: user?.role === 'tenant' },
    { href: '/chat', label: 'Chats', icon: MessageCircle, show: !!user && user.role !== 'admin', badge: unread },
  ];

  const desktopLinks = user ? links : publicLinks;

  function isActive(href: string): boolean {
    if (pathname === href) return true;
    // On /admin the first section link reads as active.
    if (pathname === '/admin' && href === '/admin#review-queue') return true;
    return false;
  }

  if (isAuthRoute) {
    return (
      <nav className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <img src="/logo.png" alt="BachelorsNest logo" className="h-10 w-auto" />
            <span className="font-display text-xl font-bold tracking-tight text-ink">
              Bachelors<span className="text-brand-600 dark:text-brand-400">Nest</span>
            </span>
          </Link>
          <ThemeToggle />
        </div>
      </nav>
    );
  }

  return (
    <>
      <nav className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <img src="/logo.png" alt="BachelorsNest logo" className="h-10 w-auto" />
            <span className="font-display text-xl font-bold tracking-tight text-ink">
              Bachelors<span className="text-brand-600 dark:text-brand-400">Nest</span>
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden min-w-0 items-center gap-4 xl:flex">
            {desktopLinks
              .filter((l) => l.show)
              .map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center gap-1.5 whitespace-nowrap text-sm ${
                    isActive(l.href)
                      ? 'font-semibold text-brand-action dark:text-brand-400'
                      : 'text-muted hover:text-brand-action dark:hover:text-brand-400'
                  }`}
                >
                  <l.icon size={16} strokeWidth={2} aria-hidden />
                  {l.label}
                  {l.href === '/chat' && <UnreadBadge count={unread} className="ml-0.5" />}
                </Link>
              ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            {loading ? null : user ? (
              <>
                <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-navy-800 text-sm font-bold text-on-dark sm:flex">
                  {(user.name || '?')[0].toUpperCase()}
                </span>
                <button
                  onClick={handleLogout}
                  className="hidden h-10 items-center gap-1.5 rounded-lg border border-line px-4 text-sm font-semibold text-ink hover:border-red-300 hover:text-red-text sm:flex"
                >
                  <LogOut size={16} strokeWidth={2} aria-hidden />
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden h-10 items-center rounded-lg border border-line px-5 text-sm font-semibold text-ink hover:border-brand-action hover:text-brand-action sm:flex"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="hidden h-10 items-center rounded-lg bg-brand-action px-5 text-sm font-semibold text-on-dark hover:bg-brand-700 sm:flex"
                >
                  Sign up
                </Link>
              </>
            )}
            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink hover:border-brand-action hover:text-brand-action xl:hidden"
            >
              <Menu size={20} strokeWidth={2} aria-hidden />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1">
                  <UnreadBadge count={unread} />
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Slide-in menu */}
      <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}
        />
        <aside
          className={`absolute right-0 top-0 flex h-full w-72 flex-col bg-white shadow-2xl transition-transform duration-200 ${
            open ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-line p-4">
            <span className="font-display font-bold text-ink">Menu</span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink hover:border-brand-action hover:text-brand-action"
            >
              <X size={20} strokeWidth={2} aria-hidden />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {loading ? null : (
              <ul className="space-y-1">
                {(user ? links : [...publicLinks, { href: '/', label: 'Home', icon: Home, show: true }])
                  .filter((l) => l.show)
                  .map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className={`flex items-center justify-between rounded-xl px-4 py-3 font-medium text-ink hover:bg-neutral-100 ${
                          isActive(l.href) ? 'bg-brand-50 text-brand-ink' : ''
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <l.icon size={20} strokeWidth={2} aria-hidden />
                          {l.label}
                        </span>
                        {!!l.badge && l.badge > 0 && <UnreadBadge count={l.badge} className="h-5 min-w-5 px-1.5 text-xs" />}
                      </Link>
                    </li>
                  ))}
              </ul>
            )}

            <div className="mt-3 flex items-center justify-between rounded-xl border border-line px-4 py-3">
              <span className="font-medium text-ink">Appearance</span>
              <ThemeToggle />
            </div>
          </div>

          <div className="border-t border-line p-4">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-800 text-sm font-bold text-on-dark">
                  {(user.name || '?')[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user.name}
                    {user.demo && <span className="text-muted"> (demo)</span>}
                  </p>
                  <p className="truncate text-xs capitalize text-muted">{user.role}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink hover:border-red-300 hover:text-red-text"
                >
                  <LogOut size={16} strokeWidth={2} aria-hidden />
                  Log out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex h-10 flex-1 items-center justify-center rounded-lg border border-line text-center font-semibold text-ink"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="flex h-10 flex-1 items-center justify-center rounded-lg bg-brand-action text-center font-semibold text-on-dark hover:bg-brand-700"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
