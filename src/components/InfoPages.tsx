import { getDict } from '../i18n';
import type { LanguageCode } from '../types';

interface InfoPageProps {
  lang: LanguageCode;
  kind: 'about' | 'privacy' | 'terms';
}

export function InfoPages({ lang, kind }: InfoPageProps) {
  const t = getDict(lang);

  const content = {
    about: {
      title: t.nav.about,
      sections: [
        {
          heading: 'Accessible travel for every passenger',
          body: 'BusGo is designed so rural passengers, senior citizens, and first-time smartphone users can book intercity bus tickets comfortably in English, Telugu, Hindi, Tamil, Kannada, or Malayalam.',
        },
        {
          heading: 'Voice-first guidance',
          body: 'Built-in browser speech recognition helps you speak your route naturally, while text-to-speech reads search results, seat instructions, payment safety notes, and ticket confirmations aloud.',
        },
        {
          heading: 'Transparent technology',
          body: 'Payments currently operate in a clearly labelled server-verified sandbox mode for safe testing. Route maps show clearly labelled simulated GPS movement until hardware fleet transponders are connected.',
        },
      ],
    },
    privacy: {
      title: t.nav.privacy,
      sections: [
        {
          heading: 'Data minimization & isolation',
          body: 'Personal contact details (email, phone number, emergency contact) are isolated in a private Firestore subcollection accessible strictly to the account owner and verified administrators.',
        },
        {
          heading: 'No banking credentials stored',
          body: 'BusGo never asks for, collects, or stores UPI PINs, banking passwords, card CVVs, or payment OTPs.',
        },
        {
          heading: 'Language & theme preferences',
          body: 'Selected language, light/dark mode, and larger text accessibility preferences are stored locally in your browser and synced to your profile when signed in.',
        },
      ],
    },
    terms: {
      title: t.nav.terms,
      sections: [
        {
          heading: 'Sandbox payment disclaimer',
          body: 'All checkout transactions in this deployment run through the BusGo Sandbox Gateway. No real money is deducted and issued QR tickets are demonstration passes.',
        },
        {
          heading: 'Cancellation & refunds',
          body: 'Eligible bookings follow the stated cancellation schedule: 80% more than 24 hours before departure, 50% between 12 and 24 hours, and 25% within 12 hours. Refunds remain marked Processing until confirmed by the payment provider.',
        },
        {
          heading: 'Tracking disclosure',
          body: 'Map coordinates shown under Route Tracking are simulated along real highway corridors for demonstration purposes when live vehicle GPS devices are offline.',
        },
      ],
    },
  }[kind];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
        {content.title}
      </h1>
      <div className="space-y-6">
        {content.sections.map((s) => (
          <section key={s.heading} className="pb-6 border-b border-slate-200 dark:border-slate-800 last:border-b-0">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
              {s.heading}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
