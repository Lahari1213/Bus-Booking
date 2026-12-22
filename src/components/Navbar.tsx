import { useState, useRef, useEffect } from 'react';
import { Globe, Sun, Moon, Bell, User as UserIcon, Type, Menu, X } from 'lucide-react';
import type { AppView, LanguageCode, NotificationItem, ThemeMode, UserProfile } from '../types';
import { LANGUAGE_LIST, getDict } from '../i18n';

interface NavbarProps {
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  view: AppView;
  onNavigate: (view: AppView) => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  notifications: NotificationItem[];
  onMarkNotifRead: (id: string) => void;
}

export function Navbar({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  largeText,
  onToggleLargeText,
  view,
  onNavigate,
  user,
  onOpenAuth,
  onSignOut,
  notifications,
  onMarkNotifRead,
}: NavbarProps) {
  const t = getDict(lang);
  const [langOpen, setLangOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const closeAll = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setLangOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', closeAll);
    return () => document.removeEventListener('mousedown', closeAll);
  }, []);

  const HOME_LABELS: Record<LanguageCode, string> = {
    en: 'Home',
    te: 'హోమ్',
    hi: 'होम',
    ta: 'முகப்பு',
    kn: 'ಮುಖಪುಟ',
    ml: 'ഹോം',
  };

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: HOME_LABELS[lang] },
    { id: 'search', label: t.nav.search },
    { id: 'track', label: t.nav.track },
    { id: 'bookings', label: t.nav.bookings },
    { id: 'support', label: t.nav.support },
  ];
  if (user?.role === 'admin') {
    navItems.push({ id: 'admin', label: t.nav.admin });
  }

  return (
    <header
      ref={navRef}
      className="no-print sticky top-0 z-40 bg-[#fbf7ef]/95 dark:bg-[#081122]/95 backdrop-blur border-b border-[#dcd2bf] dark:border-[#223252]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Brand Zone */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display font-extrabold text-xl tracking-tight text-[#0e1c36] dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          <span className="inline-flex w-8 h-8 rounded-lg bg-[#1b5ff5] text-white items-center justify-center text-sm font-bold shadow-xs">
            B
          </span>
          <span>BusGo</span>
        </button>

        {/* Primary Nav Zone */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const active =
              view === item.id ||
              (item.id === 'search' && ['seats', 'checkout'].includes(view));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'border-[#1b5ff5] text-[#1b5ff5] dark:border-blue-400 dark:text-blue-400 font-semibold'
                    : 'border-transparent text-[#46546d] dark:text-slate-300 hover:text-[#0e1c36] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Controls & Primary Action Zone */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setLangOpen((v) => !v);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
              className="h-9 px-2.5 rounded-lg border border-[#dcd2bf] dark:border-[#223252] bg-[#f3ede0] dark:bg-[#0f1a30] hover:bg-[#e9e1d1] dark:hover:bg-[#162440] text-[#0e1c36] dark:text-slate-200 inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
              aria-label={t.nav.language}
            >
              <Globe className="w-4 h-4 text-[#1b5ff5] dark:text-blue-400" />
              <span className="hidden sm:inline">{getDict(lang).nativeName}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#0f1a30] border border-[#dcd2bf] dark:border-[#223252] rounded-xl shadow-lg py-1.5 z-50">
                {LANGUAGE_LIST.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      onChangeLang(item.code);
                      setLangOpen(false);
                    }}
                    className={`w-full px-3.5 py-2 text-left text-sm flex items-center justify-between hover:bg-[#ebe3d3] dark:hover:bg-[#162440] ${
                      lang === item.code
                        ? 'text-[#1b5ff5] dark:text-blue-400 font-semibold'
                        : 'text-[#0e1c36] dark:text-slate-200'
                    }`}
                  >
                    <span>{item.nativeName}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{item.englishName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Larger Text Accessibility Toggle */}
          <button
            type="button"
            onClick={onToggleLargeText}
            className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              largeText
                ? 'border-[#1b5ff5] bg-blue-50 text-[#1b5ff5] dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-[#dcd2bf] dark:border-[#223252] bg-[#f3ede0] dark:bg-[#0f1a30] text-[#273652] dark:text-slate-300 hover:bg-[#e9e1d1] dark:hover:bg-[#162440]'
            }`}
            title={largeText ? t.nav.normalText : t.nav.largerText}
            aria-label={largeText ? t.nav.normalText : t.nav.largerText}
          >
            <Type className="w-4 h-4" />
          </button>

          {/* Clearly Visible Sun/Moon Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="h-9 px-2.5 sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#c9a96e]/60 dark:border-[#223252] bg-[#efe5d0] dark:bg-[#13203b] text-[#0e1c36] dark:text-amber-300 hover:bg-[#e6d8bc] dark:hover:bg-[#1a2b4e] transition-colors text-xs font-semibold whitespace-nowrap"
            title={theme === 'dark' ? t.nav.lightMode : t.nav.darkMode}
            aria-label={theme === 'dark' ? t.nav.lightMode : t.nav.darkMode}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span className="hidden lg:inline">{t.nav.lightMode}</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#0e1c36]" />
                <span className="hidden lg:inline">{t.nav.darkMode}</span>
              </>
            )}
          </button>

          {/* Notifications (when signed in) */}
          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setLangOpen(false);
                  setProfileOpen(false);
                }}
                className="relative h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t.nav.notifications}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-blue-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-3 z-50">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
                    {t.notifications.title}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                      {t.notifications.empty}
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => onMarkNotifRead(n.id)}
                          className={`w-full text-left py-2.5 px-2 rounded hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            !n.read ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{n.message}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Account / Sign In */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setLangOpen(false);
                  setNotifOpen(false);
                }}
                className="h-9 pl-1.5 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-blue-700 text-white inline-flex items-center justify-center">
                    <UserIcon className="w-3.5 h-3.5" />
                  </span>
                )}
                <span className="max-w-[96px] truncate hidden sm:inline">{user.displayName}</span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-3 z-50">
                  <div className="pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {user.displayName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {user.email || user.phone || (user.role === 'admin' ? t.auth.adminRole : t.auth.passengerRole)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('bookings');
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {t.nav.bookings}
                  </button>
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('admin');
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {t.nav.admin}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onSignOut();
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 mt-1"
                  >
                    {t.nav.signOut}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {t.nav.signIn}
            </button>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            aria-label="Menu"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMenuOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                view === item.id
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
