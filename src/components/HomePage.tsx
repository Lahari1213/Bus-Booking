import { useState } from 'react';
import {
  ArrowLeftRight,
  Mic,
  Search,
  Volume2,
  Heart,
  Clock,
  ArrowRight,
  Globe,
  QrCode,
  Tag,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { CITIES, POPULAR_ROUTES, cityLabel } from '../data/catalog';
import { BUSGO_IMAGES } from '../data/images';
import { DEFAULT_OFFERS, daysUntilExpiryIST, isOfferActiveToday, type BusOffer } from '../data/offers';
import { getDict } from '../i18n';
import type { LanguageCode, SearchQuery } from '../types';
import { parseRouteFromSpeech, speakText } from '../utils/voice';
import { VoiceAssistant } from './VoiceAssistant';
import { useRef } from 'react';

interface HomePageProps {
  lang: LanguageCode;
  searchQuery: SearchQuery;
  recentSearches: { from: string; to: string; date: string }[];
  favouriteRoutes: string[];
  offers?: BusOffer[];
  onToggleFavourite: (routeKey: string) => void;
  onSearch: (query: SearchQuery) => void;
}

const DESTINATION_CARDS = [
  { city: 'Tirupati', image: BUSGO_IMAGES.tirupati, fromFallback: 'Bengaluru', starting: 420 },
  { city: 'Bengaluru', image: BUSGO_IMAGES.bengaluru, fromFallback: 'Tirupati', starting: 420 },
  { city: 'Hyderabad', image: BUSGO_IMAGES.hyderabad, fromFallback: 'Bengaluru', starting: 950 },
  { city: 'Chennai', image: BUSGO_IMAGES.chennai, fromFallback: 'Tirupati', starting: 390 },
];

export function HomePage({
  lang,
  searchQuery,
  recentSearches,
  favouriteRoutes,
  offers = DEFAULT_OFFERS,
  onToggleFavourite,
  onSearch,
}: HomePageProps) {
  const t = getDict(lang);
  const [from, setFrom] = useState(searchQuery.from);
  const [to, setTo] = useState(searchQuery.to);
  const [date, setDate] = useState(searchQuery.date);
  const [passengers, setPassengers] = useState(searchQuery.passengers);
  const [error, setError] = useState<string | null>(null);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const carouselRef = useRef<HTMLDivElement>(null);

  const activeOffers = offers.filter((o) => isOfferActiveToday(o));

  const handleCopyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Fallback no-op
    }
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
      setVoiceFeedback(`${t.home.voiceRecognized}: ${cityLabel(parsed.from, lang)}. Please say or select your destination city.`);
    } else if (parsed.to && !parsed.from) {
      setTo(parsed.to);
      setVoiceFeedback(`${t.home.voiceRecognized}: ${cityLabel(parsed.to, lang)}. Please say or select your departure city.`);
    } else {
      setVoiceFeedback('No matching cities found. Tap Speak Route or type cities such as "Kadapa to Chennai".');
    }
  };

  const handleToggleMic = () => {
    setVoiceModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to) {
      setError(t.common.requiredField);
      return;
    }
    if (from === to) {
      setError(t.common.sameCityError);
      return;
    }
    setError(null);
    onSearch({ from, to, date, passengers });
  };

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
    setError(null);
  };

  const setQuickDate = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setDate(d.toISOString().split('T')[0]);
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative bg-slate-900 text-white overflow-hidden">
        {!brokenImages.hero && (
          <img
            src={BUSGO_IMAGES.heroCoach}
            alt="Modern BusGo intercity luxury coach on expressway"
            referrerPolicy="no-referrer"
            onError={() => setBrokenImages((prev) => ({ ...prev, hero: true }))}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/65 to-slate-950/45" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20">
          <div className="max-w-2xl mb-8">
            <h1 className="font-display font-extrabold text-[clamp(2rem,4vw,3.4rem)] leading-[1.1] tracking-tight headline-balance mb-3">
              {t.home.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-xl leading-relaxed">
              {t.home.heroSubtitle}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-200">
              <span>{t.home.promoBanner}</span>
              <button
                type="button"
                onClick={() => speakText(`${t.home.heroTitle}. ${t.home.heroSubtitle}`, lang)}
                className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-medium underline underline-offset-4"
              >
                <Volume2 className="w-4 h-4" />
                <span>{t.common.readAloud}</span>
              </button>
            </div>
          </div>

          {/* Search Card */}
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 sm:p-6 shadow-xl"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-end">
              {/* From */}
              <div className="md:col-span-3">
                <label htmlFor="search-from" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {t.home.from}
                </label>
                <select
                  id="search-from"
                  value={from}
                  onChange={(e) => { setFrom(e.target.value); setError(null); }}
                  className="w-full h-12 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {cityLabel(city, lang)} ({city})
                    </option>
                  ))}
                </select>
              </div>

              {/* Swap Button */}
              <div className="md:col-span-1 flex justify-center md:pb-1">
                <button
                  type="button"
                  onClick={handleSwap}
                  className="h-10 w-10 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-blue-700 dark:text-blue-400 inline-flex items-center justify-center transition-colors"
                  title={t.home.swap}
                  aria-label={t.home.swap}
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              {/* To */}
              <div className="md:col-span-3">
                <label htmlFor="search-to" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {t.home.to}
                </label>
                <select
                  id="search-to"
                  value={to}
                  onChange={(e) => { setTo(e.target.value); setError(null); }}
                  className="w-full h-12 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {cityLabel(city, lang)} ({city})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date */}
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="search-date" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {t.home.date}
                  </label>
                  <div className="flex gap-2 text-[11px] font-medium text-blue-700 dark:text-blue-400">
                    <button type="button" onClick={() => setQuickDate(0)} className="hover:underline">
                      {t.common.today}
                    </button>
                    <button type="button" onClick={() => setQuickDate(1)} className="hover:underline">
                      {t.common.tomorrow}
                    </button>
                  </div>
                </div>
                <input
                  id="search-date"
                  type="date"
                  value={date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-12 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {/* Passengers */}
              <div className="md:col-span-1">
                <label htmlFor="search-pax" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {t.home.passengers}
                </label>
                <select
                  id="search-pax"
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  className="w-full h-12 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>

              {/* Primary Search Button */}
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full h-12 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Search className="w-4 h-4" />
                  <span>{t.home.searchBuses}</span>
                </button>
              </div>
            </div>

            {error && (
              <p className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
            )}

            {/* Voice Search & Accessible Manual Fallback Row */}
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={handleToggleMic}
                className="min-h-[44px] px-4 py-2 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors bg-[#1b5ff5] hover:bg-[#144ad0] text-white shadow-xs"
              >
                <Mic className="w-4 h-4" />
                <span>{t.home.voiceSearch}</span>
              </button>

              <div className="flex-1 flex gap-2">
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
                  className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => applyParsedRoute(voiceText)}
                  className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {t.common.confirm}
                </button>
              </div>
            </div>

            {voiceFeedback ? (
              <p className="mt-2 text-xs font-medium text-blue-700 dark:text-blue-400">{voiceFeedback}</p>
            ) : (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t.home.voiceHint}</p>
            )}
          </form>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14">
        {/* Dynamic Festival, Route & Operator Promotional Carousel */}
        {activeOffers.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display font-bold text-2xl text-[#0e1c36] dark:text-white flex items-center gap-2">
                  <Tag className="w-5 h-5 text-[#1b5ff5] dark:text-blue-400" />
                  <span>Festive Travel Offers</span>
                </h2>
                <p className="text-xs text-[#5b687f] dark:text-slate-400 mt-1">
                  Active sample promotions for today (IST) · Terms apply · Validated on backend at checkout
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
                        {offer.festivalName || (offer.scope === 'route' ? 'Route Deal' : 'Operator Offer')} · Sample
                      </div>
                      <h3 className="font-display font-bold text-lg leading-snug">
                        {offer.title}
                      </h3>
                      <p className="text-xs text-slate-200/90">
                        {offer.subtitle}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-white/15">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold tracking-wider bg-white/15 px-2.5 py-1 rounded-lg">
                          {offer.code}
                        </span>
                        <span className="text-[11px] text-slate-200 tabular-nums">
                          {daysLeft === 0 ? 'Ends today' : `${daysLeft}d left`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyCoupon(offer.code)}
                          className="flex-1 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          {copiedCode === offer.code ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCode === offer.code ? 'Copied' : 'Copy Code'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (offer.routes?.[0]) {
                              const [rf, rt] = offer.routes[0].split('-');
                              const fromMatch = CITIES.find((c) => c.toLowerCase() === rf) || from;
                              const toMatch = CITIES.find((c) => c.toLowerCase() === rt) || to;
                              onSearch({ from: fromMatch, to: toMatch, date, passengers });
                            } else {
                              onSearch({ from, to, date, passengers });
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

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-4 h-4 text-slate-500" />
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                {t.home.recentSearches}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {recentSearches.map((item, idx) => (
                <button
                  key={`${item.from}-${item.to}-${idx}`}
                  type="button"
                  onClick={() => onSearch({ from: item.from, to: item.to, date: item.date, passengers })}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 text-sm text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 transition-colors"
                >
                  <span>{cityLabel(item.from, lang)}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  <span>{cityLabel(item.to, lang)}</span>
                  <span className="text-xs text-slate-400 tabular-nums">· {item.date}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Popular Destinations Grid */}
        <section>
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white mb-6">
            {t.home.popularDestinations}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {DESTINATION_CARDS.map((dest) => (
              <button
                key={dest.city}
                type="button"
                onClick={() => onSearch({ from: dest.fromFallback, to: dest.city, date, passengers })}
                className="group text-left rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div className="aspect-[4/3] w-full relative bg-gradient-to-br from-slate-800 to-blue-950 overflow-hidden">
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
                  <div className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    {cityLabel(dest.city, lang)}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {cityLabel(dest.fromFallback, lang)} → {cityLabel(dest.city, lang)} · {t.home.startingFrom} ₹{dest.starting}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recommended Routes List */}
        <section>
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white mb-6">
            {t.home.recommendedRoutes}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {POPULAR_ROUTES.map((route) => {
              const key = `${route.from}-${route.to}`;
              const isFav = favouriteRoutes.includes(key);
              return (
                <div
                  key={key}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {cityLabel(route.from, lang)} → {cityLabel(route.to, lang)}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {route.duration} · {route.dailyBuses} {t.home.dailyBuses}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavourite(key)}
                      className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={t.home.favouriteRoutes}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFav ? 'fill-red-500 text-red-500' : 'text-slate-400'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums font-mono">
                      {t.home.startingFrom} ₹{route.startingPrice}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSearch({ from: route.from, to: route.to, date, passengers })}
                      className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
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

        {/* Accessibility & Service Highlights */}
        <section className="border-t border-slate-200 dark:border-slate-800 pt-12">
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white mb-8">
            {t.home.promiseTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <Globe className="w-6 h-6 text-blue-700 dark:text-blue-400 mb-3" />
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
                {t.home.promise1Title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.home.promise1Desc}
              </p>
            </div>
            <div>
              <Mic className="w-6 h-6 text-blue-700 dark:text-blue-400 mb-3" />
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
                {t.home.promise2Title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.home.promise2Desc}
              </p>
            </div>
            <div>
              <QrCode className="w-6 h-6 text-blue-700 dark:text-blue-400 mb-3" />
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
                {t.home.promise3Title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.home.promise3Desc}
              </p>
            </div>
          </div>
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
            onSearch({ from: f, to: dest, date, passengers });
          }
        }}
      />
    </div>
  );
}
