'use client';

import Link from 'next/link';
import { Info, MessageCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth';

// In-app chat only — never a phone number (audit §B2). On a demo listing
// chat is disabled entirely — isDemo shows a short note instead.
export default function ChatCta({
  listingId,
  ownerId,
  isDemo = false,
}: {
  listingId: string;
  ownerId: string;
  isDemo?: boolean;
}) {
  const { user } = useAuth();

  if (isDemo) {
    return (
      <div className="rounded-lg border border-line bg-bg p-4 text-sm text-muted">
        <p className="inline-flex items-center gap-1.5 font-semibold text-ink">
          <Info className="h-4 w-4" strokeWidth={2} />
          Sample listing
        </p>
        <p className="mt-1">
          This is a demo stay shown until real listings appear — chat is
          disabled on it.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href={`/login?next=/listing/${listingId}`}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-brand-action px-6 py-3 font-semibold text-brand-action hover:bg-brand-50 dark:hover:bg-brand-950"
      >
        <MessageCircle className="h-5 w-5" strokeWidth={2} />
        Log in to chat with owner
      </Link>
    );
  }
  if (user.id === ownerId || user.role !== 'tenant') return null;

  return (
    <Link
      href={`/chat?listing=${listingId}&with=${ownerId}`}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-brand-action px-6 py-3 font-semibold text-brand-action hover:bg-brand-50 dark:hover:bg-brand-950"
    >
      <MessageCircle className="h-5 w-5" strokeWidth={2} />
      Chat with owner
    </Link>
  );
}
