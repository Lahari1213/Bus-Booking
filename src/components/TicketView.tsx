import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Printer,
  Share2,
  MapPin,
  Volume2,
  ArrowRight,
} from 'lucide-react';
import { cityLabel } from '../data/catalog';
import { getBusBrand } from '../data/branding';
import { BusBrandLogo, BusLiveryView } from './BusBrandVisual';
import { getDict } from '../i18n';
import type { BookingRecord, LanguageCode } from '../types';
import { downloadTicketPdf, generateQrDataUrl } from '../utils/ticketPdf';
import { speakText } from '../utils/voice';

interface TicketViewProps {
  lang: LanguageCode;
  booking: BookingRecord;
  onTrackBus: (routeKey: string) => void;
  onViewBookings: () => void;
}

export function TicketView({ lang, booking, onTrackBus, onViewBookings }: TicketViewProps) {
  const t = getDict(lang);
  const brand = getBusBrand(booking.operatorName);
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    generateQrDataUrl(booking.qrPayload).then(setQrUrl).catch(() => {});
  }, [booking.qrPayload]);

  const spokenSummary = `${t.ticket.spokenPrefix} ${cityLabel(booking.fromCity, lang)} to ${cityLabel(booking.toCity, lang)}. ${t.ticket.journeyDate} ${booking.journeyDate}. ${t.ticket.departure} ${booking.departureTime}. ${t.ticket.seats} ${booking.seatNumbers.join(', ')}.`;

  const handleShare = async () => {
    const shareText = `BusGo Ticket ${booking.bookingId}: ${booking.fromCity} → ${booking.toCity} on ${booking.journeyDate} at ${booking.departureTime}. Seats: ${booking.seatNumbers.join(', ')}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'BusGo Ticket', text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Cancelled share
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {/* Confirmation Banner */}
      <div className="no-print mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
              {t.ticket.confirmedTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {t.ticket.bookingId}: {booking.bookingId}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => speakText(spokenSummary, lang)}
          className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 w-fit"
        >
          <Volume2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>{t.ticket.listenConfirmation}</span>
        </button>
      </div>

      {/* Printable Digital Ticket Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div
          className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{
            backgroundColor: brand.primaryColor,
            color: brand.textOnPrimary,
          }}
        >
          <div className="flex items-start gap-3.5">
            <BusBrandLogo brand={brand} size={46} onDark />
            <div>
              <div className="text-xs opacity-85 mb-1">
                BusGo · {booking.operatorName} · {brand.colorSchemeLabel}
              </div>
              <div className="font-display font-extrabold text-2xl flex items-center gap-2.5 flex-wrap">
                <span>{cityLabel(booking.fromCity, lang)}</span>
                <ArrowRight className="w-5 h-5" style={{ color: brand.accentColor }} />
                <span>{cityLabel(booking.toCity, lang)}</span>
              </div>
              <div className="text-xs opacity-85 mt-1 tabular-nums">
                {booking.busNumber} · {brand.fleetModel}
              </div>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <div className="text-xs opacity-80">{t.ticket.journeyDate}</div>
            <div className="font-mono font-bold text-lg tabular-nums">{booking.journeyDate}</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: brand.accentColor }}>
              {t.ticket.paidVerified}
            </div>
          </div>
        </div>
        <div
          className="h-1.5 w-full"
          style={{
            background: `linear-gradient(90deg, ${brand.secondaryColor} 0%, ${brand.accentColor} 100%)`,
          }}
        />
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-6 py-2 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:w-56 shrink-0 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
            <BusLiveryView
              bus={{
                fromCity: booking.fromCity,
                toCity: booking.toCity,
                busNumber: booking.busNumber,
              }}
              brand={brand}
              angle="side"
              compact
            />
          </div>
          <div className="text-center sm:text-left text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
            <div className="font-semibold text-slate-900 dark:text-white">
              {brand.name} · {brand.tagline}
            </div>
            <div>
              Exterior: {brand.colorSchemeLabel} · Bus No. {booking.busNumber}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Illustrative demo operator & livery matched to your selected coach
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.ticket.departure}</div>
              <div className="font-mono font-bold text-lg text-slate-900 dark:text-white tabular-nums">
                {booking.departureTime}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.ticket.arrival}</div>
              <div className="font-mono font-bold text-lg text-slate-900 dark:text-white tabular-nums">
                {booking.arrivalTime}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.ticket.seats}</div>
              <div className="font-mono font-bold text-lg text-blue-700 dark:text-blue-400">
                {booking.seatNumbers.join(', ')}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.ticket.totalPaid}</div>
              <div className="font-mono font-bold text-lg text-slate-900 dark:text-white tabular-nums">
                ₹{booking.totalAmount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-slate-200 dark:border-slate-800 text-sm">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.ticket.boarding}</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{booking.boardingPoint}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.ticket.dropping}</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{booking.droppingPoint}</div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              {t.ticket.passengerName}
            </div>
            <div className="space-y-1.5">
              {booking.passengers.map((p) => (
                <div
                  key={p.seatNumber}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm py-1.5 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0"
                >
                  <span className="font-medium text-slate-900 dark:text-white">
                    {p.name} · {p.age} · {p.gender}
                  </span>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    Seat {p.seatNumber} · {p.phone}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Verification QR */}
          <div className="flex flex-col sm:flex-row items-center gap-5 pt-4 border-t border-slate-200 dark:border-slate-800">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="Ticket verification QR code"
                className="w-32 h-32 rounded-xl border border-slate-200 bg-white p-1.5 shrink-0"
              />
            ) : (
              <div className="w-32 h-32 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse shrink-0" />
            )}
            <div className="text-center sm:text-left space-y-1">
              <div className="font-semibold text-sm text-slate-900 dark:text-white">
                {t.ticket.scanToVerify}
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {t.ticket.bookingId}: {booking.bookingId}
              </div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Payment: {booking.paymentId}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="no-print mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => downloadTicketPdf(booking, lang)}
          className="h-11 px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>{t.ticket.downloadPdf}</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="h-11 px-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Printer className="w-4 h-4" />
          <span>{t.ticket.printTicket}</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="h-11 px-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Share2 className="w-4 h-4" />
          <span>{copied ? t.ticket.sharedSuccess : t.ticket.shareTicket}</span>
        </button>
        <button
          type="button"
          onClick={() => onTrackBus(booking.routeKey || `${booking.fromCity}-${booking.toCity}`.toLowerCase())}
          className="h-11 px-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>{t.ticket.trackBus}</span>
        </button>
        <button
          type="button"
          onClick={onViewBookings}
          className="h-11 px-5 rounded-xl text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline ml-auto"
        >
          {t.ticket.viewBookings}
        </button>
      </div>
    </div>
  );
}
