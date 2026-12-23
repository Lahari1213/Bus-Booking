import crypto from 'crypto';

export interface ApiReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

export interface ApiRes {
  status: (code: number) => ApiRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (data?: string) => void;
}

export interface ServerOffer {
  id: string;
  code: string;
  title: string;
  scope: 'festival' | 'route' | 'operator';
  discountType: 'percent' | 'flat';
  discountValue: number;
  maxDiscount: number;
  minAmount: number;
  startDate: string;
  endDate: string;
  routes?: string[];
  operators?: string[];
  usageLimit?: number;
  active: boolean;
}

export const SERVER_OFFERS: ServerOffer[] = [
  { id: 'off_christmas_2026', code: 'XMAS10', title: 'Christmas Special — 10% OFF', scope: 'festival', discountType: 'percent', discountValue: 10, maxDiscount: 250, minAmount: 350, startDate: '2026-12-15', endDate: '2026-12-27', active: true },
  { id: 'off_newyear_2027', code: 'NEWYEAR300', title: 'New Year Celebration — Up to ₹300 OFF', scope: 'festival', discountType: 'percent', discountValue: 15, maxDiscount: 300, minAmount: 700, startDate: '2026-12-20', endDate: '2027-01-05', active: true },
  { id: 'off_sankranti_2027', code: 'PONGAL15', title: 'Sankranti / Pongal Special — 15% OFF', scope: 'festival', discountType: 'percent', discountValue: 15, maxDiscount: 250, minAmount: 400, startDate: '2027-01-10', endDate: '2027-01-18', active: true },
  { id: 'off_route_tir_blr', code: 'TIRBLR10', title: 'Tirupati → Bengaluru — 10% OFF', scope: 'route', discountType: 'percent', discountValue: 10, maxDiscount: 150, minAmount: 300, startDate: '2026-01-01', endDate: '2027-12-31', routes: ['tirupati-bengaluru'], active: true },
  { id: 'off_route_kdp_chn', code: 'KDPCHN15', title: 'Kadapa → Chennai — 15% OFF', scope: 'route', discountType: 'percent', discountValue: 15, maxDiscount: 200, minAmount: 400, startDate: '2026-01-01', endDate: '2027-12-31', routes: ['kadapa-chennai'], active: true },
  { id: 'off_route_tir_hyd', code: 'TIRHYD10', title: 'Tirupati → Hyderabad — 10% OFF', scope: 'route', discountType: 'percent', discountValue: 10, maxDiscount: 200, minAmount: 600, startDate: '2026-01-01', endDate: '2027-12-31', routes: ['tirupati-hyderabad'], active: true },
  { id: 'off_route_blr_tir', code: 'BLRTIR12', title: 'Bengaluru → Tirupati — 12% OFF', scope: 'route', discountType: 'percent', discountValue: 12, maxDiscount: 180, minAmount: 400, startDate: '2026-01-01', endDate: '2027-12-31', routes: ['bengaluru-tirupati'], active: true },
  { id: 'off_op_royal', code: 'ROYAL10', title: 'Royal Express — 10% OFF', scope: 'operator', discountType: 'percent', discountValue: 10, maxDiscount: 200, minAmount: 400, startDate: '2026-01-01', endDate: '2027-12-31', operators: ['Royal Express'], active: true },
  { id: 'off_op_greenline', code: 'GREEN15', title: 'GreenLine Travels — 15% OFF', scope: 'operator', discountType: 'percent', discountValue: 15, maxDiscount: 220, minAmount: 350, startDate: '2026-01-01', endDate: '2027-12-31', operators: ['GreenLine Travels'], active: true },
  { id: 'off_op_sunrise', code: 'SUNRISE12', title: 'Sunrise Tours — 12% OFF', scope: 'operator', discountType: 'percent', discountValue: 12, maxDiscount: 150, minAmount: 300, startDate: '2026-01-01', endDate: '2027-12-31', operators: ['Sunrise Tours'], active: true },
];

export const ROUTE_PATHS: Record<string, { cities: [string, string]; waypoints: [number, number][]; stops: string[]; totalKm: number }> = {
  'tirupati-bengaluru': {
    cities: ['Tirupati', 'Bengaluru'],
    stops: ['Tirupati APSRTC', 'Chittoor Bypass', 'Palamaner', 'Kolar', 'KR Puram', 'Majestic Bengaluru'],
    waypoints: [
      [13.6288, 79.4192],
      [13.2172, 79.1003],
      [13.2007, 78.7495],
      [13.1367, 78.1292],
      [13.0012, 77.6845],
      [12.9767, 77.5713],
    ],
    totalKm: 252,
  },
  'bengaluru-tirupati': {
    cities: ['Bengaluru', 'Tirupati'],
    stops: ['Majestic Bengaluru', 'KR Puram', 'Kolar', 'Palamaner', 'Chittoor Bypass', 'Tirupati APSRTC'],
    waypoints: [
      [12.9767, 77.5713],
      [13.0012, 77.6845],
      [13.1367, 78.1292],
      [13.2007, 78.7495],
      [13.2172, 79.1003],
      [13.6288, 79.4192],
    ],
    totalKm: 252,
  },
  'hyderabad-bengaluru': {
    cities: ['Hyderabad', 'Bengaluru'],
    stops: ['MGBS Hyderabad', 'Jadcherla', 'Kurnool', 'Anantapur', 'Chikkaballapur', 'Majestic Bengaluru'],
    waypoints: [
      [17.3782, 78.4836],
      [16.7591, 78.1333],
      [15.8281, 78.0373],
      [14.6819, 77.6006],
      [13.4355, 77.7315],
      [12.9767, 77.5713],
    ],
    totalKm: 575,
  },
  'chennai-bengaluru': {
    cities: ['Chennai', 'Bengaluru'],
    stops: ['Koyambedu Chennai', 'Sriperumbudur', 'Vellore', 'Krishnagiri', 'Hosur', 'Electronic City Bengaluru'],
    waypoints: [
      [13.0694, 80.1948],
      [12.9675, 79.9419],
      [12.9165, 79.1325],
      [12.5186, 78.2137],
      [12.7409, 77.8253],
      [12.8452, 77.6602],
    ],
    totalKm: 348,
  },
  'hyderabad-vijayawada': {
    cities: ['Hyderabad', 'Vijayawada'],
    stops: ['MGBS Hyderabad', 'Choutuppal', 'Suryapet', 'Kodad', 'Nandigama', 'PNBS Vijayawada'],
    waypoints: [
      [17.3782, 78.4836],
      [17.2535, 78.8931],
      [17.1439, 79.6239],
      [16.9979, 79.9612],
      [16.7745, 80.2892],
      [16.5062, 80.648],
    ],
    totalKm: 274,
  },
  'tirupati-chennai': {
    cities: ['Tirupati', 'Chennai'],
    stops: ['Tirupati Central', 'Puttur', 'Tiruttani', 'Tiruvallur', 'Poonamallee', 'Koyambedu Chennai'],
    waypoints: [
      [13.6288, 79.4192],
      [13.4384, 79.553],
      [13.1786, 79.6119],
      [13.1438, 79.9089],
      [13.0473, 80.0945],
      [13.0694, 80.1948],
    ],
    totalKm: 138,
  },
  'chennai-madurai': {
    cities: ['Chennai', 'Madurai'],
    stops: ['Koyambedu Chennai', 'Chengalpattu', 'Villupuram', 'Trichy', 'Dindigul', 'Mattuthavani Madurai'],
    waypoints: [
      [13.0694, 80.1948],
      [12.6918, 79.9756],
      [11.9401, 79.4861],
      [10.7905, 78.7047],
      [10.3673, 77.9803],
      [9.9252, 78.1198],
    ],
    totalKm: 462,
  },
  'bengaluru-kochi': {
    cities: ['Bengaluru', 'Kochi'],
    stops: ['Majestic Bengaluru', 'Hosur', 'Salem', 'Coimbatore', 'Thrissur', 'Vyttila Kochi'],
    waypoints: [
      [12.9767, 77.5713],
      [12.7409, 77.8253],
      [11.6643, 78.146],
      [11.0168, 76.9558],
      [10.5276, 76.2144],
      [9.9671, 76.3186],
    ],
    totalKm: 552,
  },
  'bengaluru-mysuru': {
    cities: ['Bengaluru', 'Mysuru'],
    stops: ['Majestic Bengaluru', 'Bidadi', 'Ramanagara', 'Channapatna', 'Mandya', 'Mysuru Suburb'],
    waypoints: [
      [12.9767, 77.5713],
      [12.7966, 77.3863],
      [12.715, 77.2813],
      [12.6518, 77.2067],
      [12.5218, 76.8951],
      [12.2958, 76.6394],
    ],
    totalKm: 145,
  },
  'hyderabad-visakhapatnam': {
    cities: ['Hyderabad', 'Visakhapatnam'],
    stops: ['MGBS Hyderabad', 'Suryapet', 'Vijayawada', 'Eluru', 'Rajahmundry', 'Dwaraka Visakhapatnam'],
    waypoints: [
      [17.3782, 78.4836],
      [17.1439, 79.6239],
      [16.5062, 80.648],
      [16.7107, 81.0952],
      [17.0005, 81.804],
      [17.6868, 83.2185],
    ],
    totalKm: 620,
  },
  'mumbai-pune': {
    cities: ['Mumbai', 'Pune'],
    stops: ['Dadar Mumbai', 'Vashi', 'Panvel', 'Lonavala', 'Talegaon', 'Wakad Pune'],
    waypoints: [
      [19.0178, 72.8478],
      [19.0771, 72.9986],
      [18.9894, 73.1175],
      [18.7557, 73.4091],
      [18.735, 73.6756],
      [18.5987, 73.7647],
    ],
    totalKm: 150,
  },
  'kadapa-chennai': {
    cities: ['Kadapa', 'Chennai'],
    stops: ['Kadapa Old Stand', 'Nandalur', 'Rajampet', 'Kodur', 'Tiruvallur', 'Koyambedu Chennai'],
    waypoints: [
      [14.4673, 78.8242],
      [14.2738, 79.118],
      [14.1956, 79.1586],
      [13.9547, 79.3547],
      [13.1438, 79.9089],
      [13.0694, 80.1948],
    ],
    totalKm: 268,
  },
  'tirupati-kadapa': {
    cities: ['Tirupati', 'Kadapa'],
    stops: ['Tirupati Central', 'Renigunta', 'Kodur', 'Rajampet', 'Nandalur', 'Kadapa Bus Stand'],
    waypoints: [
      [13.6288, 79.4192],
      [13.6499, 79.5122],
      [13.9547, 79.3547],
      [14.1956, 79.1586],
      [14.2738, 79.118],
      [14.4673, 78.8242],
    ],
    totalKm: 138,
  },
  'tirupati-hyderabad': {
    cities: ['Tirupati', 'Hyderabad'],
    stops: ['Tirupati RTC', 'Naidupeta', 'Nellore', 'Ongole', 'Nalgonda', 'MGBS Hyderabad'],
    waypoints: [
      [13.6288, 79.4192],
      [13.9041, 79.8981],
      [14.4426, 79.9865],
      [15.5057, 80.0499],
      [17.0575, 79.269],
      [17.3782, 78.4836],
    ],
    totalKm: 558,
  },
};

// Stateless HMAC signing secret: MUST configure PAYMENT_SIGNING_SECRET or RAZORPAY_KEY_SECRET in production.
// Fallback only keeps the explicitly labelled sandbox gateway consistent across serverless cold starts.
const SANDBOX_FALLBACK_KEY = crypto
  .createHash('sha256')
  .update('busgo-sandbox-only-stateless-order-signing')
  .digest('hex');

export function getPaymentSecret(): string {
  return (
    process.env.PAYMENT_SIGNING_SECRET ||
    process.env.RAZORPAY_KEY_SECRET ||
    SANDBOX_FALLBACK_KEY
  );
}

export function isUsingConfiguredSecret(): boolean {
  return Boolean(process.env.PAYMENT_SIGNING_SECRET || process.env.RAZORPAY_KEY_SECRET);
}

export interface SignedOrderPayload {
  orderId: string;
  bookingRef: string;
  amount: number;
  method: string;
  createdAt: number;
}

const ORDER_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export function createSignedOrderToken(payload: SignedOrderPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getPaymentSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedOrderToken(
  token: string
): { ok: true; payload: SignedOrderPayload } | { ok: false; error: string } {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { ok: false, error: 'Malformed verification token.' };
  }
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getPaymentSecret())
    .update(encoded)
    .digest('base64url');

  const ab = Buffer.from(expectedSig, 'utf8');
  const bb = Buffer.from(providedSig, 'utf8');
  if (ab.length !== bb.length || !crypto.timingSafeEqual(ab, bb)) {
    return { ok: false, error: 'Payment token signature verification failed.' };
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedOrderPayload;
    if (
      !parsed ||
      typeof parsed.orderId !== 'string' ||
      typeof parsed.bookingRef !== 'string' ||
      typeof parsed.amount !== 'number' ||
      typeof parsed.createdAt !== 'number'
    ) {
      return { ok: false, error: 'Invalid payment order token payload.' };
    }
    if (Date.now() - parsed.createdAt > ORDER_TTL_MS) {
      return { ok: false, error: 'Payment order has expired. Please retry checkout.' };
    }
    return { ok: true, payload: parsed };
  } catch {
    return { ok: false, error: 'Could not decode payment token.' };
  }
}

export function todayIST(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0];
}

export function validateAndComputeCoupon(params: {
  code: string;
  baseAmount: number;
  routeKey?: string;
  operatorName?: string;
}): { ok: boolean; error?: string; discountAmount: number; finalAmount: number; offer?: ServerOffer } {
  const normalized = params.code.trim().toUpperCase();
  const offer = SERVER_OFFERS.find((o) => o.code.toUpperCase() === normalized);
  if (!offer || !offer.active) {
    return { ok: false, error: 'Coupon code not found or inactive.', discountAmount: 0, finalAmount: params.baseAmount };
  }
  const today = todayIST();
  if (today < offer.startDate || today > offer.endDate) {
    return { ok: false, error: `Coupon ${offer.code} is not active today (${today} IST).`, discountAmount: 0, finalAmount: params.baseAmount };
  }
  if (params.baseAmount < offer.minAmount) {
    return { ok: false, error: `Minimum fare of ₹${offer.minAmount} required for ${offer.code}.`, discountAmount: 0, finalAmount: params.baseAmount };
  }
  if (offer.scope === 'route' && offer.routes && params.routeKey) {
    if (!offer.routes.some((r) => r.toLowerCase() === params.routeKey!.toLowerCase())) {
      return { ok: false, error: `Coupon ${offer.code} is only valid on ${offer.routes.join(', ')}.`, discountAmount: 0, finalAmount: params.baseAmount };
    }
  }
  if (offer.scope === 'operator' && offer.operators && params.operatorName) {
    if (!offer.operators.some((op) => op.toLowerCase() === params.operatorName!.toLowerCase())) {
      return { ok: false, error: `Coupon ${offer.code} is only valid on ${offer.operators.join(', ')}.`, discountAmount: 0, finalAmount: params.baseAmount };
    }
  }
  const rawDiscount =
    offer.discountType === 'flat'
      ? offer.discountValue
      : Math.round((params.baseAmount * offer.discountValue) / 100);
  const discountAmount = Math.min(rawDiscount, offer.maxDiscount, Math.max(0, params.baseAmount - 1));
  return {
    ok: true,
    discountAmount,
    finalAmount: Math.max(1, params.baseAmount - discountAmount),
    offer,
  };
}

export function interpolateRoute(
  waypoints: [number, number][],
  progress: number
): { lat: number; lng: number; segmentIndex: number } {
  const clamped = Math.max(0, Math.min(0.9999, progress));
  const totalSegments = waypoints.length - 1;
  const scaled = clamped * totalSegments;
  const idx = Math.floor(scaled);
  const localT = scaled - idx;
  const [lat1, lng1] = waypoints[idx];
  const [lat2, lng2] = waypoints[idx + 1];
  return {
    lat: Number((lat1 + (lat2 - lat1) * localT).toFixed(5)),
    lng: Number((lng1 + (lng2 - lng1) * localT).toFixed(5)),
    segmentIndex: idx,
  };
}

export function buildTrackingTelemetry(rawKeyInput: string) {
  const rawKey = String(rawKeyInput || '').toLowerCase().trim();
  const route = ROUTE_PATHS[rawKey] || ROUTE_PATHS['tirupati-bengaluru'];
  const cycleMs = 12 * 60 * 1000;
  const seedOffset = Array.from(rawKey).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 9000;
  const progress = ((Date.now() + seedOffset) % cycleMs) / cycleMs;
  const pos = interpolateRoute(route.waypoints, progress);
  const speedKmh = 62 + Math.round(Math.sin(progress * Math.PI * 6) * 8);
  const distanceRemainingKm = Math.max(2, Math.round(route.totalKm * (1 - progress)));
  const etaMinutes = Math.max(4, Math.round((distanceRemainingKm / speedKmh) * 60));
  const nextStopIdx = Math.min(route.stops.length - 1, pos.segmentIndex + 1);

  return {
    routeKey: rawKey in ROUTE_PATHS ? rawKey : 'tirupati-bengaluru',
    fromCity: route.cities[0],
    toCity: route.cities[1],
    waypoints: route.waypoints,
    stops: route.stops,
    lat: pos.lat,
    lng: pos.lng,
    progress: Number(progress.toFixed(3)),
    speedKmh,
    distanceRemainingKm,
    totalKm: route.totalKm,
    etaMinutes,
    nextStop: route.stops[nextStopIdx],
    isSimulated: true,
    label: 'Simulated GPS Demo',
    lastUpdated: new Date().toISOString(),
  };
}

export function setJsonHeaders(res: ApiRes) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
}

export function parseBody<T = Record<string, unknown>>(req: ApiReq): T {
  if (!req.body) return {} as T;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as T;
    } catch {
      return {} as T;
    }
  }
  return req.body as T;
}

export function getQueryString(req: ApiReq, key: string): string {
  const val = req.query?.[key];
  if (Array.isArray(val)) return String(val[0] || '');
  return typeof val === 'string' ? val : '';
}

export const ALLOWED_PAYMENT_METHODS = new Set([
  'upi',
  'qr',
  'gpay',
  'phonepe',
  'paytm',
  'card',
  'debit_card',
  'credit_card',
]);

export function buildCreateOrderResponse(body: Record<string, unknown>) {
  const { bookingRef, amount, method, seatsCount, couponCode, routeKey, operatorName } = body;
  const baseAmount = Number(amount);
  const parsedSeats = Number(seatsCount);

  if (!bookingRef || typeof bookingRef !== 'string' || !/^[a-zA-Z0-9_-]{4,80}$/.test(bookingRef)) {
    return { status: 400, data: { error: 'Invalid booking reference.' } };
  }
  if (!Number.isFinite(baseAmount) || baseAmount <= 0 || baseAmount > 200000) {
    return { status: 400, data: { error: 'Invalid payment amount.' } };
  }
  if (!Number.isInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 6) {
    return { status: 400, data: { error: 'Seat count must be between 1 and 6.' } };
  }

  let finalAmount = baseAmount;
  let discountAmount = 0;
  let appliedCoupon: string | undefined;

  if (typeof couponCode === 'string' && couponCode.trim()) {
    const check = validateAndComputeCoupon({
      code: couponCode,
      baseAmount,
      routeKey: typeof routeKey === 'string' ? routeKey : undefined,
      operatorName: typeof operatorName === 'string' ? operatorName : undefined,
    });
    if (!check.ok) {
      return { status: 400, data: { error: check.error || 'Coupon could not be applied.' } };
    }
    finalAmount = check.finalAmount;
    discountAmount = check.discountAmount;
    appliedCoupon = check.offer!.code;
  }

  const safeMethod =
    typeof method === 'string' && ALLOWED_PAYMENT_METHODS.has(method) ? method : 'upi';

  const orderId = `ord_sbx_${crypto.randomBytes(6).toString('hex')}`;
  const verificationToken = createSignedOrderToken({
    orderId,
    bookingRef,
    amount: finalAmount,
    method: safeMethod,
    createdAt: Date.now(),
  });

  const upiUri = `upi://pay?pa=busgo.sandbox@upi&pn=BusGo%20Sandbox&tr=${encodeURIComponent(orderId)}&tn=${encodeURIComponent(`BusGo Ticket ${bookingRef}`)}&am=${finalAmount.toFixed(2)}&cu=INR`;

  return {
    status: 200,
    data: {
      orderId,
      bookingRef,
      baseAmount,
      discountAmount,
      appliedCoupon,
      amount: finalAmount,
      currency: 'INR',
      method: safeMethod,
      isSandbox: true,
      provider: process.env.RAZORPAY_KEY_ID ? 'Razorpay Sandbox' : 'BusGo Sandbox Gateway',
      verificationToken,
      upiUri,
      statelessSigned: true,
    },
  };
}

export function buildVerifyOrderResponse(body: Record<string, unknown>) {
  const { orderId, bookingRef, amount, verificationToken, outcome } = body;
  if (
    typeof orderId !== 'string' ||
    typeof bookingRef !== 'string' ||
    typeof verificationToken !== 'string'
  ) {
    return { status: 400, data: { error: 'Missing payment verification fields.' } };
  }

  const check = verifySignedOrderToken(verificationToken);
  if (!check.ok) {
    return { status: 400, data: { error: check.error } };
  }

  const order = check.payload;
  if (
    order.orderId !== orderId ||
    order.bookingRef !== bookingRef ||
    Number(amount) !== order.amount
  ) {
    return { status: 400, data: { error: 'Payment signature or amount mismatch.' } };
  }

  const safeOutcome = outcome === 'pending' || outcome === 'failed' ? outcome : 'verified';
  const transactionId = `txn_sbx_${crypto.randomBytes(6).toString('hex')}`;

  return {
    status: 200,
    data: {
      verified: safeOutcome === 'verified',
      status: safeOutcome,
      orderId: order.orderId,
      transactionId,
      amount: order.amount,
      isSandbox: true,
      provider: process.env.RAZORPAY_KEY_ID ? 'Razorpay Sandbox' : 'BusGo Sandbox Gateway',
      verifiedAt: new Date().toISOString(),
    },
  };
}

export function buildRefundResponse(body: Record<string, unknown>) {
  const { paymentId, refundAmount, originalAmount } = body;
  const rAmt = Number(refundAmount);
  const oAmt = Number(originalAmount);
  if (
    typeof paymentId !== 'string' ||
    !paymentId.trim() ||
    !Number.isFinite(rAmt) ||
    !Number.isFinite(oAmt) ||
    rAmt < 0 ||
    rAmt > oAmt
  ) {
    return { status: 400, data: { error: 'Invalid refund request parameters.' } };
  }
  const refundRef = `rfd_sbx_${crypto.randomBytes(5).toString('hex')}`;
  return {
    status: 200,
    data: {
      refundRef,
      paymentId,
      refundAmount: rAmt,
      refundStatus: 'processing',
      isSandbox: true,
      message: 'Refund initiated with sandbox gateway. Final completion requires provider confirmation.',
      initiatedAt: new Date().toISOString(),
    },
  };
}
