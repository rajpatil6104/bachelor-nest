'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, Send } from 'lucide-react';

// NOTE: there is no contact-form backend in the product, so the form
// opens the visitor's own email app addressed to us (mailto fallback).
// No API route is created for this.

const CONTACT_EMAIL = 'contact.bachelorsnest@gmail.com';

const TOPICS = [
  'Report a listing',
  'Question about a visit',
  'Question about my account',
  'Owner verification',
  'Feedback',
  'Something else',
];

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const inputCls =
    'w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink outline-none focus:border-brand-action';

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in your name, email and message.');
      return;
    }
    setError('');
    const subject = `[BachelorsNest] ${topic}`;
    const body =
      `${message.trim()}\n\n—\n${name.trim()} (${email.trim()})`;
    window.location.href =
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-sm text-grey-500">
        <Link href="/" className="text-brand-link hover:underline">
          Home
        </Link>{' '}
        / Contact
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">Contact us</h1>
      <p className="mt-1 text-sm text-muted">
        We reply within 1 working day ·{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand-link hover:underline">
          {CONTACT_EMAIL}
        </a>
      </p>

      <form onSubmit={handleSend} className="mt-6 space-y-4 rounded-xl border border-line bg-white p-5">
        <div>
          <label htmlFor="contact-name" className="mb-1 block text-sm font-medium text-ink">
            Your name
          </label>
          <input
            id="contact-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Priya Nair"
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="mb-1 block text-sm font-medium text-ink">
            Email
          </label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="priya.nair@example.com"
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="contact-topic" className="mb-1 block text-sm font-medium text-ink">
            Topic
          </label>
          <select id="contact-topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={inputCls}>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="contact-message" className="mb-1 block text-sm font-medium text-ink">
            Message
          </label>
          <textarea
            id="contact-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            placeholder="Tell us what happened, with the listing name and date if you have them."
            className={inputCls}
          />
        </div>
        {error && <p className="text-sm text-red-text">{error}</p>}
        <button
          type="submit"
          className="flex items-center gap-2 rounded-lg bg-brand-action px-6 py-2.5 text-sm font-semibold text-on-dark hover:opacity-90"
        >
          <Send className="h-4 w-4" strokeWidth={2} />
          Send message
        </button>
        <p className="text-xs text-grey-500">
          Sending opens your email app with the message addressed to us — we don&apos;t store
          anything from this form on BachelorsNest.
        </p>
      </form>

      <section>
        <h2 className="mt-8 font-display text-xl font-semibold text-ink">Other ways to reach us</h2>
        <div className="mt-3 space-y-3 rounded-xl border border-line bg-white p-5 text-sm leading-relaxed text-muted">
          <p className="flex items-start gap-2">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-action" strokeWidth={2} />
            <span>
              <b className="text-ink">Email — {CONTACT_EMAIL}.</b> For anything about a
              listing, a visit, or your account.
            </span>
          </p>
          <p>
            <b className="text-ink">Reporting a listing?</b> Use Report on any listing page.
            We act on reports within 1 working day.
          </p>
          <p>
            <b className="text-ink">Owners — verification questions.</b> Questions about ID
            checks or a listing under review? Mention your building name in the email.
          </p>
          <p>BachelorsNest is an online-only platform — there is no walk-in office.</p>
        </div>
      </section>
    </div>
  );
}
