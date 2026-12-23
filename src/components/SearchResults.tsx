import { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Star,
  Volume2,
  SlidersHorizontal,
  ArrowRight,
  Images,
  ChevronUp,
  Tag,
} from 'lucide-react';
import { cityLabel } from '../data/catalog';
import { getBusBrand } from '../data/branding';
import { DEFAULT_OFFERS, getActiveOffersForBus, getBestOfferBadge, type BusOffer } from '../data/offers';
import { getDict } from '../i18n';
import type { BusItem, LanguageCode, SearchQuery } from '../types';
import { speakText } from '../utils/voice';
import { BusBrandLogo, BusLiveryView } from './BusBrandVisual';
import { BusDetailsSheet } from './BusDetailsSheet';

interface SearchResultsProps {
  lang: LanguageCode;
  searchQuery: SearchQuery;
  buses: BusItem[];
  offers?: BusOffer[];
  onBack: () => void;
  onSelectBus: (bus: BusItem) => void;
}

function durationToMinutes(dur: string): number {
  const h = /(\d+)\s*h/i.exec(dur);
  const m = /(\d+)\s*m/i.exec(dur);
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0) || 9999;
}

function depHour(timeStr: string): number {
  const h = Number(timeStr.split(':')[0]);
  return Number.isNaN(h) ? 12 : h;
}

export function SearchResults({
  lang,
  searchQuery,
  buses,
  offers = DEFAULT_OFFERS,
  onBack,
  onSelectBus,
}: SearchResultsProps) {
  const t = getDict(lang);
  const [acFilter, setAcFilter] = useState<'all' | 'ac' | 'non-ac'>(() =>
    searchQuery.preferences?.includes('ac') ? 'ac' : 'all'
  );
  const [layoutFilter, setLayoutFilter] = useState<'all' | 'sleeper' | 'seater' | 'semi-sleeper'>(() =>
    searchQuery.preferences?.includes('sleeper')
      ? 'sleeper'
      : searchQuery.preferences?.includes('seater')
      ? 'seater'
      : 'all'
  );
  const [luxuryOnly, setLuxuryOnly] = useState(() => Boolean(searchQuery.preferences?.includes('luxury')));
  const [womenFriendlyOnly, setWomenFriendlyOnly] = useState(() =>
    Boolean(searchQuery.preferences?.includes('women-friendly'))
  );
  const [timeSlot, setTimeSlot] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'night'>('all');
  const [minRating, setMinRating] = useState(0);
  const [maxPrice, setMaxPrice] = useState(2000);
  const [operatorFilter, setOperatorFilter] = useState('all');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'price' | 'duration' | 'departure' | 'arrival' | 'rating' | 'seats'>('price');
  const [detailsBus, setDetailsBus] = useState<BusItem | null>(null);
  const [brokenPhoto, setBrokenPhoto] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const prefs = searchQuery.preferences || [];
    setAcFilter(prefs.includes('ac') ? 'ac' : 'all');
    setLayoutFilter(prefs.includes('sleeper') ? 'sleeper' : prefs.includes('seater') ? 'seater' : 'all');
    setLuxuryOnly(prefs.includes('luxury'));
    setWomenFriendlyOnly(prefs.includes('women-friendly'));
  }, [searchQuery.from, searchQuery.to, searchQuery.date, searchQuery.preferences]);

  const routeBuses = useMemo(
    () =>
      buses.filter(
        (b) =>
          b.active &&
          b.fromCity.toLowerCase() === searchQuery.from.toLowerCase() &&
          b.toCity.toLowerCase() === searchQuery.to.toLowerCase()
      ),
    [buses, searchQuery.from, searchQuery.to]
  );

  const operators = useMemo(
    () => Array.from(new Set(routeBuses.map((b) => b.operatorName))),
    [routeBuses]
  );

  const busOffersMap = useMemo(() => {
    const map = new Map<string, BusOffer[]>();
    routeBuses.forEach((b) => {
      map.set(b.id, getActiveOffersForBus(offers, b.routeKey || `${b.fromCity}-${b.toCity}`, b.operatorName));
    });
    return map;
  }, [routeBuses, offers]);

  const anyEligibleOffers = useMemo(
    () => routeBuses.some((b) => (busOffersMap.get(b.id)?.length || 0) > 0),
    [routeBuses, busOffersMap]
  );

  const highlights = useMemo(() => {
    if (routeBuses.length === 0) return { cheapestId: '', fastestId: '', recommendedId: '' };
    const cheapest = [...routeBuses].sort((a, b) => a.price - b.price)[0];
    const fastest = [...routeBuses].sort((a, b) => durationToMinutes(a.duration) - durationToMinutes(b.duration))[0];
    const recommended = [...routeBuses].sort((a, b) => b.rating * 10 - a.price / 200 - (a.rating * 10 - b.price / 200))[0];
    return { cheapestId: cheapest.id, fastestId: fastest.id, recommendedId: recommended.id };
  }, [routeBuses]);

  const filtered = useMemo(() => {
    const list = routeBuses.filter((b) => {
      if (acFilter === 'ac' && !b.isAC) return false;
      if (acFilter === 'non-ac' && b.isAC) return false;
      if (layoutFilter !== 'all' && b.layoutType !== layoutFilter) return false;
      if (b.price > maxPrice) return false;
      if (b.rating < minRating) return false;
      if (operatorFilter !== 'all' && b.operatorName !== operatorFilter) return false;
      if (eligibleOnly && (busOffersMap.get(b.id)?.length || 0) === 0) return false;
      if (luxuryOnly) {
        const isLux =
          b.isAC &&
          (/volvo|multi-axle|executive|prime|benz|scania/i.test(b.busType) || b.price >= 700);
        if (!isLux) return false;
      }
      if (womenFriendlyOnly) {
        const isWomenFriendly =
          b.isAC && (b.layoutType === 'sleeper' || b.layoutType === 'semi-sleeper') && b.rating >= 4.4;
        if (!isWomenFriendly) return false;
      }
      if (timeSlot !== 'all') {
        const h = depHour(b.departureTime);
        if (timeSlot === 'morning' && !(h >= 5 && h < 12)) return false;
        if (timeSlot === 'afternoon' && !(h >= 12 && h < 17)) return false;
        if (timeSlot === 'evening' && !(h >= 17 && h < 21)) return false;
        if (timeSlot === 'night' && !(h >= 21 || h < 5)) return false;
      }
      return true;
    });
    return list.sort((a, b) => {
      if (sortBy === 'price') return a.price - b.price;
      if (sortBy === 'duration') return durationToMinutes(a.duration) - durationToMinutes(b.duration);
      if (sortBy === 'departure') return a.departureTime.localeCompare(b.departureTime);
      if (sortBy === 'arrival') return a.arrivalTime.localeCompare(b.arrivalTime);
      if (sortBy === 'seats') return b.totalSeats - a.totalSeats;
      return b.rating - a.rating;
    });
  }, [routeBuses, acFilter, layoutFilter, luxuryOnly, womenFriendlyOnly, maxPrice, minRating, operatorFilter, eligibleOnly, timeSlot, sortBy, busOffersMap]);

  const resetFilters = () => {
    setAcFilter('all');
    setLayoutFilter('all');
    setLuxuryOnly(false);
    setWomenFriendlyOnly(false);
    setTimeSlot('all');
    setMinRating(0);
    setMaxPrice(2000);
    setOperatorFilter('all');
    setEligibleOnly(false);
    setSortBy('price');
  };

  const handleReadResults = () => {
    if (filtered.length === 0) {
      speakText(t.search.noBuses, lang);
      return;
    }
    const lowest = Math.min(...filtered.map((b) => b.price));
    speakText(
      `${filtered.length} ${t.search.busesFound}. ${cityLabel(searchQuery.from, lang)} to ${cityLabel(searchQuery.to, lang)}. ${t.home.startingFrom} ${lowest} rupees.`,
      lang
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-8">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.search.modifySearch}</span>
          </button>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
            <span>{cityLabel(searchQuery.from, lang)}</span>
            <ArrowRight className="w-5 h-5 text-slate-400" />
            <span>{cityLabel(searchQuery.to, lang)}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {searchQuery.date} · {searchQuery.passengers} {t.home.passengers} · {filtered.length} {t.search.busesFound}
          </p>
        </div>
        <button
          type="button"
          onClick={handleReadResults}
          className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 w-fit whitespace-nowrap"
        >
          <Volume2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>{t.search.listenResults}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filters Sidebar */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-display font-bold text-base text-slate-900 dark:text-white">
              <SlidersHorizontal className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>{t.search.filters}</span>
            </div>
            <button type="button" onClick={resetFilters} className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline">
              {t.search.resetFilters}
            </button>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">AC / Non-AC</div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['all', 'ac', 'non-ac'] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAcFilter(val)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    acFilter === val
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {val === 'all' ? t.search.allBusTypes : val === 'ac' ? t.search.acOnly : t.search.nonAc}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Layout</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['all', 'sleeper', 'seater', 'semi-sleeper'] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setLayoutFilter(val)}
                  className={`py-2 px-2.5 text-xs font-medium rounded-lg border transition-colors ${
                    layoutFilter === val
                      ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {val === 'all'
                    ? t.search.allBusTypes
                    : val === 'sleeper'
                    ? t.search.sleeper
                    : val === 'seater'
                    ? t.search.seater
                    : t.search.semiSleeper}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Travel Preferences</div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setLuxuryOnly((v) => !v)}
                className={`py-1.5 px-2.5 text-xs font-medium rounded-lg border transition-colors ${
                  luxuryOnly
                    ? 'border-[#1b5ff5] bg-blue-50 dark:bg-blue-950/40 text-[#1b5ff5] dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Luxury Coaches
              </button>
              <button
                type="button"
                onClick={() => setWomenFriendlyOnly((v) => !v)}
                className={`py-1.5 px-2.5 text-xs font-medium rounded-lg border transition-colors ${
                  womenFriendlyOnly
                    ? 'border-[#1b5ff5] bg-blue-50 dark:bg-blue-950/40 text-[#1b5ff5] dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Women-Friendly
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              <span>{t.search.maxPrice}</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-white">₹{maxPrice}</span>
            </div>
            <input
              type="range"
              min={300}
              max={2000}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              {t.search.operatorFilter}
            </label>
            <select
              value={operatorFilter}
              onChange={(e) => setOperatorFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value="all">{t.search.allOperators}</option>
              {operators.map((op) => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Departure Time</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['all', 'morning', 'afternoon', 'evening', 'night'] as const).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors ${
                    timeSlot === slot
                      ? 'border-[#1b5ff5] bg-blue-50 dark:bg-blue-950/40 text-[#1b5ff5] dark:text-blue-300'
                      : 'border-[#dcd2bf] dark:border-[#223252] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {slot === 'all' ? 'Any time' : slot.charAt(0).toUpperCase() + slot.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Minimum Rating (demo)
            </label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value={0}>Any rating</option>
              <option value={4}>4.0+ stars</option>
              <option value={4.5}>4.5+ stars</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              {t.search.sortBy}
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            >
              <option value="price">{t.search.sortPriceLow}</option>
              <option value="duration">Fastest Journey</option>
              <option value="departure">{t.search.sortDeparture}</option>
              <option value="arrival">{t.search.sortArrival}</option>
              <option value="rating">{t.search.sortRating}</option>
              <option value="seats">Most Seats Available</option>
            </select>
          </div>
        </aside>

        {/* Branded Bus Cards */}
        <div className="lg:col-span-9 space-y-5">
          {/* Festive Travel Days Promo Strip */}
          {anyEligibleOffers && (
            <div className="rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ background: 'linear-gradient(120deg, #0e2a5c 0%, #172554 65%, #7c2d12 100%)' }}>
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  <span>BusGo Festive Travel Days · Sample Offers</span>
                </div>
                <div className="font-display font-bold text-base sm:text-lg">
                  Extra discounts available on selected routes & operators (up to ₹300 OFF)
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEligibleOnly((v) => !v)}
                className={`h-10 px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  eligibleOnly
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'bg-[#1b5ff5] text-white hover:bg-[#144ad0]'
                }`}
              >
                {eligibleOnly ? 'Showing Eligible Buses ✓' : 'Show Eligible Buses'}
              </button>
            </div>
          )}

          {/* Smart Comparison Bar */}
          {routeBuses.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#46546d] dark:text-slate-400 mr-1">Compare:</span>
              {([
                ['price', 'Cheapest Fare'],
                ['duration', 'Fastest Journey'],
                ['rating', 'Highest Rated'],
                ['seats', 'Most Seats'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSortBy(key)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                    sortBy === key
                      ? 'border-[#1b5ff5] bg-[#1b5ff5] text-white'
                      : 'border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] text-[#0e1c36] dark:text-slate-200 hover:border-[#1b5ff5]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {filtered.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white mb-2">
                {t.search.noBuses}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                {t.search.tryDifferent}
              </p>
              <button
                type="button"
                onClick={onBack}
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
              >
                {t.search.modifySearch}
              </button>
            </div>
          ) : (
            filtered.map((bus) => {
              const brand = getBusBrand(bus);
              const showPhoto = Boolean(brand.exteriorPhoto && !brokenPhoto[bus.id]);
              const eligibleOffers = busOffersMap.get(bus.id) || [];
              const offerBadge = getBestOfferBadge(eligibleOffers);
              const compareNotes: string[] = [];
              if (routeBuses.length > 1) {
                if (bus.id === highlights.cheapestId) compareNotes.push('Cheapest');
                if (bus.id === highlights.fastestId) compareNotes.push('Fastest');
                if (bus.id === highlights.recommendedId) compareNotes.push('Recommended');
              }
              return (
                <article
                  key={bus.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-colors hover:border-slate-300 dark:hover:border-slate-700"
                >
                  {/* Top Colour Brand Stripe */}
                  <div
                    className="h-1.5 w-full"
                    style={{
                      background: `linear-gradient(90deg, ${brand.primaryColor} 0%, ${brand.secondaryColor} 100%)`,
                    }}
                  />

                  <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    {/* Unique Bus Exterior Thumbnail */}
                    <button
                      type="button"
                      onClick={() => setDetailsBus(bus)}
                      className="md:col-span-3 group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[16/10] bg-slate-100 dark:bg-slate-950 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      aria-label={`View ${brand.name} photos and details`}
                    >
                      {showPhoto ? (
                        <img
                          src={brand.exteriorPhoto}
                          alt={`${brand.name} ${brand.colorSchemeLabel}`}
                          referrerPolicy="no-referrer"
                          onError={() => setBrokenPhoto((p) => ({ ...p, [bus.id]: true }))}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <BusLiveryView bus={bus} brand={brand} angle="side" />
                      )}
                      <span
                        className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold tracking-wide shadow-sm"
                        style={{
                          backgroundColor: brand.primaryColor,
                          color: brand.textOnPrimary,
                        }}
                      >
                        {brand.shortName}
                      </span>
                      <span className="absolute top-2 right-2 h-6 w-6 rounded-md bg-slate-950/65 text-white inline-flex items-center justify-center backdrop-blur-xs">
                        <Images className="w-3.5 h-3.5" />
                      </span>
                    </button>

                    {/* Operator Info & Timings */}
                    <div className="md:col-span-6 min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailsBus(bus)}
                        className="flex items-center gap-3 text-left group focus:outline-none"
                      >
                        <BusBrandLogo brand={brand} size={36} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                              {brand.name}
                            </h2>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-current" />
                              {bus.rating.toFixed(1)}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {brand.colorSchemeLabel} · {bus.busType} · {bus.busNumber}
                          </div>
                          {(compareNotes.length > 0 || offerBadge) && (
                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold">
                              {compareNotes.length > 0 && (
                                <span className="text-[#1b5ff5] dark:text-blue-400">
                                  {compareNotes.join(' · ')}
                                </span>
                              )}
                              {offerBadge && (
                                <span className="text-emerald-700 dark:text-emerald-400">
                                  {offerBadge} ({eligibleOffers[0].code})
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </button>

                      {/* Times */}
                      <div className="mt-4 flex items-center gap-4 sm:gap-7">
                        <div>
                          <div className="font-mono font-bold text-xl text-slate-900 dark:text-white tabular-nums">
                            {bus.departureTime}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                            {bus.boardingPoints[0]}
                          </div>
                        </div>
                        <div className="flex flex-col items-center">
                          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{bus.duration}</span>
                          <div className="w-14 sm:w-20 h-px bg-slate-300 dark:bg-slate-700 my-1" />
                          <span className="text-[11px] text-slate-400 tabular-nums">{bus.distanceKm} km</span>
                        </div>
                        <div>
                          <div className="font-mono font-bold text-xl text-slate-900 dark:text-white tabular-nums">
                            {bus.arrivalTime}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                            {bus.droppingPoints[bus.droppingPoints.length - 1]}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>{bus.totalSeats} {t.search.seatsLeft}</span>
                        <span aria-hidden="true">·</span>
                        <span>{bus.amenities.slice(0, 4).join(', ')}</span>
                      </div>
                    </div>

                    {/* Price & Actions */}
                    <div className="md:col-span-3 flex md:flex-col items-center md:items-end justify-between gap-3 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                      <div className="text-left md:text-right">
                        <div className="font-mono font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
                          ₹{bus.price}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{t.search.perSeat}</div>
                      </div>
                      <div className="flex md:flex-col items-center md:items-end gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectBus(bus)}
                          className="h-10 px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold whitespace-nowrap transition-colors"
                        >
                          {t.search.selectSeats}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailsBus(bus)}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                          <span>View Bus Details</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Slide-Up Bus Details Bottom Sheet */}
      <BusDetailsSheet
        open={Boolean(detailsBus)}
        bus={detailsBus}
        lang={lang}
        onClose={() => setDetailsBus(null)}
        onSelectSeats={onSelectBus}
      />
    </div>
  );
}
