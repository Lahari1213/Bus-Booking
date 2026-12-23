import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Globe,
  Headphones,
  Heart,
  Lock,
  MapPin,
  Mic,
  Minus,
  Navigation,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { CITIES, POPULAR_ROUTES, cityLabel } from '../data/catalog';
import { OPERATOR_BRANDS } from '../data/branding';
import { BUSGO_IMAGES } from '../data/images';
import { DEFAULT_OFFERS, daysUntilExpiryIST, isOfferActiveToday, type BusOffer } from '../data/offers';
import { getDict } from '../i18n';
import type { AppView, BusItem, LanguageCode, SearchQuery, TravelPreference } from '../types';
import { parseRouteFromSpeech, speakText } from '../utils/voice';
import { BusBrandLogo, BusLiveryView } from './BusBrandVisual';
import { VoiceAssistant } from './VoiceAssistant';

interface HomePageProps {
  lang: LanguageCode;
  searchQuery: SearchQuery;
  recentSearches: { from: string; to: string; date: string }[];
  favouriteRoutes: string[];
  offers?: BusOffer[];
  buses?: BusItem[];
  onToggleFavourite: (routeKey: string) => void;
  onSearch: (query: SearchQuery) => void;
  onNavigate?: (view: AppView) => void;
}

const POPULAR_CITIES = ['Tirupati', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kadapa', 'Vijayawada', 'Mysuru', 'Kochi'];

const DESTINATION_CARDS = [
  { city: 'Tirupati', image: BUSGO_IMAGES.tirupati, fromFallback: 'Bengaluru', starting: 420 },
  { city: 'Bengaluru', image: BUSGO_IMAGES.bengaluru, fromFallback: 'Tirupati', starting: 420 },
  { city: 'Hyderabad', image: BUSGO_IMAGES.hyderabad, fromFallback: 'Bengaluru', starting: 950 },
  { city: 'Chennai', image: BUSGO_IMAGES.chennai, fromFallback: 'Tirupati', starting: 390 },
];

const PREFERENCE_CHIPS: { id: TravelPreference; label: string }[] = [
  { id: 'ac', label: 'AC Buses' },
  { id: 'sleeper', label: 'Sleeper Buses' },
  { id: 'seater', label: 'Seater Buses' },
  { id: 'luxury', label: 'Luxury Buses' },
  { id: 'women-friendly', label: 'Women-Friendly Buses' },
];

const SAMPLE_REVIEWS = [
  {
    name: 'Ramesh K.',
    route: 'Tirupati → Bengaluru',
    rating: 5,
    quote: 'Spoke the route in Telugu and booked two window seats in under a minute. PDF ticket QR scanned cleanly at boarding.',
  },
  {
    name: 'Priya S.',
    route: 'Kadapa → Chennai',
    rating: 5,
    quote: 'Clear boarding map and operator bus photo preview made it easy to pick the right overnight sleeper for my family.',
  },
  {
    name: 'Arvind M.',
    route: 'Hyderabad → Vijayawada',
    rating: 4,
    quote: 'Date strip and quick AC filter saved time on mobile. Warm light theme is easy on the eyes even outdoors.',
  },
];

function formatLocalIsoDate(dateObj: Date): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDiscountBadge(offer: BusOffer): string {
  if (offer.discountType === 'flat') return `₹${offer.discountValue} OFF`;
  return `${offer.discountValue}% OFF`;
}

export function HomePage({
  lang,
  searchQuery,
  recentSearches,
  favouriteRoutes,
  offers = DEFAULT_OFFERS,
  buses = [],
  onToggleFavourite,
  onSearch,
  onNavigate,
}: HomePageProps) {
  const t = getDict(lang);
  const [from, setFrom] = useState(searchQuery.from || '');
  const [to, setTo] = useState(searchQuery.to || '');
  const [date, setDate] = useState(searchQuery.date || formatLocalIsoDate(new Date()));
  const [passengers, setPassengers] = useState(searchQuery.passengers || 1);
  const [preferences, setPreferences] = useState<TravelPreference[]>(searchQuery.preferences || []);
  const [error, setError] = useState<string | null>(null);

  const [openDropdown, setOpenDropdown] = useState<'from' | 'to' | null>(null);
  const [cityQuery, setCityQuery] = useState('');
  const [swapSpin, setSwapSpin] = useState(false);

  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [promoClosed, setPromoClosed] = useState(false);
  const [promoIndex, setPromoIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const fromWrapperRef = useRef<HTMLDivElement>(null);
  const toWrapperRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const activeOffers = useMemo(() => offers.filter((o) => isOfferActiveToday(o)), [offers]);
  const todayIso = useMemo(() => formatLocalIsoDate(new Date()), []);

  // Build 14-day horizontal date selector starting from today (past dates disabled)
  const dateOptions = useMemo(() => {
    const out: { iso: string; dayShort: string; dayNum: string; monthShort: string; tag?: string }[] = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    for (let i = 0; i < 14; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      out.push({
        iso: formatLocalIsoDate(d),
        dayShort: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        dayNum: String(d.getDate()).padStart(2, '0'),
        monthShort: d.toLocaleDateString('en-IN', { month: 'short' }),
        tag: i === 0 ? t.common.today : i === 1 ? t.common.tomorrow : undefined,
      });
    }
    return out;
  }, [t.common.today, t.common.tomorrow]);

  const featuredOperators = useMemo(() => Object.values(OPERATOR_BRANDS).slice(0, 6), []);

  // Auto-advance top festive promotional banner every 6 seconds
  useEffect(() => {
    if (promoClosed || activeOffers.length <= 1) return;
    const id = window.setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % activeOffers.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [promoClosed, activeOffers.length]);

  // Close searchable city dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        openDropdown === 'from' &&
        fromWrapperRef.current &&
        !fromWrapperRef.current.contains(target)
      ) {
        setOpenDropdown(null);
      }
      if (
        openDropdown === 'to' &&
        toWrapperRef.current &&
        !toWrapperRef.current.contains(target)
      ) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [openDropdown]);

  const currentPromo = activeOffers.length > 0 ? activeOffers[promoIndex % activeOffers.length] : null;

  const handleCopyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const togglePreference = (pref: TravelPreference) => {
    setPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  };

  const handleOpenDropdown = (field: 'from' | 'to') => {
    if (openDropdown === field) {
      setOpenDropdown(null);
      return;
    }
    setCityQuery('');
    setOpenDropdown(field);
  };

  const handleSelectCity = (field: 'from' | 'to', city: string) => {
    if (field === 'from' && city === to) {
      setError(t.common.sameCityError);
      return;
    }
    if (field === 'to' && city === from) {
      setError(t.common.sameCityError);
      return;
    }
    if (field === 'from') setFrom(city);
    else setTo(city);
    setError(null);
    setOpenDropdown(null);
    setCityQuery('');
  };

  const handleSwap = () => {
    setSwapSpin((v) => !v);
    setFrom(to);
    setTo(from);
    setError(null);
  };

  const filteredCities = (excludeCity: string) => {
    const q = cityQuery.trim().toLowerCase();
    return CITIES.filter((c) => {
      if (c === excludeCity) return false;
      if (!q) return true;
      return c.toLowerCase().includes(q) || cityLabel(c, lang).toLowerCase().includes(q);
    });
  };

  const applyParsedRoute = (text: string) => {
    const parsed = parseRouteFromSpeech(text);
    if (parsed.from && parsed.to && parsed.from !== parsed.to) {
      setFrom(parsed.from);
      setTo(parsed.to);
      setError(null);
      const confirmation = `${t.home.voiceRecognized}: ${cityLabel(parsed.from, lang)} → ${cityLabel(parsed.to, lang)}`;
      setVoiceFeedback(confirmation);
      speakText(confirmation, lang);
    } else if (parsed.from && !parsed.to) {
      setFrom(parsed.from);
      setVoiceFeedback(`${t.home.voiceRecognized}: ${cityLabel(parsed.from, lang)}. Please select your destination city.`);
    } else if (parsed.to && !parsed.from) {
      setTo(parsed.to);
      setVoiceFeedback(`${t.home.voiceRecognized}: ${cityLabel(parsed.to, lang)}. Please select your departure city.`);
    } else {
      setVoiceFeedback('No matching cities found. Tap Speak Route or try "Kadapa to Chennai".');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to) {
      setError('Please select both Leaving From and Going To cities.');
      return;
    }
    if (from === to) {
      setError(t.common.sameCityError);
      return;
    }
    setError(null);
    onSearch({ from, to, date, passengers, preferences });
  };

  const handleOperatorClick = (operatorName: string) => {
    const match = buses.find((b) => b.active && b.operatorName === operatorName);
    if (match) {
      onSearch({ from: match.fromCity, to: match.toCity, date, passengers, preferences });
    } else {
      onSearch({ from: from || 'Tirupati', to: to || 'Bengaluru', date, passengers, preferences });
    }
  };

  const renderCityDropdown = (field: 'from' | 'to') => {
    const excluded = field === 'from' ? to : from;
    const list = filteredCities(excluded);
    const recentCityNames = Array.from(
      new Set(
        recentSearches
          .map((r) => (field === 'from' ? r.from : r.to))
          .filter((c) => c && c !== excluded)
      )
    ).slice(0, 4);

    return (
      <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-2xl border border-[#d6cbb5] dark:border-[#24385c] bg-[#fbf7ef] dark:bg-[#0d1b34] shadow-2xl overflow-hidden">
        <div className="p-2.5 border-b border-[#e5dcc9] dark:border-[#1c2f52]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder={`Search ${field === 'from' ? 'origin' : 'destination'} city...`}
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#d6cbb5] dark:border-[#28406b] bg-[#f5f0e6] dark:bg-[#081326] text-sm text-[#0f1d36] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b5ff5]"
            />
          </div>
        </div>
        <div className="max-h-64 overflow-y-auto p-2 space-y-2">
          {!cityQuery.trim() && recentCityNames.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5b687f] dark:text-slate-400">
                Recent
              </div>
              <div className="space-y-0.5">
                {recentCityNames.map((city) => (
                  <button
                    key={`recent-${city}`}
                    type="button"
                    onClick={() => handleSelectCity(field, city)}
                    className="w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2.5 hover:bg-[#ebe3d3] dark:hover:bg-[#16294a] text-[#0f1d36] dark:text-slate-100 transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#1b5ff5] dark:text-blue-400 shrink-0" />
                    <span className="font-medium">{cityLabel(city, lang)}</span>
                    <span className="text-xs text-[#64748b] dark:text-slate-400 ml-auto">{city}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!cityQuery.trim() && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5b687f] dark:text-slate-400">
                Popular Cities
              </div>
              <div className="flex flex-wrap gap-1.5 px-2 pb-1">
                {POPULAR_CITIES.filter((c) => c !== excluded).map((city) => (
                  <button
                    key={`pop-${city}`}
                    type="button"
                    onClick={() => handleSelectCity(field, city)}
                    className="px-2.5 py-1 rounded-lg border border-[#d6cbb5] dark:border-[#24385c] bg-[#f5f0e6] dark:bg-[#081326] hover:border-[#1b5ff5] text-xs font-medium text-[#0f1d36] dark:text-slate-200 transition-colors"
                  >
                    {cityLabel(city, lang)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5b687f] dark:text-slate-400">
              All Cities
            </div>
            {list.length === 0 ? (
              <div className="px-3 py-4 text-xs text-center text-[#64748b] dark:text-slate-400">
                No matching cities found.
              </div>
            ) : (
              <div className="space-y-0.5">
                {list.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleSelectCity(field, city)}
                    className="w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2.5 hover:bg-[#ebe3d3] dark:hover:bg-[#16294a] text-[#0f1d36] dark:text-slate-100 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#5b687f] dark:text-slate-400 shrink-0" />
                    <span className="font-medium">{cityLabel(city, lang)}</span>
                    <span className="text-xs text-[#64748b] dark:text-slate-400 ml-auto">{city}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Hero Banner with Vertical Search Card */}
      <section className="relative bg-[#071124] text-white overflow-x-clip">
        {!brokenImages.hero && (
          <img
            src={BUSGO_IMAGES.heroCoach}
            alt="Modern BusGo intercity luxury coach on expressway"
            referrerPolicy="no-referrer"
            onError={() => setBrokenImages((prev) => ({ ...prev, hero: true }))}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-40"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#071124]/85 via-[#091731]/80 to-[#071124]/95" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Copy & Brand Messaging */}
            <div className="lg:col-span-6 lg:pt-8 space-y-5">
              <h1 className="font-display font-extrabold text-[clamp(2.1rem,4.5vw,3.5rem)] leading-[1.08] tracking-tight headline-balance">
                Your Journey, Your Way.
              </h1>
              <p className="text-base sm:text-lg text-slate-200 max-w-lg leading-relaxed">
                Discover, compare and book your bus journeys with ease across 6 Indian languages with voice-assisted route search.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-sm text-slate-200">
                <button
                  type="button"
                  onClick={() => speakText(`${t.home.heroTitle}. ${t.home.heroSubtitle}`, lang)}
                  className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-medium underline underline-offset-4"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{t.common.readAloud}</span>
                </button>
                <span className="text-slate-400">·</span>
                <span className="text-xs sm:text-sm text-slate-300">
                  Instant PDF ticket with QR & verified backend checkout
                </span>
              </div>
              <div className="hidden lg:grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg">
                <div>
                  <div className="font-display font-bold text-xl text-white tabular-nums">18+</div>
                  <div className="text-xs text-slate-300">Cities Connected</div>
                </div>
                <div>
                  <div className="font-display font-bold text-xl text-white tabular-nums">6</div>
                  <div className="text-xs text-slate-300">Indian Languages</div>
                </div>
                <div>
                  <div className="font-display font-bold text-xl text-white tabular-nums">9</div>
                  <div className="text-xs text-slate-300">Branded Coaches</div>
                </div>
              </div>
            </div>

            {/* Right Column: Compact Festive Promo Banner + AbhiBus-Inspired Vertical Search Card */}
            <div className="lg:col-span-6 w-full max-w-xl mx-auto lg:ml-auto lg:mr-0 space-y-3.5">
              {/* Compact Sliding Festive Promotional Banner Above Search Card */}
              {!promoClosed && currentPromo && (
                <div
                  className="rounded-2xl border border-white/15 p-3.5 sm:p-4 text-white shadow-lg relative overflow-hidden transition-all"
                  style={{
                    background: `linear-gradient(125deg, ${currentPromo.accentFrom} 0%, ${currentPromo.accentTo} 100%)`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="text-amber-300 uppercase tracking-wider">
                          {currentPromo.festivalName || (currentPromo.scope === 'route' ? 'Route Offer' : 'Operator Deal')}
                        </span>
                        <span className="text-white/70">·</span>
                        <span className="text-emerald-200 font-mono tabular-nums">
                          {formatDiscountBadge(currentPromo)}
                        </span>
                        <span className="text-white/60 text-[10px]">(Sample)</span>
                      </div>
                      <div className="font-display font-bold text-sm sm:text-base leading-snug truncate">
                        {currentPromo.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="font-mono text-xs font-bold tracking-wider bg-black/25 border border-white/20 px-2.5 py-0.5 rounded-md">
                          {currentPromo.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCoupon(currentPromo.code)}
                          className="h-7 px-2.5 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          {copiedCode === currentPromo.code ? (
                            <Check className="w-3 h-3 text-emerald-300" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedCode === currentPromo.code ? 'Copied' : 'Copy'}</span>
                        </button>
                        <span className="text-[11px] text-slate-200/90 tabular-nums">
                          Exp: {currentPromo.endDate} ({daysUntilExpiryIST(currentPromo.endDate)}d left)
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPromoClosed(true)}
                      aria-label="Close promotional banner"
                      className="h-7 w-7 rounded-full bg-black/25 hover:bg-black/40 inline-flex items-center justify-center text-white/80 hover:text-white shrink-0 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {activeOffers.length > 1 && (
                    <div className="mt-2.5 pt-2 border-t border-white/15 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {activeOffers.map((o, idx) => (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => setPromoIndex(idx)}
                            aria-label={`Show offer ${idx + 1}`}
                            className={`h-1.5 rounded-full transition-all ${
                              idx === promoIndex % activeOffers.length
                                ? 'w-5 bg-white'
                                : 'w-1.5 bg-white/40 hover:bg-white/70'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setPromoIndex((prev) => (prev - 1 + activeOffers.length) % activeOffers.length)
                          }
                          className="h-6 w-6 rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center"
                          aria-label="Previous offer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPromoIndex((prev) => (prev + 1) % activeOffers.length)}
                          className="h-6 w-6 rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center"
                          aria-label="Next offer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Vertical AbhiBus-Inspired Search Card */}
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-[#223659] bg-[#0d1b34]/95 backdrop-blur-md text-slate-100 p-4 sm:p-6 shadow-2xl space-y-4"
              >
                {/* Vertical Leaving From + Swap + Going To Stack */}
                <div className="relative space-y-2.5">
                  {/* Leaving From */}
                  <div ref={fromWrapperRef} className="relative">
                    <button
                      type="button"
                      onClick={() => handleOpenDropdown('from')}
                      className={`w-full min-h-[58px] pl-4 pr-14 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                        openDropdown === 'from'
                          ? 'border-[#1b5ff5] bg-[#122447] ring-2 ring-[#1b5ff5]/30'
                          : 'border-[#253a61] bg-[#09152b] hover:border-[#3b5b94]'
                      }`}
                    >
                      <MapPin className="w-5 h-5 text-[#4f8cff] shrink-0" />
                      <div className="min-w-0 flex-1">
                        {from ? (
                          <>
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                              Leaving From
                            </div>
                            <div className="text-base font-display font-bold text-white truncate">
                              {cityLabel(from, lang)}
                              {cityLabel(from, lang) !== from && (
                                <span className="ml-1.5 text-xs font-normal text-slate-400">({from})</span>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="text-base font-medium text-slate-400">Leaving From</div>
                        )}
                      </div>
                    </button>
                    {openDropdown === 'from' && renderCityDropdown('from')}
                  </div>

                  {/* Circular Animated Swap Button */}
                  <button
                    type="button"
                    onClick={handleSwap}
                    aria-label="Swap departure and destination cities"
                    title="Swap cities"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full border-2 border-[#0d1b34] bg-[#1b5ff5] hover:bg-[#144ad0] text-white shadow-lg inline-flex items-center justify-center transition-colors"
                  >
                    <ArrowUpDown
                      className={`w-4 h-4 transition-transform duration-300 ${swapSpin ? 'rotate-180' : 'rotate-0'}`}
                    />
                  </button>

                  {/* Going To */}
                  <div ref={toWrapperRef} className="relative">
                    <button
                      type="button"
                      onClick={() => handleOpenDropdown('to')}
                      className={`w-full min-h-[58px] pl-4 pr-14 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                        openDropdown === 'to'
                          ? 'border-[#1b5ff5] bg-[#122447] ring-2 ring-[#1b5ff5]/30'
                          : 'border-[#253a61] bg-[#09152b] hover:border-[#3b5b94]'
                      }`}
                    >
                      <Navigation className="w-5 h-5 text-emerald-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        {to ? (
                          <>
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                              Going To
                            </div>
                            <div className="text-base font-display font-bold text-white truncate">
                              {cityLabel(to, lang)}
                              {cityLabel(to, lang) !== to && (
                                <span className="ml-1.5 text-xs font-normal text-slate-400">({to})</span>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="text-base font-medium text-slate-400">Going To</div>
                        )}
                      </div>
                    </button>
                    {openDropdown === 'to' && renderCityDropdown('to')}
                  </div>
                </div>

                {/* Horizontally Scrollable Journey Date Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300">
                      <Calendar className="w-3.5 h-3.5 text-[#4f8cff]" />
                      <span>{t.home.date}</span>
                    </div>
                    <div className="relative">
                      <input
                        ref={dateInputRef}
                        type="date"
                        value={date}
                        min={todayIso}
                        onChange={(e) => {
                          if (e.target.value && e.target.value >= todayIso) setDate(e.target.value);
                        }}
                        aria-label="Pick journey date from calendar"
                        className="h-7 px-2 rounded-lg border border-[#2a426e] bg-[#09152b] text-[11px] text-slate-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1b5ff5]"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {dateOptions.map((opt) => {
                      const active = date === opt.iso;
                      return (
                        <button
                          key={opt.iso}
                          type="button"
                          onClick={() => setDate(opt.iso)}
                          className={`shrink-0 min-w-[66px] px-2.5 py-2 rounded-xl border text-center transition-colors ${
                            active
                              ? 'border-[#1b5ff5] bg-[#1b5ff5] text-white shadow-md'
                              : 'border-[#253a61] bg-[#09152b] text-slate-200 hover:border-[#4f8cff]'
                          }`}
                        >
                          <div className={`text-[10px] font-semibold uppercase ${active ? 'text-blue-100' : opt.tag ? 'text-amber-300' : 'text-slate-400'}`}>
                            {opt.tag || opt.dayShort}
                          </div>
                          <div className="font-mono font-bold text-sm tabular-nums leading-tight mt-0.5">
                            {opt.dayNum}
                          </div>
                          <div className={`text-[10px] ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                            {opt.monthShort}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Passengers Stepper */}
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[#253a61] bg-[#09152b]">
                  <div className="inline-flex items-center gap-2 text-sm text-slate-200">
                    <Users className="w-4 h-4 text-[#4f8cff]" />
                    <span className="font-medium">{t.home.passengers}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                      disabled={passengers <= 1}
                      aria-label="Decrease passengers"
                      className="h-8 w-8 rounded-lg border border-[#2a426e] bg-[#0d1b34] hover:bg-[#172b52] disabled:opacity-40 inline-flex items-center justify-center transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center font-mono font-bold text-base tabular-nums">
                      {passengers}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.min(6, p + 1))}
                      disabled={passengers >= 6}
                      aria-label="Increase passengers"
                      className="h-8 w-8 rounded-lg border border-[#2a426e] bg-[#0d1b34] hover:bg-[#172b52] disabled:opacity-40 inline-flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quick Travel Preference Chips */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Quick Preferences (Optional)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PREFERENCE_CHIPS.map((chip) => {
                      const active = preferences.includes(chip.id);
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => togglePreference(chip.id)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                            active
                              ? 'border-[#1b5ff5] bg-[#1b5ff5]/20 text-sky-200'
                              : 'border-[#253a61] bg-[#09152b] text-slate-300 hover:border-[#4f8cff]'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <p className="text-xs sm:text-sm font-medium text-red-300 bg-red-950/50 border border-red-800/70 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                {/* Full-Width Primary Search Buses Button */}
                <button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
                >
                  <Search className="w-4 h-4" />
                  <span>{t.home.searchBuses}</span>
                </button>

                {/* Speak Route Voice Assistant Row */}
                <div className="pt-3 border-t border-[#1d2f4f] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVoiceModalOpen(true)}
                    className="h-10 px-4 rounded-xl border border-[#2f4d85] bg-[#132547] hover:bg-[#1a3361] text-sky-200 font-semibold text-xs inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
                  >
                    <Mic className="w-4 h-4" />
                    <span>{t.home.voiceSearch}</span>
                  </button>
                  <div className="flex-1 flex gap-1.5">
                    <input
                      type="text"
                      value={voiceText}
                      onChange={(e) => setVoiceText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyParsedRoute(voiceText);
                        }
                      }}
                      placeholder={t.home.voicePlaceholder}
                      className="flex-1 h-10 px-3 rounded-xl border border-[#253a61] bg-[#09152b] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1b5ff5]"
                    />
                    <button
                      type="button"
                      onClick={() => applyParsedRoute(voiceText)}
                      className="h-10 px-3 rounded-xl border border-[#253a61] bg-[#09152b] hover:bg-[#16294a] text-xs font-medium text-slate-200 whitespace-nowrap"
                    >
                      {t.common.confirm}
                    </button>
                  </div>
                </div>
                {voiceFeedback && (
                  <p className="text-xs font-medium text-sky-300">{voiceFeedback}</p>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14">
        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-4 h-4 text-[#5b687f] dark:text-slate-400" />
              <h2 className="font-display font-bold text-lg text-[#0e1c36] dark:text-white">
                {t.home.recentSearches}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {recentSearches.map((item, idx) => (
                <button
                  key={`${item.from}-${item.to}-${idx}`}
                  type="button"
                  onClick={() => onSearch({ from: item.from, to: item.to, date: item.date >= todayIso ? item.date : todayIso, passengers, preferences })}
                  className="px-4 py-2 rounded-xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] hover:border-[#1b5ff5] text-sm text-[#0f1d36] dark:text-slate-200 inline-flex items-center gap-2 transition-colors"
                >
                  <span>{cityLabel(item.from, lang)}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#5b687f]" />
                  <span>{cityLabel(item.to, lang)}</span>
                  <span className="text-xs text-[#5b687f] dark:text-slate-400 tabular-nums">· {item.date}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Popular Destinations Grid */}
        <section>
          <h2 className="font-display font-bold text-2xl text-[#0e1c36] dark:text-white mb-6">
            {t.home.popularDestinations}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {DESTINATION_CARDS.map((dest) => (
              <button
                key={dest.city}
                type="button"
                onClick={() => onSearch({ from: dest.fromFallback, to: dest.city, date, passengers, preferences })}
                className="group text-left rounded-2xl overflow-hidden border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1b5ff5]"
              >
                <div className="aspect-[4/3] w-full relative bg-gradient-to-br from-[#0e1c36] to-[#1b365d] overflow-hidden">
                  {!brokenImages[dest.city] && (
                    <img
                      src={dest.image}
                      alt={cityLabel(dest.city, lang)}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [dest.city]: true }))}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                </div>
                <div className="p-4">
                  <div className="font-display font-bold text-lg text-[#0e1c36] dark:text-white">
                    {cityLabel(dest.city, lang)}
                  </div>
                  <div className="text-xs text-[#5b687f] dark:text-slate-400 mt-1 tabular-nums">
                    {cityLabel(dest.fromFallback, lang)} → {cityLabel(dest.city, lang)} · {t.home.startingFrom} ₹{dest.starting}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Featured Bus Operators with Unique Liveries & Branding */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display font-bold text-2xl text-[#0e1c36] dark:text-white">
                Featured Bus Operators
              </h2>
              <p className="text-xs text-[#5b687f] dark:text-slate-400 mt-1">
                Fictional demonstration travel brands with distinct exterior colour liveries and fleet styles
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredOperators.map((brand) => (
              <button
                key={brand.key}
                type="button"
                onClick={() => handleOperatorClick(brand.name)}
                className="group text-left rounded-2xl overflow-hidden border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] hover:border-[#1b5ff5] transition-all"
              >
                <div
                  className="h-1.5 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${brand.primaryColor} 0%, ${brand.primaryColor} 65%, ${brand.secondaryColor} 100%)`,
                  }}
                />
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <BusBrandLogo brand={brand} size={40} />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-base text-[#0e1c36] dark:text-white truncate">
                        {brand.name}
                      </div>
                      <div className="text-xs text-[#5b687f] dark:text-slate-400 truncate">
                        {brand.colorSchemeLabel}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl overflow-hidden bg-[#ebe3d3] dark:bg-[#081326] border border-[#e5dcc9] dark:border-[#1a2b4c]">
                    {brand.exteriorPhoto && !brokenImages[brand.key] ? (
                      <img
                        src={brand.exteriorPhoto}
                        alt={`${brand.name} coach livery`}
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenImages((prev) => ({ ...prev, [brand.key]: true }))}
                        className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="p-2">
                        <BusLiveryView
                          bus={
                            buses.find((b) => b.operatorName === brand.name) || {
                              busNumber: 'DEMO 01',
                              fromCity: 'Tirupati',
                              toCity: 'Bengaluru',
                            }
                          }
                          brand={brand}
                          angle="side"
                          compact
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5b687f] dark:text-slate-400 truncate">{brand.fleetModel}</span>
                    <span className="font-semibold text-[#1b5ff5] dark:text-blue-400 shrink-0 inline-flex items-center gap-1">
                      View <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recommended Routes List */}
        <section>
          <h2 className="font-display font-bold text-2xl text-[#0e1c36] dark:text-white mb-6">
            {t.home.recommendedRoutes}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {POPULAR_ROUTES.map((route) => {
              const key = `${route.from}-${route.to}`;
              const isFav = favouriteRoutes.includes(key);
              return (
                <div
                  key={key}
                  className="p-5 rounded-2xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display font-bold text-base text-[#0e1c36] dark:text-white">
                        {cityLabel(route.from, lang)} → {cityLabel(route.to, lang)}
                      </div>
                      <div className="text-xs text-[#5b687f] dark:text-slate-400 mt-1 tabular-nums">
                        {route.duration} · {route.dailyBuses} {t.home.dailyBuses}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavourite(key)}
                      className="p-2 rounded-lg hover:bg-[#ebe3d3] dark:hover:bg-[#1a2b4c]"
                      aria-label={t.home.favouriteRoutes}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFav ? 'fill-red-500 text-red-500' : 'text-[#7c8799]'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#e5dcc9] dark:border-[#1d2f4f]">
                    <span className="text-sm font-semibold text-[#0e1c36] dark:text-white tabular-nums font-mono">
                      {t.home.startingFrom} ₹{route.startingPrice}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSearch({ from: route.from, to: route.to, date, passengers, preferences })}
                      className="text-sm font-semibold text-[#1b5ff5] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{t.home.viewBuses}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Full Festive Offers Carousel */}
        {activeOffers.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display font-bold text-2xl text-[#0e1c36] dark:text-white flex items-center gap-2">
                  <Tag className="w-5 h-5 text-[#1b5ff5] dark:text-blue-400" />
                  <span>Festive Travel Offers</span>
                </h2>
                <p className="text-xs text-[#5b687f] dark:text-slate-400 mt-1">
                  Active sample promotions for today (IST) · Validated server-side at checkout
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => carouselRef.current?.scrollBy({ left: -340, behavior: 'smooth' })}
                  className="h-9 w-9 rounded-full border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] inline-flex items-center justify-center hover:border-[#1b5ff5]"
                  aria-label="Scroll offers left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => carouselRef.current?.scrollBy({ left: 340, behavior: 'smooth' })}
                  className="h-9 w-9 rounded-full border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] inline-flex items-center justify-center hover:border-[#1b5ff5]"
                  aria-label="Scroll offers right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={carouselRef}
              className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-none"
            >
              {activeOffers.map((offer) => {
                const daysLeft = daysUntilExpiryIST(offer.endDate);
                return (
                  <div
                    key={offer.id}
                    className="snap-start shrink-0 w-[290px] sm:w-[330px] rounded-2xl p-5 text-white shadow-md flex flex-col justify-between gap-4"
                    style={{
                      background: `linear-gradient(135deg, ${offer.accentFrom} 0%, ${offer.accentTo} 100%)`,
                    }}
                  >
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                        {offer.festivalName || (offer.scope === 'route' ? 'Route Deal' : 'Operator Offer')} · {formatDiscountBadge(offer)} · Sample
                      </div>
                      <h3 className="font-display font-bold text-lg leading-snug">
                        {offer.title}
                      </h3>
                      <p className="text-xs text-slate-200/90">{offer.subtitle}</p>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-white/15">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold tracking-wider bg-white/15 px-2.5 py-1 rounded-lg">
                          {offer.code}
                        </span>
                        <span className="text-[11px] text-slate-200 tabular-nums">
                          Exp: {offer.endDate} ({daysLeft === 0 ? 'Ends today' : `${daysLeft}d left`})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyCoupon(offer.code)}
                          className="flex-1 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          {copiedCode === offer.code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedCode === offer.code ? 'Copied' : 'Copy Code'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (offer.routes?.[0]) {
                              const [rf, rt] = offer.routes[0].split('-');
                              const fromMatch = CITIES.find((c) => c.toLowerCase() === rf) || 'Tirupati';
                              const toMatch = CITIES.find((c) => c.toLowerCase() === rt) || 'Bengaluru';
                              onSearch({ from: fromMatch, to: toMatch, date, passengers, preferences });
                            } else {
                              onSearch({ from: from || 'Tirupati', to: to || 'Bengaluru', date, passengers, preferences });
                            }
                          }}
                          className="flex-1 h-9 rounded-lg bg-[#1b5ff5] hover:bg-[#144ad0] text-xs font-semibold inline-flex items-center justify-center transition-colors"
                        >
                          View Buses
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Why Choose BusGo? */}
        <section className="border-t border-[#dcd2bf] dark:border-[#223252] pt-12">
          <h2 className="font-display font-bold text-2xl text-[#0e1c36] dark:text-white mb-8">
            Why Choose BusGo?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-5 rounded-2xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] space-y-2.5">
              <Globe className="w-6 h-6 text-[#1b5ff5] dark:text-blue-400" />
              <h3 className="font-display font-bold text-base text-[#0e1c36] dark:text-white">
                {t.home.promise1Title}
              </h3>
              <p className="text-xs sm:text-sm text-[#5b687f] dark:text-slate-400 leading-relaxed">
                {t.home.promise1Desc}
              </p>
            </div>
            <div className="p-5 rounded-2xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] space-y-2.5">
              <Lock className="w-6 h-6 text-[#1b5ff5] dark:text-blue-400" />
              <h3 className="font-display font-bold text-base text-[#0e1c36] dark:text-white">
                Real-Time Seat Locking
              </h3>
              <p className="text-xs sm:text-sm text-[#5b687f] dark:text-slate-400 leading-relaxed">
                Selected seats are locked atomically against double-booking while you complete checkout.
              </p>
            </div>
            <div className="p-5 rounded-2xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] space-y-2.5">
              <ShieldCheck className="w-6 h-6 text-[#1b5ff5] dark:text-blue-400" />
              <h3 className="font-display font-bold text-base text-[#0e1c36] dark:text-white">
                Backend Payment Verification
              </h3>
              <p className="text-xs sm:text-sm text-[#5b687f] dark:text-slate-400 leading-relaxed">
                Every order and coupon discount is signed and verified server-side. We never ask for UPI PINs or OTPs.
              </p>
            </div>
            <div className="p-5 rounded-2xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] space-y-2.5">
              <QrCode className="w-6 h-6 text-[#1b5ff5] dark:text-blue-400" />
              <h3 className="font-display font-bold text-base text-[#0e1c36] dark:text-white">
                {t.home.promise3Title}
              </h3>
              <p className="text-xs sm:text-sm text-[#5b687f] dark:text-slate-400 leading-relaxed">
                {t.home.promise3Desc}
              </p>
            </div>
          </div>
        </section>

        {/* Sample Passenger Reviews (Honestly Labelled Illustrative Demo Content) */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display font-bold text-2xl text-[#0e1c36] dark:text-white">
                Sample Passenger Reviews
              </h2>
              <p className="text-xs text-[#5b687f] dark:text-slate-400 mt-1">
                Illustrative demo testimonials showcasing expected BusGo traveler experiences
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5b687f] dark:text-slate-400">
              <Sparkles className="w-3.5 h-3.5 text-[#c9a96e]" />
              Demo Preview
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SAMPLE_REVIEWS.map((review) => (
              <div
                key={review.name}
                className="p-5 rounded-2xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'}`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#0f1d36] dark:text-slate-200 leading-relaxed">
                    “{review.quote}”
                  </p>
                </div>
                <div className="pt-3 border-t border-[#e5dcc9] dark:border-[#1d2f4f] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0e1c36] dark:text-white">{review.name}</span>
                  <span className="text-[#5b687f] dark:text-slate-400">{review.route}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Customer Support Banner */}
        <section className="rounded-2xl border border-[#223659] bg-gradient-to-r from-[#0d1b34] to-[#152d59] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-[#1b5ff5]/20 border border-[#1b5ff5]/40 inline-flex items-center justify-center shrink-0">
              <Headphones className="w-6 h-6 text-sky-300" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display font-bold text-xl sm:text-2xl">
                Need Help With Your Journey?
              </h2>
              <p className="text-sm text-slate-200 max-w-xl">
                Reach BusGo Passenger Support for booking modifications, refund status questions, boarding directions, or multilingual assistance.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.('support')}
            className="h-11 px-6 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white font-semibold text-sm inline-flex items-center gap-2 shrink-0 transition-colors"
          >
            <span>Contact Support</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>

      {/* Real Multilingual Voice Route Assistant Modal */}
      <VoiceAssistant
        open={voiceModalOpen}
        lang={lang}
        currentFrom={from}
        currentTo={to}
        onClose={() => setVoiceModalOpen(false)}
        onConfirmRoute={(f, dest, autoSearch) => {
          setFrom(f);
          setTo(dest);
          setError(null);
          setVoiceFeedback(`${t.home.voiceRecognized}: ${cityLabel(f, lang)} → ${cityLabel(dest, lang)}`);
          if (autoSearch) {
            onSearch({ from: f, to: dest, date, passengers, preferences });
          }
        }}
      />
    </div>
  );
}
