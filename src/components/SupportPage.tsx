import { useState } from 'react';
import { Volume2, CheckCircle2, AlertCircle } from 'lucide-react';
import { getDict } from '../i18n';
import { submitSupportTicket } from '../lib/store';
import type { LanguageCode, SupportTicketItem, UserProfile } from '../types';
import { speakText } from '../utils/voice';

interface SupportPageProps {
  lang: LanguageCode;
  user: UserProfile | null;
  onRequireAuth: () => void;
}

export function SupportPage({ lang, user, onRequireAuth }: SupportPageProps) {
  const t = getDict(lang);
  const [name, setName] = useState(user?.displayName || '');
  const [contact, setContact] = useState(user?.email || user?.phone || '');
  const [topic, setTopic] = useState<SupportTicketItem['topic']>('booking');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (message.trim().length < 5) {
      setError(t.common.requiredField);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await submitSupportTicket({
        userId: user.uid,
        name: name.trim() || user.displayName,
        contact: contact.trim() || user.email || user.phone || 'Passenger',
        topic,
        message: message.trim(),
        lang,
      });
      setSent(true);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-8">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            {t.support.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.support.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            speakText(
              `${t.support.title}. ${t.support.faqs.map((f) => `${f.q} ${f.a}`).join(' ')}`,
              lang
            )
          }
          className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 w-fit"
        >
          <Volume2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>{t.support.voiceHelp}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white mb-4">
            {t.support.faqTitle}
          </h2>
          {t.support.faqs.map((faq) => (
            <div
              key={faq.q}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <h3 className="font-semibold text-base text-slate-900 dark:text-white mb-1.5">
                {faq.q}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {t.support.contactTitle}
          </h2>

          {sent && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t.support.sentSuccess}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {t.support.nameLabel}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {t.support.contactLabel}
            </label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value as SupportTicketItem['topic'])}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value="booking">{t.support.topicBooking}</option>
              <option value="payment">{t.support.topicPayment}</option>
              <option value="cancellation">{t.support.topicCancellation}</option>
              <option value="tracking">{t.support.topicTracking}</option>
              <option value="other">{t.support.topicOther}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {t.support.messageLabel}
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {user ? t.support.submitBtn : t.nav.signIn}
          </button>
        </form>
      </div>
    </div>
  );
}
