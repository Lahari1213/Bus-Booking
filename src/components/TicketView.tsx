import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Printer,
  Share2,
  MapPin,
  Volume2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { cityLabel } from '../data/catalog';
import { getBusBrand } from '../data/branding';
import { BusBrandLogo, BusLiveryView } from './BusBrandVisual';
import { getDict } from '../i18n';
import type { BookingRecord, LanguageCode } from '../types';
import { downloadTicketPdf, generateQrDataUrl } from '../utils/ticketPdf';
import { speakText } from '../utils/voice';
import { DEMO_PAYMENT_BANNER } from '../utils/demoMode';

interface TicketViewProps {
  lang: LanguageCode;
  booking: BookingRecord;
  onTrackBus: (routeKey: string) => void;
  onViewBookings: () => void;
}

export function TicketView({ lang, booking, onTrackBus, onViewBookings }: TicketViewProps) {
  const t = getDict(lang);

  // Defensive field normalization so TicketView can never crash or go blank on partial records
  const safeOperator = booking?.operatorName || 'Royal Express';
  const safeFrom = booking?.fromCity || 'Tirupati';
  const safeTo = booking?.toCity || 'Bengaluru';
  const safeBusNumber = booking?.busNumber || 'AP03-DEMO';
  const safeDate = booking?.journeyDate || new Date().toISOString().split('T')[0];
  const safeSeats = Array.isArray(booking?.seatNumbers) ? booking.seatNumbers : [];
  const safePassengers = Array.isArray(booking?.passengers) ? booking.passengers : [];
  const safeAmount = Number.isFinite(Number(booking?.totalAmount)) ? Number(booking.totalAmount) : 0;
  const safeQrPayload = booking?.qrPayload || `BusGo:${booking?.bookingId || 'DEMO'}`;
  const safeRouteKey = booking?.routeKey || `${safeFrom}-${safeTo}`.toLowerCase();

  const brand = getBusBrand(safeOperator);
  const [qrUrl, setQrUrl] = useState('');
  const [qrFailed, setQrFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    let active = true;
    setQrFailed(false);
    generateQrDataUrl(safeQrPayload)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrFailed(true);
      });
    return () => {
      active = false;
    };
  }, [safeQrPayload]);

  const spokenSummary = `${t.ticket.spokenPrefix} ${cityLabel(safeFrom, lang)} to ${cityLabel(safeTo, lang)}. ${t.ticket.journeyDate} ${safeDate}. ${t.ticket.departure} ${booking?.departureTime || ''}. ${t.ticket.seats} ${safeSeats.join(', ')}.`;

  const handleShare = async () => {
    const shareText = `BusGo Demo Ticket ${booking.bookingId}: ${safeFrom} → ${safeTo} on ${safeDate} at ${booking?.departureTime || ''}. Seats: ${safeSeats.join(', ')}.`;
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
            <h1 className="font-display font-bold text-2xl text-[#0e1c36] dark:text-white">
              {t.ticket.confirmedTitle}
            </h1>
            <p className="text-xs text-[#5b687f] dark:text-slate-400 font-mono">
              {t.ticket.bookingId}: {booking.bookingId}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => speakText(spokenSummary, lang)}
          className="h-10 px-4 rounded-xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] text-sm font-medium text-[#0e1c36] dark:text-slate-200 hover:border-[#1b5ff5] inline-flex items-center gap-2 w-fit"
        >
          <Volume2 className="w-4 h-4 text-[#1b5ff5] dark:text-blue-400" />
          <span>{t.ticket.listenConfirmation}</span>
        </button>
      </div>

      {/* Explicit Demo Payment Disclosure */}
      <div className="mb-5 px-4 py-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/35 text-xs sm:text-sm font-medium text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
        <div>
          <span>{DEMO_PAYMENT_BANNER} This ticket is a confirmed demo booking for testing and presentation.</span>
          {booking.isLocalDemo && (
            <span className="block text-[11px] opacity-90 mt-1">
              Saved locally in this browser because cloud sync was unavailable (your PDF ticket and My Bookings history are still ready).
            </span>
          )}
        </div>
      </div>

      {/* Printable Digital Ticket Card */}
      <div className="bg-[#fbf7ef] dark:bg-[#0f1a30] border border-[#dcd2bf] dark:border-[#223252] rounded-2xl overflow-hidden shadow-sm">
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
                BusGo · {safeOperator} · {brand.colorSchemeLabel}
              </div>
              <div className="font-display font-extrabold text-2xl flex items-center gap-2.5 flex-wrap">
                <span>{cityLabel(safeFrom, lang)}</span>
                <ArrowRight className="w-5 h-5" style={{ color: brand.accentColor }} />
                <span>{cityLabel(safeTo, lang)}</span>
              </div>
              <div className="text-xs opacity-85 mt-1 tabular-nums">
                {safeBusNumber} · {brand.fleetModel}
              </div>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <div className="text-xs opacity-80">{t.ticket.journeyDate}</div>
            <div className="font-mono font-bold text-lg tabular-nums">{safeDate}</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: brand.accentColor }}>
              Demo Booking Confirmed
            </div>
          </div>
        </div>
        <div
          className="h-1.5 w-full"
          style={{
            background: `linear-gradient(90deg, ${brand.secondaryColor} 0%, ${brand.accentColor} 100%)`,
          }}
        />
        <div className="border-b border-[#e5dcc9] dark:border-[#1d2f4f] bg-[#f5f0e6] dark:bg-[#09152b] px-6 py-2.5 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:w-56 shrink-0 rounded-lg overflow-hidden border border-[#dcd2bf] dark:border-[#223252]">
            <BusLiveryView
              bus={{
                fromCity: safeFrom,
                toCity: safeTo,
                busNumber: safeBusNumber,
              }}
              brand={brand}
              angle="side"
              compact
            />
          </div>
          <div className="text-center sm:text-left text-xs text-[#5b687f] dark:text-slate-400 space-y-0.5">
            <div className="font-semibold text-[#0e1c36] dark:text-white">
              {brand.name} · {brand.tagline}
            </div>
            <div>
              Exterior: {brand.colorSchemeLabel} · Bus No. {safeBusNumber}
            </div>
            <div className="text-[11px] opacity-80">
              Illustrative demo operator & livery matched to your selected coach
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-xs text-[#5b687f] dark:text-slate-400">{t.ticket.departure}</div>
              <div className="font-mono font-bold text-lg text-[#0e1c36] dark:text-white tabular-nums">
                {booking.departureTime || '--:--'}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5b687f] dark:text-slate-400">{t.ticket.arrival}</div>
              <div className="font-mono font-bold text-lg text-[#0e1c36] dark:text-white tabular-nums">
                {booking.arrivalTime || '--:--'}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5b687f] dark:text-slate-400">{t.ticket.seats}</div>
              <div className="font-mono font-bold text-lg text-[#1b5ff5] dark:text-blue-400">
                {safeSeats.join(', ') || '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5b687f] dark:text-slate-400">{t.ticket.totalPaid}</div>
              <div className="font-mono font-bold text-lg text-[#0e1c36] dark:text-white tabular-nums">
                ₹{safeAmount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-[#e5dcc9] dark:border-[#1d2f4f] text-sm">
            <div>
              <div className="text-xs text-[#5b687f] dark:text-slate-400">{t.ticket.boarding}</div>
              <div className="font-semibold text-[#0e1c36] dark:text-white mt-0.5">
                {booking.boardingPoint || `${safeFrom} Main Stand`}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5b687f] dark:text-slate-400">{t.ticket.dropping}</div>
              <div className="font-semibold text-[#0e1c36] dark:text-white mt-0.5">
                {booking.droppingPoint || `${safeTo} Main Stand`}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#5b687f] dark:text-slate-400 mb-2">
              {t.ticket.passengerName}
            </div>
            <div className="space-y-1.5">
              {safePassengers.length === 0 ? (
                <div className="text-sm text-[#5b687f] dark:text-slate-400">Passenger details recorded with booking.</div>
              ) : (
                safePassengers.map((p, idx) => (
                  <div
                    key={p.seatNumber || idx}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm py-1.5 border-b border-[#e5dcc9] dark:border-[#1d2f4f] last:border-b-0"
                  >
                    <span className="font-medium text-[#0e1c36] dark:text-white">
                      {p.name || 'Passenger'} · {p.age || '-'} · {p.gender || '-'}
                    </span>
                    <span className="font-mono text-xs text-[#5b687f] dark:text-slate-400 tabular-nums">
                      Seat {p.seatNumber || '-'} · {p.phone || '-'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Verification QR */}
          <div className="flex flex-col sm:flex-row items-center gap-5 pt-4 border-t border-[#e5dcc9] dark:border-[#1d2f4f]">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="Ticket verification QR code"
                className="w-32 h-32 rounded-xl border border-slate-200 bg-white p-1.5 shrink-0"
              />
            ) : qrFailed ? (
              <div className="w-32 h-32 rounded-xl border border-[#dcd2bf] dark:border-[#223252] bg-[#f5f0e6] dark:bg-[#09152b] flex items-center justify-center text-[11px] text-center p-2 text-[#5b687f] dark:text-slate-400 shrink-0">
                QR ready inside PDF
              </div>
            ) : (
              <div className="w-32 h-32 rounded-xl bg-[#e5dcc9] dark:bg-[#16294a] animate-pulse shrink-0" />
            )}
            <div className="text-center sm:text-left space-y-1">
              <div className="font-semibold text-sm text-[#0e1c36] dark:text-white">
                {t.ticket.scanToVerify}
              </div>
              <div className="text-xs font-mono text-[#5b687f] dark:text-slate-400">
                {t.ticket.bookingId}: {booking.bookingId}
              </div>
              <div className="text-xs font-mono text-[#5b687f] dark:text-slate-400">
                Payment: {booking.paymentId || 'DEMO'}
              </div>
              <div className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                {DEMO_PAYMENT_BANNER}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="no-print mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={downloadingPdf}
          onClick={async () => {
            setPdfError(null);
            setDownloadingPdf(true);
            try {
              await downloadTicketPdf(booking, lang);
            } catch (err) {
              setPdfError(
                err instanceof Error
                  ? err.message
                  : 'Could not generate PDF ticket. Please try Print.'
              );
            } finally {
              setDownloadingPdf(false);
            }
          }}
          className="h-11 px-5 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          <span>{downloadingPdf ? 'Generating PDF...' : t.ticket.downloadPdf}</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="h-11 px-5 rounded-xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] text-[#0e1c36] dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 hover:border-[#1b5ff5]"
        >
          <Printer className="w-4 h-4" />
          <span>{t.ticket.printTicket}</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="h-11 px-5 rounded-xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] text-[#0e1c36] dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 hover:border-[#1b5ff5]"
        >
          <Share2 className="w-4 h-4" />
          <span>{copied ? t.ticket.sharedSuccess : t.ticket.shareTicket}</span>
        </button>
        <button
          type="button"
          onClick={() => onTrackBus(safeRouteKey)}
          className="h-11 px-5 rounded-xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] text-[#0e1c36] dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 hover:border-[#1b5ff5]"
        >
          <MapPin className="w-4 h-4 text-[#1b5ff5] dark:text-blue-400" />
          <span>{t.ticket.trackBus}</span>
        </button>
        <button
          type="button"
          onClick={onViewBookings}
          className="h-11 px-5 rounded-xl text-sm font-semibold text-[#1b5ff5] dark:text-blue-400 hover:underline ml-auto"
        >
          {t.ticket.viewBookings}
        </button>
      </div>
      {pdfError && (
        <p className="no-print mt-3 text-xs font-medium text-red-600 dark:text-red-400">{pdfError}</p>
      )}
    </div>
  );
}
