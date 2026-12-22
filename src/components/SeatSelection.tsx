import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Volume2,
  AlertCircle,
  ArrowRight,
  Check,
  ChevronUp,
  DoorOpen,
  MapPin,
} from 'lucide-react';
import {
  buildSeatLayout,
  cityLabel,
  type SeatCategory,
  type SeatLayoutSlot,
} from '../data/catalog';
import { getBusBrand } from '../data/branding';
import { subscribeSeatLocks } from '../lib/store';
import { getDict } from '../i18n';
import type { BusItem, LanguageCode, PassengerDetail, SearchQuery } from '../types';
import { speakText } from '../utils/voice';
import { BusBrandLogo } from './BusBrandVisual';
import { BusDetailsSheet } from './BusDetailsSheet';
import { BoardingMap } from './BoardingMap';

interface SeatSelectionProps {
  lang: LanguageCode;
  bus: BusItem;
  searchQuery: SearchQuery;
  defaultPhone?: string;
  defaultName?: string;
  onBack: () => void;
  onContinueToPayment: (payload: {
    seatNumbers: string[];
    passengers: PassengerDetail[];
    boardingPoint: string;
    droppingPoint: string;
    totalAmount: number;
  }) => void;
}

type BookingStep = 1 | 2 | 3;

const LEGEND_ITEMS: { key: string; label: string; className: string }[] = [
  { key: 'avail', label: 'Available', className: 'bg-emerald-50 border-emerald-500 dark:bg-emerald-950/40' },
  { key: 'sel', label: 'Selected', className: 'bg-blue-700 border-blue-800' },
  { key: 'booked', label: 'Booked', className: 'bg-red-100 border-red-400 dark:bg-red-950/50' },
  { key: 'unavail', label: 'Unavailable', className: 'bg-slate-200 border-slate-400 dark:bg-slate-800' },
  { key: 'f-avail', label: 'Female only', className: 'bg-pink-100 border-pink-500 dark:bg-pink-950/40' },
  { key: 'f-booked', label: 'Booked (Female)', className: 'bg-rose-50 border-rose-300 dark:bg-rose-950/30' },
  { key: 'm-avail', label: 'Male only', className: 'bg-sky-100 border-sky-500 dark:bg-sky-950/40' },
  { key: 'm-booked', label: 'Booked (Male)', className: 'bg-blue-50 border-blue-300 dark:bg-blue-950/30' },
];

export function SeatSelection({
  lang,
  bus,
  searchQuery,
  defaultName = '',
  defaultPhone = '',
  onBack,
  onContinueToPayment,
}: SeatSelectionProps) {
  const t = getDict(lang);
  const brand = getBusBrand(bus);
  const layout = useMemo(() => buildSeatLayout(bus.layoutType), [bus.layoutType]);

  const [step, setStep] = useState<BookingStep>(1);
  const [activeDeck, setActiveDeck] = useState<'lower' | 'upper'>('lower');
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [liveBookedSeats, setLiveBookedSeats] = useState<Set<string>>(new Set());
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [boardingPoint, setBoardingPoint] = useState(bus.boardingPoints[0] || bus.fromCity);
  const [droppingPoint, setDroppingPoint] = useState(
    bus.droppingPoints[bus.droppingPoints.length - 1] || bus.toCity
  );
  const [passengerMap, setPassengerMap] = useState<Record<string, Omit<PassengerDetail, 'seatNumber'>>>({});
  const [error, setError] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeSeatLocks(bus.id, searchQuery.date, (taken) => {
      setLiveBookedSeats(taken);
      setSelectedSeats((prev) => prev.filter((s) => !taken.has(s)));
    });
    return () => unsub();
  }, [bus.id, searchQuery.date]);

  const lowerSlots = layout.filter((s) => s.deck === 'lower');
  const upperSlots = layout.filter((s) => s.deck === 'upper');

  const slotMap = useMemo(() => {
    const m = new Map<string, SeatLayoutSlot>();
    layout.forEach((s) => m.set(s.code, s));
    return m;
  }, [layout]);

  const getEffectiveCategory = (slot: SeatLayoutSlot): SeatCategory => {
    if (liveBookedSeats.has(slot.code)) return 'booked';
    return slot.demoCategory;
  };

  const isSeatBlocked = (cat: SeatCategory) =>
    cat === 'booked' || cat === 'unavailable' || cat === 'booked_female' || cat === 'booked_male';

  const toggleSeat = (slot: SeatLayoutSlot) => {
    setError(null);
    const cat = getEffectiveCategory(slot);
    if (isSeatBlocked(cat)) {
      setError(cat === 'unavailable' ? 'This seat is unavailable for booking.' : t.seats.seatAlreadyBooked);
      return;
    }
    if (selectedSeats.includes(slot.code)) {
      setSelectedSeats((prev) => prev.filter((s) => s !== slot.code));
      return;
    }
    if (selectedSeats.length >= 6) {
      setError(t.seats.maxSeatsWarning);
      return;
    }
    const defaultGender: PassengerDetail['gender'] =
      cat === 'female_only' ? 'female' : cat === 'male_only' ? 'male' : 'male';
    setSelectedSeats((prev) => [...prev, slot.code]);
    setPassengerMap((prev) => ({
      ...prev,
      [slot.code]: prev[slot.code] || {
        name: selectedSeats.length === 0 ? defaultName : '',
        age: '',
        gender: defaultGender,
        phone: defaultPhone,
      },
    }));
  };

  const totalAmount = useMemo(
    () =>
      selectedSeats.reduce((sum, code) => {
        const offset = slotMap.get(code)?.priceOffset || 0;
        return sum + bus.price + offset;
      }, 0),
    [selectedSeats, slotMap, bus.price]
  );

  const updatePassenger = (
    seat: string,
    field: keyof Omit<PassengerDetail, 'seatNumber'>,
    value: string
  ) => {
    setPassengerMap((prev) => ({
      ...prev,
      [seat]: { ...(prev[seat] || { name: '', age: '', gender: 'male', phone: '' }), [field]: value },
    }));
    setError(null);
  };

  const handleContinue = () => {
    setError(null);
    if (step === 1) {
      if (selectedSeats.length === 0) {
        setError(t.seats.validationSeats);
        return;
      }
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (step === 2) {
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const passengers: PassengerDetail[] = [];
    for (const seat of selectedSeats) {
      const p = passengerMap[seat];
      const slot = slotMap.get(seat);
      if (!p || p.name.trim().length < 2) {
        setError(`${seat}: ${t.seats.validationName}`);
        return;
      }
      const ageNum = Number(p.age);
      if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
        setError(`${seat}: ${t.seats.validationAge}`);
        return;
      }
      const cleanPhone = p.phone.replace(/\D/g, '');
      if (cleanPhone.length < 10) {
        setError(`${seat}: ${t.seats.validationPhone}`);
        return;
      }
      if (slot?.demoCategory === 'female_only' && p.gender !== 'female') {
        setError(`${seat}: This berth is reserved for female passengers.`);
        return;
      }
      if (slot?.demoCategory === 'male_only' && p.gender !== 'male') {
        setError(`${seat}: This berth is reserved for male passengers.`);
        return;
      }
      passengers.push({
        seatNumber: seat,
        name: p.name.trim().slice(0, 80),
        age: String(ageNum),
        gender: p.gender,
        phone: cleanPhone.slice(-10),
      });
    }
    onContinueToPayment({
      seatNumbers: selectedSeats,
      passengers,
      boardingPoint,
      droppingPoint,
      totalAmount,
    });
  };

  const getSeatClasses = (cat: SeatCategory, isSelected: boolean): string => {
    if (isSelected) {
      return 'bg-blue-700 border-blue-800 text-white shadow-sm';
    }
    switch (cat) {
      case 'booked':
        return 'bg-red-100 border-red-400 text-red-700 dark:bg-red-950/50 dark:border-red-800 dark:text-red-300 cursor-not-allowed';
      case 'unavailable':
        return 'bg-slate-200 border-slate-400 text-slate-400 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-500 cursor-not-allowed';
      case 'female_only':
        return 'bg-pink-100 border-pink-500 text-pink-900 dark:bg-pink-950/40 dark:border-pink-600 dark:text-pink-200 hover:bg-pink-200';
      case 'booked_female':
        return 'bg-rose-50 border-rose-300 text-rose-400 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-400 cursor-not-allowed';
      case 'male_only':
        return 'bg-sky-100 border-sky-500 text-sky-900 dark:bg-sky-950/40 dark:border-sky-600 dark:text-sky-200 hover:bg-sky-200';
      case 'booked_male':
        return 'bg-blue-50 border-blue-300 text-blue-400 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-400 cursor-not-allowed';
      default:
        return 'bg-emerald-50 border-emerald-500 text-emerald-950 dark:bg-emerald-950/35 dark:border-emerald-600 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50';
    }
  };

  const renderDeck = (title: string, slots: SeatLayoutSlot[]) => {
    const rows = Array.from(new Set(slots.map((s) => s.row))).sort((a, b) => a - b);
    const colCount = bus.layoutType === 'sleeper' ? 4 : 5;

    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {/* Top Bus Windshield / Front Strip */}
        <div
          className="px-4 py-2.5 flex items-center justify-between text-xs font-semibold"
          style={{ backgroundColor: brand.primaryColor, color: brand.textOnPrimary }}
        >
          <span>{title}</span>
          <span className="inline-flex items-center gap-1.5 opacity-90">
            <DoorOpen className="w-3.5 h-3.5" />
            Entrance · Driver
          </span>
        </div>

        <div className="p-4 sm:p-5">
          {/* Driver Wheel Row */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-dashed border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">Window</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="2.2" />
                <path d="M12 14.2V21M3.5 9.5l6.5 2M20.5 9.5l-6.5 2" strokeLinecap="round" />
              </svg>
              {t.seats.driver}
            </span>
          </div>

          <div className="space-y-2.5 max-w-[300px] mx-auto">
            {rows.map((row) => (
              <div
                key={row}
                className="grid gap-2 items-center"
                style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: colCount }).map((_, colIdx) => {
                  const slot = slots.find((s) => s.row === row && s.col === colIdx);
                  if (!slot) {
                    return (
                      <div
                        key={`aisle-${row}-${colIdx}`}
                        className="text-center text-[9px] text-slate-300 dark:text-slate-700 select-none"
                        aria-hidden="true"
                      >
                        {row === 3 ? 'AISLE' : ''}
                      </div>
                    );
                  }
                  const cat = getEffectiveCategory(slot);
                  const blocked = isSeatBlocked(cat);
                  const isSelected = selectedSeats.includes(slot.code);
                  const price = bus.price + slot.priceOffset;
                  return (
                    <button
                      key={slot.code}
                      type="button"
                      onClick={() => toggleSeat(slot)}
                      disabled={blocked}
                      aria-pressed={isSelected}
                      title={`${slot.code} (${cat.replace('_', ' ')}) — ₹${price}`}
                      className={`${
                        slot.isSleeper ? 'h-[70px] rounded-xl' : 'h-12 rounded-lg'
                      } border-2 text-[11px] font-mono font-bold flex flex-col items-center justify-center transition-all relative ${getSeatClasses(
                        cat,
                        isSelected
                      )}`}
                    >
                      {/* Realistic pillow indicator for sleeper berths */}
                      {slot.isSleeper && (
                        <span
                          className={`absolute top-1.5 w-6 h-1.5 rounded-full ${
                            isSelected ? 'bg-blue-200' : 'bg-black/15 dark:bg-white/20'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span className={slot.isSleeper ? 'mt-2' : ''}>{slot.code}</span>
                      <span
                        className={`text-[10px] tabular-nums font-medium ${
                          isSelected ? 'text-blue-100' : 'opacity-80'
                        }`}
                      >
                        ₹{price}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const steps: { num: BookingStep; label: string }[] = [
    { num: 1, label: 'Select Seats' },
    { num: 2, label: 'Board/Drop Point' },
    { num: 3, label: 'Passenger Info' },
  ];

  return (
    <div className="pb-28">
      {/* Dedicated Top Navigation + 3-Step Booking Progress */}
      <div className="sticky top-16 z-30 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={step === 1 ? onBack : () => setStep((step - 1) as BookingStep)}
                className="h-9 w-9 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center shrink-0"
                aria-label={t.common.close}
              >
                <X className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                  <span>{cityLabel(bus.fromCity, lang)}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{cityLabel(bus.toCity, lang)}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {searchQuery.date} · {bus.departureTime} – {bus.arrivalTime}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => speakText(t.seats.seatGuideSpoken, lang)}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span className="hidden sm:inline">{t.seats.listenInstructions}</span>
            </button>
          </div>

          {/* 3-Step Booking Progress */}
          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
            {steps.map((s) => {
              const active = step === s.num;
              const done = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => {
                    if (s.num === 1 || (s.num <= 3 && selectedSeats.length > 0)) {
                      setStep(s.num);
                    }
                  }}
                  className="flex items-center justify-center sm:justify-start gap-2 text-left"
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                      done
                        ? 'bg-emerald-600 text-white'
                        : active
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </span>
                  <span
                    className={`text-xs font-semibold truncate ${
                      active
                        ? 'text-blue-700 dark:text-blue-400'
                        : done
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Consistent Bus Identity Strip */}
        <div
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <BusBrandLogo brand={brand} size={40} />
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
                {brand.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {brand.fleetModel} · {brand.colorSchemeLabel} · {bus.busNumber}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className="h-9 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-blue-700 dark:text-blue-400 inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:bg-blue-50 dark:hover:bg-blue-950/30"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>View Bus Details</span>
          </button>
        </div>

        {/* STEP 1: Select Seats */}
        {step === 1 && (
          <div className="space-y-6">
            {/* 8-Category Seat Availability & Colour Legend */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                {LEGEND_ITEMS.map((item) => (
                  <div key={item.key} className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded border-2 shrink-0 ${item.className}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile Deck Switcher with Swipe Hint */}
            {upperSlots.length > 0 && (
              <div className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 max-w-sm mx-auto">
                <button
                  type="button"
                  onClick={() => setActiveDeck('lower')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                    activeDeck === 'lower'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.seats.lowerDeck}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDeck('upper')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                    activeDeck === 'upper'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.seats.upperDeck}
                </button>
              </div>
            )}

            {/* Desktop side-by-side / Mobile swipeable deck container */}
            <div
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0].clientX;
              }}
              onTouchEnd={(e) => {
                if (upperSlots.length === 0 || touchStartX.current === null) return;
                const d = e.changedTouches[0].clientX - touchStartX.current;
                if (d < -50) setActiveDeck('upper');
                else if (d > 50) setActiveDeck('lower');
                touchStartX.current = null;
              }}
              className={`grid grid-cols-1 ${upperSlots.length > 0 ? 'lg:grid-cols-2' : 'max-w-md mx-auto'} gap-6`}
            >
              <div className={upperSlots.length > 0 && activeDeck !== 'lower' ? 'hidden lg:block' : 'block'}>
                {renderDeck(t.seats.lowerDeck, lowerSlots)}
              </div>
              {upperSlots.length > 0 && (
                <div className={activeDeck !== 'upper' ? 'hidden lg:block' : 'block'}>
                  {renderDeck(t.seats.upperDeck, upperSlots)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Boarding & Dropping Points */}
        {step === 2 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>{t.seats.boardingPoint}</span>
              </h2>
              {bus.boardingPoints.map((pt, idx) => (
                <label
                  key={pt}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    boardingPoint === pt
                      ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="boardingPoint"
                    checked={boardingPoint === pt}
                    onChange={() => setBoardingPoint(pt)}
                    className="mt-1 accent-blue-700"
                  />
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">{pt}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Pickup #{idx + 1} · {bus.departureTime}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-600" />
                <span>{t.seats.droppingPoint}</span>
              </h2>
              {bus.droppingPoints.map((pt, idx) => (
                <label
                  key={pt}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    droppingPoint === pt
                      ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="droppingPoint"
                    checked={droppingPoint === pt}
                    onChange={() => setDroppingPoint(pt)}
                    className="mt-1 accent-blue-700"
                  />
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">{pt}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Drop #{idx + 1} · {bus.arrivalTime}
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <div className="md:col-span-2">
              <BoardingMap
                fromCity={bus.fromCity}
                toCity={bus.toCity}
                boardingPoints={bus.boardingPoints}
                droppingPoints={bus.droppingPoints}
                selectedBoarding={boardingPoint}
                selectedDropping={droppingPoint}
              />
            </div>
          </div>
        )}

        {/* STEP 3: Passenger Info */}
        {step === 3 && (
          <div className="space-y-4 max-w-3xl mx-auto">
            <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              {t.seats.passengerDetails}
            </h2>
            {selectedSeats.map((seat) => {
              const p = passengerMap[seat] || { name: '', age: '', gender: 'male', phone: '' };
              const slot = slotMap.get(seat);
              return (
                <div
                  key={seat}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                      Seat {seat} · ₹{bus.price + (slot?.priceOffset || 0)}
                    </div>
                    {slot?.demoCategory === 'female_only' && (
                      <span className="text-xs font-semibold text-pink-700 dark:text-pink-400">Female only</span>
                    )}
                    {slot?.demoCategory === 'male_only' && (
                      <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">Male only</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder={t.seats.passengerName}
                      value={p.name}
                      onChange={(e) => updatePassenger(seat, 'name', e.target.value)}
                      className="h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <input
                      type="tel"
                      placeholder={t.seats.phone}
                      value={p.phone}
                      onChange={(e) => updatePassenger(seat, 'phone', e.target.value)}
                      className="h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white tabular-nums"
                    />
                    <input
                      type="number"
                      min={1}
                      max={120}
                      placeholder={t.seats.passengerAge}
                      value={p.age}
                      onChange={(e) => updatePassenger(seat, 'age', e.target.value)}
                      className="h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white tabular-nums"
                    />
                    <select
                      value={p.gender}
                      onChange={(e) => updatePassenger(seat, 'gender', e.target.value)}
                      className="h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="male">{t.seats.male}</option>
                      <option value="female">{t.seats.female}</option>
                      <option value="other">{t.seats.other}</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Fixed Bottom Booking Summary Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_24px_rgba(15,23,42,0.08)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {selectedSeats.length > 0
                ? `${selectedSeats.length} ${t.common.seats}: ${selectedSeats.join(', ')}`
                : t.seats.noSeatsSelected}
            </div>
            <div className="font-mono font-bold text-xl sm:text-2xl text-slate-900 dark:text-white tabular-nums">
              ₹{totalAmount}
            </div>
          </div>

          <button
            type="button"
            onClick={handleContinue}
            className="h-12 px-6 sm:px-8 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            {step === 3 ? t.seats.proceedToPay : 'Continue'}
          </button>
        </div>
      </div>

      {/* Slide-Up Bus Details Sheet (hide duplicate Select Seats CTA inside seat screen) */}
      <BusDetailsSheet
        open={detailsOpen}
        bus={bus}
        lang={lang}
        onClose={() => setDetailsOpen(false)}
        onSelectSeats={() => {}}
        hideSelectCta
      />
    </div>
  );
}
