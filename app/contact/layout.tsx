import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with the BachelorsNest team — help with listings, visits, verification, or anything else.',
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
