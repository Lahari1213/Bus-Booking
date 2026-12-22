import { useState, useEffect } from 'react';
import {
  X,
  Star,
  Snowflake,
  Zap,
  Lamp,
  BedDouble,
  Droplets,
  Wifi,
  Tv,
  CalendarClock,
  ShieldCheck,
  Tag,
  Info,
  ArrowRight,
} from 'lucide-react';
import type { BusItem, LanguageCode } from '../types';
import { getBusBrand } from '../data/branding';
import { cityLabel } from '../data/catalog';
import { getDict } from '../i18n';
import { BusBrandLogo } from './BusBrandVisual';
import { BusGallery } from './BusGallery';

interface BusDetailsSheetProps {
  open: boolean;
  bus: BusItem | null;
  lang: LanguageCode;
  onClose: () => void;
  onSelectSeats: (bus: BusItem) => void;
  hideSelectCta?: boolean;
}

function getAmenityIcon(label: string) {
  const k = label.toLowerCase();
  if (k.includes('ac') || k.includes('air')) return <Snowflake className="w-4 h-4 text-blue-700 dark:text-blue-400" />;
  if (k.includes('charg') || k.includes('usb')) return <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
  if (k.includes('light')) return <Lamp className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />;
  if (k.includes('blanket') || k.includes('pillow')) return <BedDouble className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
  if (k.includes('water')) return <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
  if (k.includes('wi-fi') || k.includes('wifi')) return <Wifi className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
  return <Tv className="w-4 h-4 text-slate-600 dark:text-slate-300" />;
}

export function BusDetailsSheet({
  open,
  bus,
  lang,
  onClose,
  onSelectSeats,
  hideSelectCta = false,
}: BusDetailsSheetProps) {
  const t = getDict(lang);
  const [activeTab, setActiveTab] = useState<'highlights' | 'cancellation' | 'reschedule'>('highlights');

  useEffect(() => {
    if (!open) return;
    setActiveTab('highlights');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onEsc);
    };
  }, [open, onClose]);

  if (!open || !bus) return null;
  const brand = getBusBrand(bus);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-Up Bottom Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${brand.name} details`}
        className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-t-3xl border-t border-x border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden transition-transform duration-200"
      >
        {/* Top Handle & Close Bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 pt-3 pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BusBrandLogo brand={brand} size={36} />
            <div className="min-w-0">
              <div className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
                {brand.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {brand.colorSchemeLabel} · Demo Operator · {bus.busNumber}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center shrink-0"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Top Horizontal Bus Photo Gallery */}
          <BusGallery bus={bus} brand={brand} compact />

          {/* Operator Key Metrics Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-200 dark:border-slate-800">
            <div>
              <div className="font-mono font-bold text-xl text-slate-900 dark:text-white tabular-nums flex items-center gap-2">
                <span>{bus.departureTime}</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span>{bus.arrivalTime}</span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {cityLabel(bus.fromCity, lang)} → {cityLabel(bus.toCity, lang)} · {bus.duration} · {bus.busType}
              </div>
            </div>
            <div className="flex items-center gap-5 text-sm">
              <div className="text-right">
                <div className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  <Star className="w-4 h-4 fill-current" />
                  <span>{bus.rating.toFixed(1)}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Demo rating</div>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {bus.totalSeats}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.search.seatsLeft}</div>
              </div>
            </div>
          </div>

          {/* Three Horizontally Scrollable Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
            {([
              ['highlights', 'Highlights'],
              ['cancellation', 'Cancellation Policy'],
              ['reschedule', 'Reschedule Policy'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  activeTab === id
                    ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab Panel 1: Highlights */}
          {activeTab === 'highlights' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-2">
                  Coach & Operator
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {brand.fleetModel} operated by <strong>{brand.name}</strong> ({brand.colorSchemeLabel}). {brand.tagline}. This is a fictional demonstration operator — all media and ratings shown here are illustrative.
                </p>
              </div>

              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-3">
                  Amenities (Demo Information)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {bus.amenities.map((am) => (
                    <div
                      key={am}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-medium text-slate-800 dark:text-slate-200"
                    >
                      {getAmenityIcon(am)}
                      <span>{am}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-2.5 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <span>Special Offers</span>
                </h3>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  {brand.offers.map((offer) => (
                    <li key={offer} className="flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{offer}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-2.5 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-slate-500" />
                  <span>Travel Notes</span>
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-disc pl-5">
                  {brand.travelNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Tab Panel 2: Cancellation Policy Table */}
          {activeTab === 'cancellation' && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Time before journey</th>
                      <th className="py-3 px-4 font-semibold">Cancellation charge</th>
                      <th className="py-3 px-4 font-semibold text-right">Refund %</th>
                      <th className="py-3 px-4 font-semibold">Free cancel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {brand.cancellationSlabs.map((slab) => (
                      <tr key={slab.window}>
                        <td className="py-3 px-4 text-slate-800 dark:text-slate-200">{slab.window}</td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{slab.charge}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {slab.refundPercent}%
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          {slab.freeCancel ? 'Eligible' : 'Not eligible'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Policy shown reflects {brand.name} demonstration terms. Refunds remain marked Processing until confirmed by the payment gateway.
              </p>
            </div>
          )}

          {/* Tab Panel 3: Reschedule Policy */}
          {activeTab === 'reschedule' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-4">
                <div className="flex items-center gap-2.5">
                  <CalendarClock className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
                  <div className="font-display font-bold text-base text-slate-900 dark:text-white">
                    {brand.reschedule.eligible ? 'Rescheduling Available' : 'Rescheduling Not Eligible'}
                  </div>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Time cutoff</dt>
                    <dd className="font-medium text-slate-900 dark:text-white mt-0.5">{brand.reschedule.cutoff}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Applicable charges</dt>
                    <dd className="font-medium text-slate-900 dark:text-white mt-0.5">{brand.reschedule.fee}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Rescheduling options</dt>
                    <dd className="font-medium text-slate-900 dark:text-white mt-0.5">{brand.reschedule.options}</dd>
                  </div>
                </dl>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Illustrative operator policy for demonstration purposes. Final terms depend on the booked fare class.
              </p>
            </div>
          )}
        </div>

        {/* Sticky Bottom CTA */}
        {!hideSelectCta && (
          <div className="px-5 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 shrink-0">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.search.perSeat}</div>
              <div className="font-mono font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
                ₹{bus.price}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSeats(bus);
              }}
              className="h-12 px-7 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm transition-colors whitespace-nowrap"
            >
              {t.search.selectSeats}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
