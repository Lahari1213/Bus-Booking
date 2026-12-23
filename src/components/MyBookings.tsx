import { useEffect, useState } from 'react';
import { MapPin, Ticket, XCircle, AlertCircle, Tag, Copy, Check } from 'lucide-react';
import { cityLabel } from '../data/catalog';
import { getBusBrand } from '../data/branding';
import { DEFAULT_OFFERS, isOfferActiveToday } from '../data/offers';
import { BusBrandLogo } from './BusBrandVisual';
import { getDict } from '../i18n';
import { safeFetchJson } from '../utils/api';
import {
  cancelBookingInFirestore,
  fetchUserBookings,
  fetchUserCancellations,
  fetchUserPayments,
  loadLocalDemoBookings,
} from '../lib/store';
import type {
  BookingRecord,
  CancellationItem,
  LanguageCode,
  PaymentHistoryItem,
  UserProfile,
} from '../types';

interface MyBookingsProps {
  lang: LanguageCode;
  user: UserProfile | null;
  onSignIn: () => void;
  onFindBus: () => void;
  onViewTicket: (booking: BookingRecord) => void;
  onTrackBus: (routeKey: string) => void;
  onRefreshNotifications: () => void;
}

export function MyBookings({
  lang,
  user,
  onSignIn,
  onFindBus,
  onViewTicket,
  onTrackBus,
  onRefreshNotifications,
}: MyBookingsProps) {
  const t = getDict(lang);
  const [tab, setTab] = useState<'upcoming' | 'completed' | 'cancelled' | 'payments' | 'offers'>('upcoming');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [payments, setPayments] = useState<PaymentHistoryItem[]>([]);
  const [cancellations, setCancellations] = useState<CancellationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<BookingRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busyCancel, setBusyCancel] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const activeOffers = DEFAULT_OFFERS.filter((o) => isOfferActiveToday(o));
  const referralCode = `BUSGO-${user?.uid.slice(0, 5).toUpperCase() || 'DEMO'}`;

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [b, p, c] = await Promise.all([
        fetchUserBookings(user.uid).catch(() => [] as BookingRecord[]),
        fetchUserPayments(user.uid).catch(() => [] as PaymentHistoryItem[]),
        fetchUserCancellations(user.uid).catch(() => [] as CancellationItem[]),
      ]);
      const localDemos = loadLocalDemoBookings(user.uid);
      const seen = new Set(b.map((item) => item.bookingId));
      const merged = [...b, ...localDemos.filter((d) => !seen.has(d.bookingId))];
      setBookings(merged);
      setPayments(p);
      setCancellations(c);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <Ticket className="w-12 h-12 text-blue-700 dark:text-blue-400 mx-auto mb-4" />
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white mb-2">
          {t.bookings.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">{t.bookings.signInPrompt}</p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
        >
          {t.nav.signIn}
        </button>
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const upcomingList = bookings.filter((b) => b.bookingStatus === 'confirmed' && b.journeyDate >= today);
  const completedList = bookings.filter(
    (b) => b.bookingStatus === 'completed' || (b.bookingStatus === 'confirmed' && b.journeyDate < today)
  );
  const cancelledList = bookings.filter((b) => b.bookingStatus === 'cancelled');

  const estimateRefund = (b: BookingRecord) => {
    const dep = new Date(`${b.journeyDate}T${b.departureTime}:00`);
    const hoursDiff = (dep.getTime() - Date.now()) / (1000 * 60 * 60);
    const pct = hoursDiff > 24 ? 80 : hoursDiff > 12 ? 50 : 25;
    return { pct, amount: Math.round((b.totalAmount * pct) / 100) };
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setBusyCancel(true);
    try {
      const { pct, amount } = estimateRefund(cancelTarget);
      // Initiate server refund request (strictly stays processing until gateway confirms)
      await safeFetchJson('/api/payments/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: cancelTarget.paymentId,
          refundAmount: amount,
          originalAmount: cancelTarget.totalAmount,
        }),
      });

      await cancelBookingInFirestore({
        booking: cancelTarget,
        reason: cancelReason.trim() || 'Passenger requested cancellation',
        refundPercent: pct,
        refundAmount: amount,
        lang,
        notifTitle: t.notifications.bookingCancelled,
        notifMessage: `${cancelTarget.bookingId}: ₹${amount} (${t.bookings.refundStatus}: processing)`,
      });

      setCancelTarget(null);
      setCancelReason('');
      await loadData();
      onRefreshNotifications();
    } finally {
      setBusyCancel(false);
    }
  };

  const activeList = tab === 'upcoming' ? upcomingList : tab === 'completed' ? completedList : cancelledList;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
          {t.bookings.title}
        </h1>
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
          {([
            ['upcoming', `${t.bookings.upcoming} (${upcomingList.length})`],
            ['completed', `${t.bookings.completed} (${completedList.length})`],
            ['cancelled', `${t.bookings.cancelled} (${cancelledList.length})`],
            ['payments', `${t.bookings.payments} (${payments.length})`],
            ['offers', `Coupons & Rewards`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact User Dashboard Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.bookings.upcoming}</div>
          <div className="font-mono font-bold text-2xl text-slate-900 dark:text-white tabular-nums mt-0.5">
            {upcomingList.length}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Refunds Processing</div>
          <div className="font-mono font-bold text-2xl text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
            {cancellations.filter((c) => c.refundStatus === 'processing').length}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Loyalty Points (demo rule: 10/trip)</div>
          <div className="font-mono font-bold text-2xl text-[#1b5ff5] dark:text-blue-400 tabular-nums mt-0.5">
            {bookings.filter((b) => b.bookingStatus !== 'cancelled').length * 10}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Referral Code</div>
          <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-1.5 flex items-center justify-between gap-2">
            <span>{referralCode}</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(referralCode);
                  setCopiedCode(referralCode);
                  setTimeout(() => setCopiedCode(null), 1800);
                } catch {
                  // Ignore
                }
              }}
              className="text-[#1b5ff5] dark:text-blue-400"
              aria-label="Copy referral code"
            >
              {copiedCode === referralCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">{t.common.loading}</div>
      ) : tab === 'offers' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeOffers.map((o) => (
            <div key={o.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#1b5ff5] dark:text-blue-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  <span className="uppercase">{o.scope} · Sample</span>
                </div>
                <div className="font-display font-bold text-base text-slate-900 dark:text-white mt-1">
                  {o.title}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Min ₹{o.minAmount} · Max ₹{o.maxDiscount} · Valid till {o.endDate}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">{o.code}</span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(o.code);
                      setCopiedCode(o.code);
                      setTimeout(() => setCopiedCode(null), 1800);
                    } catch {
                      // Ignore
                    }
                  }}
                  className="text-xs font-semibold text-[#1b5ff5] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  {copiedCode === o.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode === o.code ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'payments' ? (
        payments.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.bookings.noBookings}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4">Payment ID</th>
                  <th className="py-3 px-4">{t.ticket.bookingId}</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">{t.payment.amountToPay}</th>
                  <th className="py-3 px-4">{t.ticket.paymentStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments.map((p) => (
                  <tr key={p.paymentId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs text-slate-800 dark:text-slate-200">{p.paymentId}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400">{p.bookingId}</td>
                    <td className="py-3 px-4 uppercase text-xs">{p.method}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">₹{p.amount}</td>
                    <td className="py-3 px-4 text-xs text-emerald-700 dark:text-emerald-400">
                      {p.status} {p.isSandbox ? '(Sandbox)' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeList.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">{t.bookings.noBookings}</p>
          <button
            type="button"
            onClick={onFindBus}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            {t.bookings.findBus}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((b) => {
            const cRec = cancellations.find((c) => c.bookingId === b.bookingId);
            const brand = getBusBrand(b.operatorName);
            return (
              <div
                key={b.bookingId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
              >
                <div
                  className="h-1.5 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${brand.primaryColor} 0%, ${brand.primaryColor} 70%, ${brand.secondaryColor} 100%)`,
                  }}
                />
                <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <BusBrandLogo brand={brand} size={42} />
                    <div className="space-y-1 min-w-0">
                      <div className="font-display font-bold text-lg text-slate-900 dark:text-white">
                        {cityLabel(b.fromCity, lang)} → {cityLabel(b.toCity, lang)}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {b.operatorName} · {brand.colorSchemeLabel} · {b.journeyDate} · {b.departureTime} · {t.ticket.seats}: {b.seatNumbers.join(', ')}
                      </div>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {t.ticket.bookingId}: {b.bookingId} · ₹{b.totalAmount} · {b.bookingStatus}
                      </div>
                      {cRec && (
                        <div className="text-xs text-amber-700 dark:text-amber-400 pt-1">
                          {t.bookings.refundStatus}: {cRec.refundStatus} · {t.bookings.refundAmount}: ₹{cRec.refundAmount} ({cRec.refundPercent}%)
                        </div>
                      )}
                    </div>
                  </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onViewTicket(b)}
                    className="h-10 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    {t.bookings.viewTicket}
                  </button>
                  {b.bookingStatus === 'confirmed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onTrackBus(b.routeKey || `${b.fromCity}-${b.toCity}`.toLowerCase())}
                        className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <MapPin className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                        <span>{t.bookings.trackBus}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelTarget(b)}
                        className="h-10 px-4 rounded-xl border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{t.bookings.cancelBooking}</span>
                      </button>
                    </>
                  )}
                </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancellation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              {t.bookings.cancelBooking}
            </h2>
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold mb-0.5">{t.bookings.cancelRuleTitle}</div>
                <p>{t.bookings.cancelRuleText}</p>
              </div>
            </div>
            <div className="text-sm flex justify-between py-2 border-y border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">{t.bookings.refundAmount}</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                ₹{estimateRefund(cancelTarget).amount} ({estimateRefund(cancelTarget).pct}%)
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.bookings.refundProcessingNote}</p>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t.bookings.cancelReason}
              rows={2}
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="flex-1 h-11 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                {t.bookings.keepBooking}
              </button>
              <button
                type="button"
                disabled={busyCancel}
                onClick={handleConfirmCancel}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                {t.bookings.confirmCancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
