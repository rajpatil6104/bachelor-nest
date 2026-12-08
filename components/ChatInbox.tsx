'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { Conversation, getConversations, getListing } from '@/lib/db';
import { useAuth } from '@/lib/auth';
import ChatBox from './ChatBox';

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function ChatInbox() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const [convos, setConvos] = useState<Conversation[]>([]);
  const [newTitle, setNewTitle] = useState('');

  const selListing = params.get('listing');
  const selOther = params.get('with');

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login?next=/chat');
  }, [user, authLoading, router]);

  const load = useCallback(() => {
    if (user) getConversations(user.id).then(setConvos).catch(() => {});
  }, [user]);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  // Title for a brand-new conversation (no messages yet)
  useEffect(() => {
    if (selListing && selOther && !convos.some((c) => c.listing_id === selListing && c.other_id === selOther)) {
      getListing(selListing).then((l) => setNewTitle(l?.title ?? ''));
    } else {
      setNewTitle('');
    }
  }, [selListing, selOther, convos]);

  if (authLoading || !user) {
    return <p className="p-6 text-center text-sm text-muted">Loading chats…</p>;
  }

  const active = selListing && selOther
    ? convos.find((c) => c.listing_id === selListing && c.other_id === selOther) ?? null
    : null;
  const isNew = !!(selListing && selOther && !active);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 flex items-center gap-2 font-display text-2xl font-bold text-ink">
        <MessageCircle className="h-6 w-6 text-brand-action" strokeWidth={2} />
        Chats
      </h1>
      <div className="grid overflow-hidden rounded-xl border border-line bg-white md:grid-cols-[320px_1fr]">
        {/* Conversation list */}
        <div className={`${selListing ? 'hidden md:block' : 'block'} border-b border-line md:border-b-0 md:border-r`}>
          {convos.length === 0 && !isNew ? (
            <p className="p-6 text-sm text-muted">
              No chats yet. Open a listing and tap “Chat with owner” to start one.
            </p>
          ) : (
            <ul className="max-h-[70vh] divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800">
              {convos.map((c) => {
                const selected = c.listing_id === selListing && c.other_id === selOther;
                return (
                  <li key={`${c.listing_id}|${c.other_id}`}>
                    <Link
                      href={`/chat?listing=${c.listing_id}&with=${c.other_id}`}
                      className={`flex items-center gap-3 p-4 hover:bg-bg ${selected ? 'bg-brand-50' : ''}`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-action text-sm font-bold text-on-dark">
                        {(c.other_name || '?')[0].toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-ink">{c.other_name}</p>
                          <span className="shrink-0 text-xs text-grey-500">{timeAgo(c.last_at)}</span>
                        </div>
                        <p className="truncate text-xs text-muted">{c.listing_title}</p>
                        <p className="truncate text-sm text-muted">{c.last_body}</p>
                      </div>
                      {c.unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-action px-1.5 text-xs font-bold text-on-dark">
                          {c.unread}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Active thread */}
        <div className={`${selListing ? 'block' : 'hidden md:block'} flex h-[70vh] flex-col`}>
          {active || isNew ? (
            <>
              <div className="flex items-center gap-3 border-b border-line p-4">
                <Link href="/chat" className="text-muted md:hidden" aria-label="Back to chats">
                  <ArrowLeft className="h-5 w-5" strokeWidth={2} />
                </Link>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-action text-sm font-bold text-on-dark">
                  {((active?.other_name || '?'))[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {active?.other_name ?? (user.role === 'owner' ? 'Bachelor' : 'Owner')}
                  </p>
                  <Link
                    href={`/listing/${selListing}`}
                    className="truncate text-xs text-brand-link hover:underline"
                  >
                    {active?.listing_title || newTitle || 'View listing'}
                  </Link>
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <ChatBox
                  listingId={selListing!}
                  me={user.id}
                  myName={user.name}
                  otherId={selOther!}
                />
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center p-8 text-center text-sm text-muted">
              Select a conversation to start chatting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
