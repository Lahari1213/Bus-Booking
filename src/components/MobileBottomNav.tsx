import { Home, Search, MapPin, Ticket, HelpCircle } from 'lucide-react';
import type { AppView, LanguageCode } from '../types';
import { getDict } from '../i18n';

const HOME_LABELS: Record<LanguageCode, string> = {
  en: 'Home',
  te: 'హోమ్',
  hi: 'होम',
  ta: 'முகப்பு',
  kn: 'ಮುಖಪುಟ',
  ml: 'ഹോം',
};

interface MobileBottomNavProps {
  lang: LanguageCode;
  view: AppView;
  onNavigate: (view: AppView) => void;
}

export function MobileBottomNav({ lang, view, onNavigate }: MobileBottomNavProps) {
  const t = getDict(lang);

  // Hide on seat selection / checkout where sticky summary footer owns the bottom bar
  if (view === 'seats' || view === 'checkout') return null;

  const items: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: HOME_LABELS[lang], icon: <Home className="w-5 h-5" /> },
    { id: 'search', label: t.nav.search, icon: <Search className="w-5 h-5" /> },
    { id: 'track', label: t.nav.track, icon: <MapPin className="w-5 h-5" /> },
    { id: 'bookings', label: t.nav.bookings, icon: <Ticket className="w-5 h-5" /> },
    { id: 'support', label: t.nav.support, icon: <HelpCircle className="w-5 h-5" /> },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#fbf7ef]/95 dark:bg-[#081122]/95 backdrop-blur border-t border-[#dcd2bf] dark:border-[#223252] grid grid-cols-5 h-16 px-1"
    >
      {items.map((item) => {
        const active = view === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors min-h-[44px] ${
              active
                ? 'text-[#1b5ff5] dark:text-blue-400'
                : 'text-[#5b687f] dark:text-slate-400'
            }`}
          >
            {item.icon}
            <span className="truncate max-w-[64px]">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
