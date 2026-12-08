'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { ChatMessage, getMessages, markMessagesRead, sendMessage } from '@/lib/db';
import { getSupabase } from '@/lib/supabase';

export default function ChatBox({
  listingId,
  me,
  myName,
  otherId,
}: {
  listingId: string;
  me: string;
  myName: string;
  otherId: string;
}) {
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await getMessages(listingId, me, otherId);
      setMsgs(data);
      markMessagesRead(listingId, me, otherId).catch(() => {});
    } catch {
      /* offline — keep showing what we have */
    }
  }, [listingId, me, otherId]);

  useEffect(() => {
    load();
    const poll = setInterval(load, 5000);
    const sb = getSupabase();
    let channel: { unsubscribe: () => void } | null = null;
    if (sb) {
      const ch = sb
        .channel(`chat-${listingId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `listing_id=eq.${listingId}`,
          },
          () => load()
        )
        .subscribe();
      channel = { unsubscribe: () => sb.removeChannel(ch) };
    }
    return () => {
      clearInterval(poll);
      channel?.unsubscribe();
    };
  }, [load, listingId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await sendMessage(listingId, me, myName, otherId, body);
      setText('');
      await load();
    } catch {
      /* keep the text so the user can retry */
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted">
            No messages yet — say hello!
          </p>
        )}
        {msgs.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] rounded-xl px-4 py-2 text-sm ${
                  mine
                    ? 'rounded-br-md bg-brand-action text-on-dark'
                    : 'rounded-bl-md bg-bg text-ink'
                }`}
              >
                <p>{m.body}</p>
                <p
                  className={`mt-1 text-right text-[10px] ${
                    mine ? 'text-on-dark/70' : 'text-grey-500'
                  }`}
                >
                  {new Date(m.created_at).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <form
        onSubmit={handleSend}
        className="flex gap-2 border-t border-line p-3"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          maxLength={1000}
          className="flex-1 rounded-lg border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-brand-action"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send message"
          className="flex items-center gap-1.5 rounded-lg bg-brand-action px-5 py-2 text-sm font-semibold text-on-dark hover:opacity-90 disabled:opacity-50"
        >
          <Send className="h-4 w-4" strokeWidth={2} />
          {sending ? '…' : 'Send'}
        </button>
      </form>
    </div>
  );
}
