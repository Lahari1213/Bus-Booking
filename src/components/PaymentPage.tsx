import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Volume2,
  QrCode,
  Smartphone,
  CreditCard,
  AlertCircle,
  Clock,
  XCircle,
} from 'lucide-react';
import { cityLabel } from '../data/catalog';
import { getBusBrand } from '../data/branding';
import { DEFAULT_OFFERS, getActiveOffersForBus, type BusOffer } from '../data/offers';
import { BusBrandLogo } from './BusBrandVisual';
import { getDict } from '../i18n';
import type {
  BookingRecord,
  BusItem,
  LanguageCode,
  PassengerDetail,
  SearchQuery,
  UserProfile,
} from '../types';
import { generateQrDataUrl } from '../utils/ticketPdf';
import { speakText } from '../utils/voice';
import { commitBookingWithSeatLocks, makeSafeId } from '../lib/store';

interface PaymentPageProps {
  lang: LanguageCode;
  user: UserProfile | null;
  bus: BusItem;
  searchQuery: SearchQuery;
  seatNumbers: string[];
  passengers: PassengerDetail[];
  boardingPoint: string;
  droppingPoint: string;
  totalAmount: number;
  onBack: () => void;
  onRequireAuth: () => void;
  onBookingConfirmed: (booking: BookingRecord) => void;
}

type PaymentMethod = 'qr' | 'upi' | 'gpay' | 'phonepe' | 'paytm' | 'card';

interface OrderInfo {
  orderId: string;
  bookingRef: string;
  baseAmount?: number;
  discountAmount?: number;
  appliedCoupon?: string;
  amount: number;
  verificationToken: string;
  upiUri: string;
  provider: string;
}

export function PaymentPage({
  lang,
  user,
  bus,
  searchQuery,
  seatNumbers,
  passengers,
  boardingPoint,
  droppingPoint,
  totalAmount,
  onBack,
  onRequireAuth,
  onBookingConfirmed,
}: PaymentPageProps) {
  const t = getDict(lang);
  const brand = getBusBrand(bus);
  const [method, setMethod] = useState<PaymentMethod>('qr');
  const [upiId, setUpiId] = useState('');
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'processing' | 'pending' | 'failed'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; title: string; discountAmount: number; finalAmount: number } | null>(null);
  const [couponMessage, setCouponMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const routeKey = bus.routeKey || `${bus.fromCity}-${bus.toCity}`.toLowerCase();
  const eligibleCoupons: BusOffer[] = getActiveOffersForBus(DEFAULT_OFFERS, routeKey, bus.operatorName);
  const payableAmount = appliedCoupon ? appliedCoupon.finalAmount : totalAmount;

  useEffect(() => {
    let active = true;
    const bookingRef = makeSafeId('bg');

    const initOrder = async () => {
      try {
        const res = await fetch('/api/payments/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingRef,
            amount: totalAmount,
            method,
            seatsCount: seatNumbers.length,
            couponCode: appliedCoupon?.code || undefined,
            routeKey,
            operatorName: bus.operatorName,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not initialize sandbox order.');
        if (!active) return;
        setOrder(data as OrderInfo);
        const qr = await generateQrDataUrl((data as OrderInfo).upiUri);
        if (active) setQrUrl(qr);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : t.common.error);
      }
    };
    initOrder();
    return () => {
      active = false;
    };
    // Re-create order whenever amount, seats, or server-validated coupon changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalAmount, seatNumbers.length, appliedCoupon?.code]);

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponInput(code);
    setApplyingCoupon(true);
    setCouponMessage(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          amount: totalAmount,
          routeKey,
          operatorName: bus.operatorName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponMessage({ ok: false, text: data.error || 'Coupon could not be applied.' });
      } else {
        setAppliedCoupon({
          code: data.code,
          title: data.title,
          discountAmount: data.discountAmount,
          finalAmount: data.finalAmount,
        });
        setCouponMessage({ ok: true, text: `Applied ${data.code}: Saved ₹${data.discountAmount} (validated by server)` });
      }
    } catch {
      setCouponMessage({ ok: false, text: 'Could not validate coupon right now.' });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleVerifyOutcome = async (outcome: 'verified' | 'pending' | 'failed') => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!order) return;

    setStatus('processing');
    setError(null);

    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.orderId,
          bookingRef: order.bookingRef,
          amount: order.amount,
          verificationToken: order.verificationToken,
          outcome,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);

      if (data.status === 'pending') {
        setStatus('pending');
        return;
      }
      if (data.status === 'failed') {
        setStatus('failed');
        return;
      }

      // Only commit confirmed booking & seat locks after server verification returns verified === true
      const confirmed = await commitBookingWithSeatLocks({
        bookingId: order.bookingRef,
        userId: user.uid,
        bus,
        journeyDate: searchQuery.date,
        boardingPoint,
        droppingPoint,
        seatNumbers,
        passengers,
        totalAmount: order.amount,
        paymentId: data.transactionId,
        paymentMethod: method,
        lang,
        notifTitle: t.notifications.bookingConfirmed,
        notifMessage: `${cityLabel(bus.fromCity, lang)} → ${cityLabel(bus.toCity, lang)} · ${searchQuery.date} · ${seatNumbers.join(', ')}`,
      });
      onBookingConfirmed(confirmed);
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : t.common.error);
    }
  };

  const methods: { id: PaymentMethod; label: string; icon: React.ReactNode }[] = [
    { id: 'qr', label: t.payment.qr, icon: <QrCode className="w-4 h-4" /> },
    { id: 'upi', label: t.payment.upi, icon: <Smartphone className="w-4 h-4" /> },
    { id: 'gpay', label: t.payment.gpay, icon: <Smartphone className="w-4 h-4" /> },
    { id: 'phonepe', label: t.payment.phonepe, icon: <Smartphone className="w-4 h-4" /> },
    { id: 'paytm', label: t.payment.paytm, icon: <Smartphone className="w-4 h-4" /> },
    { id: 'card', label: t.payment.card, icon: <CreditCard className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.common.back}</span>
          </button>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            {t.payment.title}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => speakText(t.payment.paymentGuideSpoken, lang)}
          className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 w-fit"
        >
          <Volume2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>{t.payment.listenPayment}</span>
        </button>
      </div>

      {/* Explicit Sandbox Disclosure */}
      <div className="mb-6 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-sm text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
        <span>{t.payment.sandboxNotice}</span>
      </div>

      {status === 'pending' && (
        <div className="mb-6 p-6 rounded-2xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-center space-y-3">
          <Clock className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {t.payment.pendingTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {t.payment.pendingDesc}
          </p>
          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            {t.payment.retryPayment}
          </button>
        </div>
      )}

      {status === 'failed' && (
        <div className="mb-6 p-6 rounded-2xl border border-red-300 dark:border-red-900 bg-white dark:bg-slate-900 text-center space-y-3">
          <XCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {t.payment.failedTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {t.payment.failedDesc}
          </p>
          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            {t.payment.retryPayment}
          </button>
        </div>
      )}

      {status !== 'pending' && status !== 'failed' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Payment Methods */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              {t.payment.chooseMethod}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {methods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`p-3 rounded-xl border text-sm font-medium flex items-center gap-2 transition-colors ${
                    method === m.id
                      ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.icon}
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
            </div>

            {method === 'qr' && (
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row items-center gap-5">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="BusGo Sandbox UPI QR Code"
                    className="w-40 h-40 rounded-lg border border-slate-200 bg-white p-1.5 shrink-0"
                  />
                ) : (
                  <div className="w-40 h-40 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse shrink-0" />
                )}
                <div className="space-y-2 text-center sm:text-left">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">
                    {t.payment.qr}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {t.payment.scanQrInstruction}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    busgo.sandbox@upi
                  </p>
                </div>
              </div>
            )}

            {(method === 'upi' || method === 'gpay' || method === 'phonepe' || method === 'paytm') && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {t.payment.upiIdLabel}
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@upi"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </div>
            )}

            {method === 'card' && (
              <p className="text-xs text-slate-600 dark:text-slate-400 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                Card payments in production route through Razorpay Checkout so card numbers never touch BusGo servers. Use the sandbox test actions below to simulate gateway verification.
              </p>
            )}

            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>{t.payment.neverAskPin}</span>
            </p>

            {error && (
              <div className="p-3 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            {!user && (
              <div className="p-3 rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-3">
                <span>{t.payment.signInRequired}</span>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold whitespace-nowrap"
                >
                  {t.nav.signIn}
                </button>
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={status === 'processing' || !order}
                onClick={() => handleVerifyOutcome('verified')}
                className="w-full h-12 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm transition-colors disabled:opacity-60"
              >
                {status === 'processing' ? t.payment.processing : t.payment.simulateSuccess}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={status === 'processing' || !order}
                  onClick={() => handleVerifyOutcome('pending')}
                  className="h-10 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-60"
                >
                  {t.payment.simulatePending}
                </button>
                <button
                  type="button"
                  disabled={status === 'processing' || !order}
                  onClick={() => handleVerifyOutcome('failed')}
                  className="h-10 rounded-xl border border-red-300 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60"
                >
                  {t.payment.simulateFailed}
                </button>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div
              className="h-2 w-full"
              style={{
                background: `linear-gradient(90deg, ${brand.primaryColor} 0%, ${brand.primaryColor} 65%, ${brand.secondaryColor} 100%)`,
              }}
            />
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {t.seats.summaryTitle}
                </h2>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {brand.colorSchemeLabel}
                </span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <BusBrandLogo brand={brand} size={40} />
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                    {brand.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {brand.fleetModel} · {bus.busNumber}
                  </div>
                </div>
              </div>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 dark:text-slate-400">{t.ticket.operator}</span>
                  <span className="font-medium text-slate-900 dark:text-white text-right">{bus.operatorName}</span>
                </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">{t.home.from} → {t.home.to}</span>
                <span className="font-medium text-slate-900 dark:text-white text-right">
                  {cityLabel(bus.fromCity, lang)} → {cityLabel(bus.toCity, lang)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">{t.ticket.journeyDate}</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">{searchQuery.date}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">{t.ticket.seats}</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">{seatNumbers.join(', ')}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">{t.ticket.boarding}</span>
                <span className="text-slate-900 dark:text-white text-right">{boardingPoint}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">{t.ticket.dropping}</span>
                <span className="text-slate-900 dark:text-white text-right">{droppingPoint}</span>
              </div>
            </div>
            {/* Server-Validated Coupon Box */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Promo Coupon (sample offers · verified by backend)
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono uppercase text-slate-900 dark:text-white"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponMessage(null);
                      setCouponInput('');
                    }}
                    className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={applyingCoupon || !couponInput.trim()}
                    onClick={() => handleApplyCoupon()}
                    className="h-10 px-4 rounded-lg bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-xs font-semibold disabled:opacity-50"
                  >
                    Apply
                  </button>
                )}
              </div>
              {couponMessage && (
                <p className={`text-[11px] font-medium ${couponMessage.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                  {couponMessage.text}
                </p>
              )}
              {eligibleCoupons.length > 0 && !appliedCoupon && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {eligibleCoupons.slice(0, 3).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleApplyCoupon(c.code)}
                      className="text-[11px] font-mono px-2 py-1 rounded border border-[#dcd2bf] dark:border-[#223252] bg-[#f3ede0] dark:bg-[#0b1528] text-[#0e1c36] dark:text-blue-300 hover:border-[#1b5ff5]"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Base Fare</span>
                <span className="font-mono tabular-nums">₹{totalAmount}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span className="font-mono tabular-nums">-₹{appliedCoupon.discountAmount}</span>
                </div>
              )}
              <div className="pt-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t.payment.amountToPay}</span>
                <span className="font-mono font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
                  ₹{payableAmount}
                </span>
              </div>
            </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
