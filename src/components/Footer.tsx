import type { AppView, LanguageCode } from '../types';
import { getDict } from '../i18n';

interface FooterProps {
  lang: LanguageCode;
  onNavigate: (view: AppView) => void;
}

export function Footer({ lang, onNavigate }: FooterProps) {
  const t = getDict(lang);

  return (
    <footer className="no-print border-t border-[#dcd2bf] dark:border-[#223252] bg-[#ebe3d3] dark:bg-[#060d1b] mt-16 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
            BusGo
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            {t.home.heroSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
          <button type="button" onClick={() => onNavigate('home')} className="hover:text-slate-900 dark:hover:text-white">
            {t.nav.search}
          </button>
          <button type="button" onClick={() => onNavigate('track')} className="hover:text-slate-900 dark:hover:text-white">
            {t.nav.track}
          </button>
          <button type="button" onClick={() => onNavigate('support')} className="hover:text-slate-900 dark:hover:text-white">
            {t.nav.support}
          </button>
          <button type="button" onClick={() => onNavigate('about')} className="hover:text-slate-900 dark:hover:text-white">
            {t.nav.about}
          </button>
          <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-slate-900 dark:hover:text-white">
            {t.nav.privacy}
          </button>
          <button type="button" onClick={() => onNavigate('terms')} className="hover:text-slate-900 dark:hover:text-white">
            {t.nav.terms}
          </button>
        </div>
      </div>
      <div className="border-t border-slate-100 dark:border-slate-900 py-4 px-4 sm:px-6 text-center text-xs text-slate-500 dark:text-slate-500">
        © 2026 BusGo – Smart Bus Booking System · Payments run in sandbox test mode · Route tracking shows clearly labelled simulated GPS demo data
      </div>
    </footer>
  );
}
