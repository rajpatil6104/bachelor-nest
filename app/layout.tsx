import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CookieConsent from "@/components/CookieConsent";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";

// Fonts (Figma brand tokens): Plus Jakarta Sans for headings + Inter for
// body, loaded via next/font/google — the fonts are downloaded at build
// time and self-hosted from the deployment, so no Google request happens
// at runtime and no local font files are needed in the repo.
// NOTE: the variables are deliberately named --font-inter / --font-jakarta,
// NOT --font-sans / --font-display. globals.css maps them to the font-sans
// / font-display utilities with @theme inline (the documented Next +
// Tailwind v4 pattern). Naming a next/font variable the same as the theme
// token would emit `:root { --font-sans: var(--font-sans) }` — a
// self-referential variable that resolves to invalid and breaks the font.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

function siteBase(): URL {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://bachelor-nest.vercel.app");
  } catch {
    return new URL("https://bachelor-nest.vercel.app");
  }
}

export const metadata: Metadata = {
  metadataBase: siteBase(),
  applicationName: "BachelorsNest",
  title: {
    default: "BachelorsNest — PG, Hostel & Room Finder for Bachelors",
    template: "%s · BachelorsNest",
  },
  description:
    "Find bachelor-friendly PGs, hostels, rooms and flats in India with live vacancy availability. Zero brokerage, direct from owners.",
  keywords: [
    "BachelorsNest",
    "PG for bachelors",
    "bachelor rooms",
    "hostel for bachelors",
    "rooms for rent",
    "PG near me",
    "zero brokerage PG",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "BachelorsNest — PG, Hostel & Room Finder for Bachelors",
    description:
      "Bachelor-friendly PGs, hostels, rooms and flats in India with live vacancy availability. Zero brokerage, direct from owners.",
    url: "/",
    siteName: "BachelorsNest",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "BachelorsNest — PG, Hostel & Room Finder for Bachelors",
    description:
      "Bachelor-friendly PGs, hostels, rooms and flats in India with live vacancy availability. Zero brokerage, direct from owners.",
  },
};

// Sets the theme class before first paint to avoid a light/dark flash
const themeScript = `try{var t=localStorage.getItem('bn-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`;

// Inline script that runs synchronously during HTML parsing (see Next.js
// "Preventing flash before hydration" guide). The type switch silences
// React's dev warning about <script> tags rendered by components: the
// server emits text/javascript (executes on hard load) while the client
// render emits text/plain (ignored on soft navigations), and
// suppressHydrationWarning accepts the mismatch.
function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakartaSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body className="min-h-full flex flex-col bg-bg font-sans text-ink">
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <CookieConsent />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
