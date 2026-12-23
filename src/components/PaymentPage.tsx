import { useCallback, useEffect, useRef, useState } from 'react';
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
  Loader2,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { cityLabel } from '../data/catalog';
import { getBusBrand } from '../data/branding';
import { DEFAULT_OFFERS, getActiveOffersForBus, type BusOffer } from '../data/offers';
import { BusBrandLogo, BusLiveryView } from './BusBrandVisual';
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
import { safeFetchJson } from '../utils/api';
import {
  createLocalDemoOrder,
  DEMO_PAYMENT_BANNER,
  OPTIONAL_INTEGRATIONS,
  validateCouponLocally,
  verifyLocalDemoOrder,
} from '../utils/demoMode';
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

type PaymentMethod = 'gpay' | 'phonepe' | 'paytm' | 'upi' | 'qr' | 'debit_card' | 'credit_card';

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
  isSandbox?: boolean;
  isDemoFallback?: boolean;
}

interface CouponValidateResponse {
  valid?: boolean;
  code?: string;
  title?: string;
  discountAmount?: number;
  finalAmount?: number;
  error?: string;
}

interface VerifyResponse {
  verified?: boolean;
  status?: 'verified' | 'pending' | 'failed';
  transactionId?: string;
  amount?: number;
  provider?: string;
  error?: string;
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
  const [method, setMethod] = useState<PaymentMethod>('gpay');
  const [upiId, setUpiId] = useState('');
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [initLoading, setInitLoading] = useState(true);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'processing' | 'pending' | 'failed'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [photoBroken, setPhotoBroken] = useState(false);
  const [showIntegrationsInfo, setShowIntegrationsInfo] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    title: string;
    discountAmount: number;
    finalAmount: number;
  } | null>(null);
  const [couponMessage, setCouponMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const submittingRef = useRef(false);

  const routeKey = bus.routeKey || `${bus.fromCity}-${bus.toCity}`.toLowerCase();
  const eligibleCoupons: BusOffer[] = getActiveOffersForBus(
    DEFAULT_OFFERS,
    routeKey,
    bus.operatorName
  );
  const payableAmount = appliedCoupon ? appliedCoupon.finalAmount : totalAmount;

  const initOrder = useCallback(async () => {
    setInitLoading(true);
    setError(null);
    const bookingRef = makeSafeId('bg');

    const result = await safeFetchJson<OrderInfo & { error?: string }>('/api/payments/create-order', {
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

    let activeOrder: OrderInfo;
    if (result.ok && result.data?.orderId) {
      activeOrder = { ...result.data, isDemoFallback: false };
    } else if (result.status === 0 || result.status === 404 || result.status === 405 || result.status >= 500) {
      // Backend payment API unavailable (e.g., static Vercel deploy without keys/serverless routes):
      // Seamlessly run in clearly labelled zero-key Demo Mode instead of blocking checkout.
      activeOrder = createLocalDemoOrder({
        bookingRef,
        baseAmount: totalAmount,
        couponCode: appliedCoupon?.code,
        routeKey,
        operatorName: bus.operatorName,
      });
    } else {
      // Genuine validation error returned by the backend (400 etc.)
      setOrder(null);
      setQrUrl('');
      setError(result.error || 'Could not initialize payment order.');
      setInitLoading(false);
      return;
    }

    setOrder(activeOrder);
    try {
      const qr = await generateQrDataUrl(activeOrder.upiUri);
      setQrUrl(qr);
    } catch {
      setQrUrl('');
    }
    setInitLoading(false);
    // Intentionally exclude method so switching methods doesn't regenerate orders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalAmount, seatNumbers.length, appliedCoupon?.code, routeKey, bus.operatorName]);

  useEffect(() => {
    initOrder();
  }, [initOrder]);

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponInput(code);
    setApplyingCoupon(true);
    setCouponMessage(null);

    const result = await safeFetchJson<CouponValidateResponse>('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        amount: totalAmount,
        routeKey,
        operatorName: bus.operatorName,
      }),
    });

    if (result.ok && result.data?.valid && result.data.code) {
      setAppliedCoupon({
        code: result.data.code,
        title: result.data.title || result.data.code,
        discountAmount: Number(result.data.discountAmount || 0),
        finalAmount: Number(result.data.finalAmount || totalAmount),
      });
      setCouponMessage({
        ok: true,
        text: `Applied ${result.data.code}: Saved ₹${result.data.discountAmount} (verified by backend)`,
      });
    } else if (result.status === 0 || result.status === 404 || result.status === 405 || result.status >= 500) {
      const local = validateCouponLocally({
        code,
        baseAmount: totalAmount,
        routeKey,
        operatorName: bus.operatorName,
      });
      if (local.valid && local.code) {
        setAppliedCoupon({
          code: local.code,
          title: local.title || local.code,
          discountAmount: local.discountAmount,
          finalAmount: local.finalAmount,
        });
        setCouponMessage({
          ok: true,
          text: `Applied ${local.code}: Saved ₹${local.discountAmount} (Demo Mode validation)`,
        });
      } else {
        setAppliedCoupon(null);
        setCouponMessage({ ok: false, text: local.error || 'Coupon could not be applied.' });
      }
    } else {
      setAppliedCoupon(null);
      setCouponMessage({
        ok: false,
        text: result.error || result.data?.error || 'Coupon could not be applied.',
      });
    }
    setApplyingCoupon(false);
  };

  const handleVerifyOutcome = async (outcome: 'verified' | 'pending' | 'failed') => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!order || submittingRef.current) return;

    submittingRef.current = true;
    setStatus('processing');
    setError(null);

    try {
      let txId = '';
      let verifiedAmount = order.amount;
      let providerLabel = order.provider || 'BusGo Demo Payment (No Real Money)';

      if (order.isDemoFallback) {
        // Explicit client-side Demo Mode simulation (never pretends to be a real payment)
        await new Promise((r) => setTimeout(r, 450));
        const localRes = verifyLocalDemoOrder(outcome, order.amount);
        if (localRes.status === 'pending') {
          setStatus('pending');
          return;
        }
        if (localRes.status === 'failed' || !localRes.verified) {
          setStatus('failed');
          return;
        }
        txId = localRes.transactionId;
        providerLabel = localRes.provider;
      } else {
        const result = await safeFetchJson<VerifyResponse>('/api/payments/verify', {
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

        if (!result.ok || !result.data) {
          throw new Error(result.error || 'Payment verification failed.');
        }
        if (result.data.status === 'pending') {
          setStatus('pending');
          return;
        }
        if (result.data.status === 'failed' || !result.data.verified) {
          setStatus('failed');
          return;
        }
        txId = result.data.transactionId || `txn_sbx_${order.orderId}`;
        verifiedAmount = typeof result.data.amount === 'number' ? result.data.amount : order.amount;
        providerLabel = result.data.provider || 'BusGo Sandbox Gateway (Demo)';
      }

      // Only commit confirmed demo booking & seat locks after verification returns verified
      const confirmed = await commitBookingWithSeatLocks({
        bookingId: order.bookingRef,
        userId: user.uid,
        bus,
        journeyDate: searchQuery.date,
        boardingPoint,
        droppingPoint,
        seatNumbers,
        passengers,
        totalAmount: verifiedAmount,
        paymentId: txId,
        paymentMethod: method,
        provider: providerLabel,
        lang,
        notifTitle: `${t.notifications.bookingConfirmed} (Demo)`,
        notifMessage: `${cityLabel(bus.fromCity, lang)} → ${cityLabel(bus.toCity, lang)} · ${searchQuery.date} · ${seatNumbers.join(', ')} · No real money deducted`,
      });
      onBookingConfirmed(confirmed);
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      submittingRef.current = false;
    }
  };

  const methods: { id: PaymentMethod; label: string; hint: string; icon: React.ReactNode }[] = [
    { id: 'gpay', label: t.payment.gpay, hint: 'UPI App', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'phonepe', label: t.payment.phonepe, hint: 'UPI App', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'paytm', label: t.payment.paytm, hint: 'UPI / Wallet', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'upi', label: t.payment.upi, hint: 'Enter VPA', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'qr', label: t.payment.qr, hint: 'Scan & Pay', icon: <QrCode className="w-4 h-4" /> },
    { id: 'debit_card', label: 'Debit Card', hint: 'Visa / RuPay / MC', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'credit_card', label: 'Credit Card', hint: 'Visa / MC / Amex', icon: <CreditCard className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#dcd2bf] dark:border-[#223252] mb-6">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-medium text-[#1b5ff5] dark:text-blue-400 hover:underline inline-flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.common.back}</span>
          </button>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0e1c36] dark:text-white">
            {t.payment.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#5b687f] dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  initLoading ? 'bg-amber-400 animate-pulse' : order ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
              {initLoading
                ? 'Preparing demo order...'
                : order
                ? `${order.isDemoFallback ? 'Demo Mode Ready (No API Keys)' : 'Sandbox Backend Ready'} · ${order.orderId}`
                : 'Unable to initialize order'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => speakText(`${DEMO_PAYMENT_BANNER} ${t.payment.paymentGuideSpoken}`, lang)}
          className="h-10 px-4 rounded-xl border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30] text-sm font-medium text-[#0e1c36] dark:text-slate-200 hover:border-[#1b5ff5] inline-flex items-center gap-2 w-fit"
        >
          <Volume2 className="w-4 h-4 text-[#1b5ff5] dark:text-blue-400" />
          <span>{t.payment.listenPayment}</span>
        </button>
      </div>

      {/* Prominent Demo Payment Notice */}
      <div className="mb-6 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 overflow-hidden">
        <div className="p-4 text-sm text-amber-950 dark:text-amber-100 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
          <div className="flex-1 space-y-1">
            <div className="font-display font-bold text-base">{DEMO_PAYMENT_BANNER}</div>
            <p className="text-xs text-amber-900/90 dark:text-amber-200/90">
              {order?.isDemoFallback
                ? 'Running in client-side Demo Mode because no external payment backend is active. Real Razorpay checkout and backend signature checks activate automatically once credentials are configured.'
                : 'Razorpay credentials are optional in Demo Mode. Use the Test Success, Pending, or Failure actions below to simulate the complete booking flow.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowIntegrationsInfo((v) => !v)}
            className="text-xs font-semibold text-amber-900 dark:text-amber-300 inline-flex items-center gap-1 shrink-0 hover:underline"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Integrations</span>
            {showIntegrationsInfo ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showIntegrationsInfo && (
          <div className="px-4 pb-4 pt-2 border-t border-amber-200 dark:border-amber-800/70 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {OPTIONAL_INTEGRATIONS.map((item) => (
              <div
                key={item.name}
                className="p-2.5 rounded-xl bg-white/70 dark:bg-[#0d1b34]/70 border border-amber-200/70 dark:border-amber-800/50"
              >
                <div className="font-semibold text-[#0e1c36] dark:text-white">
                  {item.name} <span className="font-normal text-[#5b687f] dark:text-slate-400">(Optional in Demo)</span>
                </div>
                <div className="text-[11px] text-[#5b687f] dark:text-slate-300 mt-0.5">{item.demoBehavior}</div>
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                  Real mode env: {item.envVars}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {status === 'pending' && (
        <div className="mb-6 p-6 rounded-2xl border border-amber-300 dark:border-amber-800 bg-[#fbf7ef] dark:bg-[#0f1a30] text-center space-y-3">
          <Clock className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="font-display font-bold text-xl text-[#0e1c36] dark:text-white">
            Demo Payment Pending
          </h2>
          <p className="text-sm text-[#5b687f] dark:text-slate-400 max-w-md mx-auto">
            Simulated gateway returned a pending status. No real money was deducted and no seats were booked.
          </p>
          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="px-5 py-2.5 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold"
          >
            {t.payment.retryPayment}
          </button>
        </div>
      )}

      {status === 'failed' && (
        <div className="mb-6 p-6 rounded-2xl border border-red-300 dark:border-red-900 bg-[#fbf7ef] dark:bg-[#0f1a30] text-center space-y-3">
          <XCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="font-display font-bold text-xl text-[#0e1c36] dark:text-white">
            Demo Payment Failed
          </h2>
          <p className="text-sm text-[#5b687f] dark:text-slate-400 max-w-md mx-auto">
            Simulated gateway declined the test transaction. No real money was deducted and your seats remain available to retry.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatus('idle');
              initOrder();
            }}
            className="px-5 py-2.5 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold"
          >
            {t.payment.retryPayment}
          </button>
        </div>
      )}

      {status !== 'pending' && status !== 'failed' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Payment Methods */}
          <div className="lg:col-span-7 bg-[#fbf7ef] dark:bg-[#0f1a30] border border-[#dcd2bf] dark:border-[#223252] rounded-2xl p-5 sm:p-6 space-y-6">
            <h2 className="font-display font-bold text-lg text-[#0e1c36] dark:text-white">
              {t.payment.chooseMethod}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {methods.map((m) => {
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-colors ${
                      active
                        ? 'border-[#1b5ff5] bg-[#1b5ff5]/10 dark:bg-[#1b5ff5]/20 text-[#0e1c36] dark:text-white ring-1 ring-[#1b5ff5]'
                        : 'border-[#dcd2bf] dark:border-[#223252] bg-[#f5f0e6] dark:bg-[#09152b] text-[#0f1d36] dark:text-slate-300 hover:border-[#1b5ff5]/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <span className={active ? 'text-[#1b5ff5] dark:text-blue-400' : 'text-[#5b687f] dark:text-slate-400'}>
                        {m.icon}
                      </span>
                      <span className="truncate">{m.label}</span>
                    </div>
                    <span className="text-[11px] text-[#5b687f] dark:text-slate-400 pl-6">{m.hint}</span>
                  </button>
                );
              })}
            </div>

            {method === 'qr' && (
              <div className="p-5 rounded-xl border border-[#dcd2bf] dark:border-[#223252] bg-[#f5f0e6] dark:bg-[#09152b] flex flex-col sm:flex-row items-center gap-5">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="BusGo Demo Payment QR Code"
                    className="w-40 h-40 rounded-lg border border-slate-200 bg-white p-1.5 shrink-0"
                  />
                ) : (
                  <div className="w-40 h-40 rounded-lg bg-[#e5dcc9] dark:bg-[#132547] animate-pulse shrink-0" />
                )}
                <div className="space-y-2 text-center sm:text-left">
                  <div className="font-semibold text-sm text-[#0e1c36] dark:text-white">
                    {t.payment.qr} (Demo Only)
                  </div>
                  <p className="text-xs text-[#5b687f] dark:text-slate-400">
                    {DEMO_PAYMENT_BANNER} Click Test Payment Success below to simulate completion.
                  </p>
                  <p className="text-xs font-mono text-[#5b687f] dark:text-slate-400">
                    busgo.demo@upi
                  </p>
                </div>
              </div>
            )}

            {(method === 'upi' || method === 'gpay' || method === 'phonepe' || method === 'paytm') && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#5b687f] dark:text-slate-300">
                  {t.payment.upiIdLabel} (optional in Demo Mode)
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@upi"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#d6cbb5] dark:border-[#28406b] bg-[#f5f0e6] dark:bg-[#09152b] text-sm text-[#0f1d36] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b5ff5]"
                />
                <p className="text-[11px] text-[#5b687f] dark:text-slate-400">
                  No real charge will be triggered. Never enter your UPI PIN, OTP, or banking password.
                </p>
              </div>
            )}

            {(method === 'debit_card' || method === 'credit_card') && (
              <p className="text-xs text-[#5b687f] dark:text-slate-300 p-4 rounded-xl bg-[#f5f0e6] dark:bg-[#09152b] border border-[#dcd2bf] dark:border-[#223252]">
                {method === 'debit_card' ? 'Debit card' : 'Credit card'} checkout routes through Razorpay when real mode keys are configured. In Demo Mode, no card details are collected—use the test actions below.
              </p>
            )}

            <p className="text-xs text-[#5b687f] dark:text-slate-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1b5ff5] dark:text-blue-400 shrink-0" />
              <span>{t.payment.neverAskPin}</span>
            </p>

            {error && (
              <div className="p-3.5 rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/30 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            {!user && (
              <div className="p-3 rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-3">
                <span>{t.payment.signInRequired}</span>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="px-3 py-1.5 rounded-lg bg-[#1b5ff5] text-white font-semibold whitespace-nowrap"
                >
                  {t.nav.signIn}
                </button>
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={status === 'processing' || initLoading || !order}
                onClick={() => handleVerifyOutcome('verified')}
                className="w-full h-12 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {(status === 'processing' || initLoading) && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>
                  {initLoading
                    ? 'Preparing Demo Order...'
                    : status === 'processing'
                    ? 'Processing Demo Payment...'
                    : `Test Payment Success — Confirm Demo Booking (₹${payableAmount})`}
                </span>
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={status === 'processing' || initLoading || !order}
                  onClick={() => handleVerifyOutcome('pending')}
                  className="h-10 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-60"
                >
                  Test Pending Status
                </button>
                <button
                  type="button"
                  disabled={status === 'processing' || initLoading || !order}
                  onClick={() => handleVerifyOutcome('failed')}
                  className="h-10 rounded-xl border border-red-300 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60"
                >
                  Test Failure Status
                </button>
              </div>
            </div>
          </div>

          {/* Booking Summary */}
          <aside className="lg:col-span-5 bg-[#fbf7ef] dark:bg-[#0f1a30] border border-[#dcd2bf] dark:border-[#223252] rounded-2xl overflow-hidden">
            <div
              className="h-2 w-full"
              style={{
                background: `linear-gradient(90deg, ${brand.primaryColor} 0%, ${brand.primaryColor} 65%, ${brand.secondaryColor} 100%)`,
              }}
            />
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display font-bold text-lg text-[#0e1c36] dark:text-white">
                  {t.seats.summaryTitle}
                </h2>
                <span className="text-[11px] font-medium text-[#5b687f] dark:text-slate-400">
                  {brand.colorSchemeLabel}
                </span>
              </div>

              <div className="rounded-xl overflow-hidden border border-[#e5dcc9] dark:border-[#1d2f4f] bg-[#ebe3d3] dark:bg-[#09152b]">
                {brand.exteriorPhoto && !photoBroken ? (
                  <img
                    src={brand.exteriorPhoto}
                    alt={`${brand.name} coach`}
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoBroken(true)}
                    className="w-full h-32 object-cover"
                  />
                ) : (
                  <div className="p-2">
                    <BusLiveryView bus={bus} brand={brand} angle="side" compact />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#f5f0e6] dark:bg-[#09152b] border border-[#e5dcc9] dark:border-[#1d2f4f]">
                <BusBrandLogo brand={brand} size={40} />
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-[#0e1c36] dark:text-white truncate">
                    {brand.name}
                  </div>
                  <div className="text-xs text-[#5b687f] dark:text-slate-400 truncate">
                    {brand.fleetModel} · {bus.busNumber}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-[#5b687f] dark:text-slate-400">{t.ticket.operator}</span>
                  <span className="font-medium text-[#0e1c36] dark:text-white text-right">{bus.operatorName}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5b687f] dark:text-slate-400">{t.home.from} → {t.home.to}</span>
                  <span className="font-medium text-[#0e1c36] dark:text-white text-right">
                    {cityLabel(bus.fromCity, lang)} → {cityLabel(bus.toCity, lang)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5b687f] dark:text-slate-400">{t.ticket.journeyDate}</span>
                  <span className="font-mono tabular-nums text-[#0e1c36] dark:text-white">{searchQuery.date}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5b687f] dark:text-slate-400">{t.ticket.seats}</span>
                  <span className="font-mono font-semibold text-[#0e1c36] dark:text-white">{seatNumbers.join(', ')}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5b687f] dark:text-slate-400">{t.ticket.boarding}</span>
                  <span className="text-[#0e1c36] dark:text-white text-right">{boardingPoint}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5b687f] dark:text-slate-400">{t.ticket.dropping}</span>
                  <span className="text-[#0e1c36] dark:text-white text-right">{droppingPoint}</span>
                </div>
              </div>

              {/* Coupon Box */}
              <div className="pt-4 border-t border-[#e5dcc9] dark:border-[#1d2f4f] space-y-2.5">
                <div className="text-xs font-semibold text-[#0e1c36] dark:text-slate-300">
                  Promo Coupon (Demo offers)
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    className="flex-1 h-10 px-3 rounded-lg border border-[#d6cbb5] dark:border-[#28406b] bg-[#f5f0e6] dark:bg-[#09152b] text-xs font-mono uppercase text-[#0e1c36] dark:text-white"
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponMessage(null);
                        setCouponInput('');
                      }}
                      className="h-10 px-3 rounded-lg border border-[#d6cbb5] dark:border-[#28406b] text-xs font-semibold text-[#0e1c36] dark:text-slate-200"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={applyingCoupon || !couponInput.trim()}
                      onClick={() => handleApplyCoupon()}
                      className="h-10 px-4 rounded-lg bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      {applyingCoupon && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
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

              <div className="pt-4 border-t border-[#e5dcc9] dark:border-[#1d2f4f] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5b687f] dark:text-slate-400">
                  <span>Original Fare</span>
                  <span className="font-mono tabular-nums">₹{totalAmount}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                    <span>Coupon Discount ({appliedCoupon.code})</span>
                    <span className="font-mono tabular-nums">-₹{appliedCoupon.discountAmount}</span>
                  </div>
                )}
                <div className="pt-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0e1c36] dark:text-slate-200">
                    Demo Payable Total
                  </span>
                  <span className="font-mono font-bold text-2xl text-[#0e1c36] dark:text-white tabular-nums">
                    ₹{payableAmount}
                  </span>
                </div>
                <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium pt-1">
                  {DEMO_PAYMENT_BANNER}
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
