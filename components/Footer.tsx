import Link from 'next/link';
import CopyrightYear from './CopyrightYear';

const COLUMNS: { heading: string; links: { href: string; label: string }[] }[] = [
  {
    heading: 'Explore',
    links: [
      { href: '/search', label: 'Find a stay' },
      { href: '/saved', label: 'Saved stays' },
      { href: '/alerts', label: 'Vacancy alerts' },
      { href: '/visits', label: 'My visits' },
    ],
  },
  {
    heading: 'Owners',
    links: [
      { href: '/register', label: 'List your property' },
      { href: '/owner', label: 'Owner dashboard' },
      { href: '/owner/add', label: 'Add a building' },
      { href: '/chat', label: 'Chats' },
    ],
  },
  {
    heading: 'Account',
    links: [
      { href: '/login', label: 'Log in' },
      { href: '/register', label: 'Sign up' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/terms', label: 'Terms of Use' },
      { href: '/cookies', label: 'Cookie Policy' },
    ],
  },
];

// Contact details are optional: set NEXT_PUBLIC_CONTACT_EMAIL /
// NEXT_PUBLIC_CONTACT_PHONE in .env.local and they appear here as
// tappable tel:/mailto: links. Nothing fake is ever shown.
// The footer is always deep navy (#042433) in the Figma design, in both
// light and dark mode — it is not a white card in light mode.
export default function Footer() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE;

  return (
    <footer className="bg-navy-950 text-zinc-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <Link href="/" className="inline-flex items-center gap-2">
            <img src="/logo.png" alt="BachelorsNest logo" className="h-9 w-auto" />
            <span className="text-lg font-bold text-white">
              Bachelors<span className="text-brand-400">Nest</span>
            </span>
          </Link>
          <p className="mt-3 max-w-xs text-sm text-zinc-400">
            Bachelor-friendly PGs, hostels, rooms and flats across India — live
            vacancies, zero brokerage, direct from owners.
          </p>
          {(email || phone) && (
            <div className="mt-4 space-y-1.5 text-sm">
              {phone && (
                <p>
                  📞{' '}
                  <a
                    href={`tel:${phone.replace(/[\s()-]/g, '')}`}
                    className="font-medium text-brand-300 hover:underline"
                  >
                    {phone}
                  </a>
                </p>
              )}
              {email && (
                <p>
                  ✉️{' '}
                  <a
                    href={`mailto:${email}`}
                    className="font-medium text-brand-300 hover:underline"
                  >
                    {email}
                  </a>
                </p>
              )}
            </div>
          )}
          <p className="mt-4 text-sm text-zinc-500">
            © <CopyrightYear /> BachelorsNest
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.heading} aria-label={col.heading}>
            <h3 className="text-sm font-bold text-white">{col.heading}</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-zinc-400 hover:text-white hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-white/10 px-4 py-4">
        <p className="mx-auto max-w-6xl text-right text-sm text-zinc-500">
          bachelor-nest.vercel.app
        </p>
      </div>
    </footer>
  );
}
