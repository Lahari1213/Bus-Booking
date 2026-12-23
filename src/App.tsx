import { useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs } from 'firebase/firestore';
import { auth, db, signOutUser, syncUserProfile, testConnection } from './lib/firebase';
import { fetchBusesCatalog, fetchUserNotifications, markNotificationRead } from './lib/store';
import { INITIAL_BUSES } from './data/catalog';
import { DEFAULT_OFFERS, type BusOffer } from './data/offers';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageWelcome } from './components/LanguageWelcome';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomePage } from './components/HomePage';
import { SearchResults } from './components/SearchResults';
import { SeatSelection } from './components/SeatSelection';
import { PaymentPage } from './components/PaymentPage';
import { TicketView } from './components/TicketView';
import { MyBookings } from './components/MyBookings';
import { TrackingPage } from './components/TrackingPage';
import { SupportPage } from './components/SupportPage';
import { InfoPages } from './components/InfoPages';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import type {
  AppView,
  BookingRecord,
  BusItem,
  LanguageCode,
  NotificationItem,
  PassengerDetail,
  SearchQuery,
  ThemeMode,
  UserProfile,
} from './types';

function defaultDate(): string {
  return new Date().toISOString().split('T')[0];
}

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [langChosen, setLangChosen] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem('busgo_lang'));
    } catch {
      return false;
    }
  });
  const [lang, setLang] = useState<LanguageCode>(() => readStored<LanguageCode>('busgo_lang', 'en'));
  const [theme, setTheme] = useState<ThemeMode>(() => readStored<ThemeMode>('busgo_theme', 'light'));
  const [largeText, setLargeText] = useState<boolean>(() => readStored<boolean>('busgo_large_text', false));
  const [view, setView] = useState<AppView>('home');

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [buses, setBuses] = useState<BusItem[]>(INITIAL_BUSES);
  const [offers, setOffers] = useState<BusOffer[]>(DEFAULT_OFFERS);
  const [searchQuery, setSearchQuery] = useState<SearchQuery>({
    from: '',
    to: '',
    date: defaultDate(),
    passengers: 1,
    preferences: [],
  });
  const [recentSearches, setRecentSearches] = useState<{ from: string; to: string; date: string }[]>(() =>
    readStored('busgo_recent', [])
  );
  const [favouriteRoutes, setFavouriteRoutes] = useState<string[]>(() =>
    readStored('busgo_favs', [])
  );

  const [selectedBus, setSelectedBus] = useState<BusItem | null>(null);
  const [checkoutData, setCheckoutData] = useState<{
    seatNumbers: string[];
    passengers: PassengerDetail[];
    boardingPoint: string;
    droppingPoint: string;
    totalAmount: number;
  } | null>(null);
  const [activeTicket, setActiveTicket] = useState<BookingRecord | null>(() => {
    try {
      const raw = sessionStorage.getItem('busgo_active_ticket');
      return raw ? (JSON.parse(raw) as BookingRecord) : null;
    } catch {
      return null;
    }
  });
  const [trackRouteKey, setTrackRouteKey] = useState('tirupati-bengaluru');

  useEffect(() => {
    if (!activeTicket) return;
    try {
      sessionStorage.setItem('busgo_active_ticket', JSON.stringify(activeTicket));
    } catch {
      // Ignore storage error
    }
  }, [activeTicket]);

  // Sync theme & large text classes to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('busgo_theme', JSON.stringify(theme));
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('text-large', largeText);
    try {
      localStorage.setItem('busgo_large_text', JSON.stringify(largeText));
    } catch {
      // Ignore
    }
  }, [largeText]);

  const handleChangeLang = (next: LanguageCode) => {
    setLang(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem('busgo_lang', JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const refreshBuses = useCallback(async () => {
    const list = await fetchBusesCatalog();
    setBuses(list);
  }, []);

  const refreshNotifications = useCallback(async (uid?: string) => {
    const target = uid || user?.uid;
    if (!target) {
      setNotifications([]);
      return;
    }
    try {
      const items = await fetchUserNotifications(target);
      setNotifications(items);
    } catch {
      // Non-fatal
    }
  }, [user?.uid]);

  // Startup Firestore connectivity check, bus catalog & offers load
  useEffect(() => {
    testConnection();
    refreshBuses();
    getDocs(collection(db, 'offers'))
      .then((snap) => {
        if (!snap.empty) {
          setOffers(
            snap.docs.map((d) => ({
              ...DEFAULT_OFFERS[0],
              ...(d.data() as Partial<BusOffer>),
              id: d.id,
            }))
          );
        }
      })
      .catch(() => {
        // Keep bundled sample offers
      });
  }, [refreshBuses]);

  // Firebase Auth readiness gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setNotifications([]);
        return;
      }
      try {
        const profile = await syncUserProfile(fbUser, lang, theme);
        setUser(profile);
        refreshNotifications(profile.uid);
      } catch (err) {
        console.error('Profile sync error:', err);
        setUser({
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Passenger',
          photoURL: fbUser.photoURL || undefined,
          preferredLang: lang,
          theme,
          role: 'passenger',
          email: fbUser.email || undefined,
          phone: fbUser.phoneNumber || undefined,
        });
      }
    });
    return () => unsub();
    // Subscribe once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigate = (next: AppView) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearch = (q: SearchQuery) => {
    setSearchQuery(q);
    const updated = [{ from: q.from, to: q.to, date: q.date }, ...recentSearches.filter((r) => !(r.from === q.from && r.to === q.to))].slice(0, 5);
    setRecentSearches(updated);
    try {
      localStorage.setItem('busgo_recent', JSON.stringify(updated));
    } catch {
      // Ignore
    }
    navigate('search');
  };

  const handleToggleFavourite = (routeKey: string) => {
    const next = favouriteRoutes.includes(routeKey)
      ? favouriteRoutes.filter((k) => k !== routeKey)
      : [...favouriteRoutes, routeKey];
    setFavouriteRoutes(next);
    try {
      localStorage.setItem('busgo_favs', JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await markNotificationRead(id);
    } catch {
      // Ignore
    }
  };

  if (!langChosen) {
    return (
      <ErrorBoundary>
        <LanguageWelcome
          selectedLang={lang}
          onSelect={handleChangeLang}
          onContinue={() => {
            try {
              localStorage.setItem('busgo_lang', JSON.stringify(lang));
            } catch {
              // Ignore
            }
            setLangChosen(true);
          }}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#f5f0e6] dark:bg-[#081122] text-[#0f1d36] dark:text-slate-100 transition-colors">
        <Navbar
          lang={lang}
          onChangeLang={handleChangeLang}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          largeText={largeText}
          onToggleLargeText={() => setLargeText((v) => !v)}
          view={view}
          onNavigate={navigate}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={async () => {
            await signOutUser();
            setUser(null);
            if (view === 'admin') navigate('home');
          }}
          notifications={notifications}
          onMarkNotifRead={handleMarkNotifRead}
        />

        <main className="flex-1">
          {view === 'home' && (
            <HomePage
              lang={lang}
              searchQuery={searchQuery}
              recentSearches={recentSearches}
              favouriteRoutes={favouriteRoutes}
              offers={offers}
              buses={buses}
              onToggleFavourite={handleToggleFavourite}
              onSearch={handleSearch}
              onNavigate={navigate}
            />
          )}

          {view === 'search' && (
            <SearchResults
              lang={lang}
              searchQuery={searchQuery}
              buses={buses}
              offers={offers}
              onBack={() => navigate('home')}
              onSelectBus={(bus) => {
                setSelectedBus(bus);
                navigate('seats');
              }}
            />
          )}

          {view === 'seats' &&
            (selectedBus ? (
              <SeatSelection
                lang={lang}
                bus={selectedBus}
                searchQuery={searchQuery}
                defaultName={user?.displayName || ''}
                defaultPhone={user?.phone || ''}
                onBack={() => navigate('search')}
                onContinueToPayment={(payload) => {
                  setCheckoutData(payload);
                  navigate('checkout');
                }}
              />
            ) : (
              <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
                <h2 className="font-display font-bold text-xl text-[#0e1c36] dark:text-white">
                  Please select a bus first
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="px-5 py-2.5 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold"
                >
                  Search Buses
                </button>
              </div>
            ))}

          {view === 'checkout' &&
            (selectedBus && checkoutData ? (
              <PaymentPage
                lang={lang}
                user={user}
                bus={selectedBus}
                searchQuery={searchQuery}
                seatNumbers={checkoutData.seatNumbers}
                passengers={checkoutData.passengers}
                boardingPoint={checkoutData.boardingPoint}
                droppingPoint={checkoutData.droppingPoint}
                totalAmount={checkoutData.totalAmount}
                onBack={() => navigate('seats')}
                onRequireAuth={() => setAuthModalOpen(true)}
                onBookingConfirmed={(booking) => {
                  setActiveTicket(booking);
                  try {
                    sessionStorage.setItem('busgo_active_ticket', JSON.stringify(booking));
                  } catch {
                    // Ignore
                  }
                  setView('ticket');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                  refreshNotifications().catch(() => {});
                }}
              />
            ) : (
              <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
                <h2 className="font-display font-bold text-xl text-[#0e1c36] dark:text-white">
                  Checkout session expired
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="px-5 py-2.5 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold"
                >
                  Search Buses
                </button>
              </div>
            ))}

          {view === 'ticket' &&
            (activeTicket ? (
              <TicketView
                lang={lang}
                booking={activeTicket}
                onTrackBus={(rk) => {
                  setTrackRouteKey(rk);
                  navigate('track');
                }}
                onViewBookings={() => navigate('bookings')}
              />
            ) : (
              <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
                <h2 className="font-display font-bold text-xl text-[#0e1c36] dark:text-white">
                  No active ticket selected
                </h2>
                <p className="text-sm text-[#5b687f] dark:text-slate-400">
                  Open My Bookings to view and download your confirmed demo tickets.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('bookings')}
                    className="px-5 py-2.5 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold"
                  >
                    My Bookings
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className="px-5 py-2.5 rounded-xl border border-[#dcd2bf] dark:border-[#223252] text-sm font-semibold"
                  >
                    Back to Home
                  </button>
                </div>
              </div>
            ))}

          {view === 'bookings' && (
            <MyBookings
              lang={lang}
              user={user}
              onSignIn={() => setAuthModalOpen(true)}
              onFindBus={() => navigate('home')}
              onViewTicket={(bk) => {
                setActiveTicket(bk);
                navigate('ticket');
              }}
              onTrackBus={(rk) => {
                setTrackRouteKey(rk);
                navigate('track');
              }}
              onRefreshNotifications={() => refreshNotifications()}
            />
          )}

          {view === 'track' && <TrackingPage lang={lang} initialRouteKey={trackRouteKey} />}

          {view === 'support' && (
            <SupportPage
              lang={lang}
              user={user}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          )}

          {view === 'about' && <InfoPages lang={lang} kind="about" />}
          {view === 'privacy' && <InfoPages lang={lang} kind="privacy" />}
          {view === 'terms' && <InfoPages lang={lang} kind="terms" />}

          {view === 'admin' && (
            <AdminDashboard
              lang={lang}
              user={user}
              buses={buses}
              onRefreshBuses={refreshBuses}
              onSignIn={() => setAuthModalOpen(true)}
            />
          )}
        </main>

        <Footer lang={lang} onNavigate={navigate} />

        <MobileBottomNav lang={lang} view={view} onNavigate={navigate} />

        <AuthModal
          open={authModalOpen}
          lang={lang}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={() => refreshNotifications()}
        />
      </div>
    </ErrorBoundary>
  );
}
