import { DEFAULT_OFFERS, getTodayIST } from '../data/offers';
import type { TrackingTelemetry } from '../types';

export interface DemoOrderInfo {
  orderId: string;
  bookingRef: string;
  baseAmount: number;
  discountAmount: number;
  appliedCoupon?: string;
  amount: number;
  verificationToken: string;
  upiUri: string;
  provider: string;
  isSandbox: true;
  isDemoFallback: true;
}

export interface LocalCouponResult {
  valid: boolean;
  code?: string;
  title?: string;
  discountAmount: number;
  finalAmount: number;
  error?: string;
}

export const DEMO_PAYMENT_BANNER = 'Demo Payment – No Real Money Deducted.';

export const OPTIONAL_INTEGRATIONS = [
  {
    name: 'Razorpay',
    envVars: 'RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET',
    demoBehavior: 'Using simulated Demo Payment flow (no real money deducted).',
  },
  {
    name: 'Payment Signing',
    envVars: 'PAYMENT_SIGNING_SECRET',
    demoBehavior: 'Using built-in sandbox signing for demo orders only.',
  },
  {
    name: 'Google Maps',
    envVars: 'VITE_GOOGLE_MAPS_API_KEY',
    demoBehavior: 'Using OpenStreetMap + Leaflet with Simulated GPS Demo.',
  },
  {
    name: 'SMS Notifications',
    envVars: 'SMS_PROVIDER_API_KEY',
    demoBehavior: 'Skipping external SMS delivery; alerts stay in-app.',
  },
  {
    name: 'WhatsApp Notifications',
    envVars: 'WHATSAPP_API_TOKEN',
    demoBehavior: 'Skipping external WhatsApp delivery; ticket remains downloadable as PDF.',
  },
] as const;

export function randomDemoToken(prefix: string): string {
  const part = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${part}`;
}

export function validateCouponLocally(params: {
  code: string;
  baseAmount: number;
  routeKey?: string;
  operatorName?: string;
}): LocalCouponResult {
  const normalized = params.code.trim().toUpperCase();
  const offer = DEFAULT_OFFERS.find((o) => o.code.toUpperCase() === normalized);
  if (!offer || !offer.active) {
    return {
      valid: false,
      discountAmount: 0,
      finalAmount: params.baseAmount,
      error: 'Coupon code not found or inactive.',
    };
  }
  const today = getTodayIST();
  if (today < offer.startDate || today > offer.endDate) {
    return {
      valid: false,
      discountAmount: 0,
      finalAmount: params.baseAmount,
      error: `Coupon ${offer.code} is not active today (${today} IST).`,
    };
  }
  if (params.baseAmount < offer.minAmount) {
    return {
      valid: false,
      discountAmount: 0,
      finalAmount: params.baseAmount,
      error: `Minimum fare of ₹${offer.minAmount} required for ${offer.code}.`,
    };
  }
  if (offer.scope === 'route' && offer.routes && params.routeKey) {
    if (!offer.routes.some((r) => r.toLowerCase() === params.routeKey!.toLowerCase())) {
      return {
        valid: false,
        discountAmount: 0,
        finalAmount: params.baseAmount,
        error: `Coupon ${offer.code} is only valid on ${offer.routes.join(', ')}.`,
      };
    }
  }
  if (offer.scope === 'operator' && offer.operators && params.operatorName) {
    if (!offer.operators.some((op) => op.toLowerCase() === params.operatorName!.toLowerCase())) {
      return {
        valid: false,
        discountAmount: 0,
        finalAmount: params.baseAmount,
        error: `Coupon ${offer.code} is only valid on ${offer.operators.join(', ')}.`,
      };
    }
  }
  const rawDiscount =
    offer.discountType === 'flat'
      ? offer.discountValue
      : Math.round((params.baseAmount * offer.discountValue) / 100);
  const discountAmount = Math.min(rawDiscount, offer.maxDiscount, Math.max(0, params.baseAmount - 1));
  return {
    valid: true,
    code: offer.code,
    title: offer.title,
    discountAmount,
    finalAmount: Math.max(1, params.baseAmount - discountAmount),
  };
}

export function createLocalDemoOrder(params: {
  bookingRef: string;
  baseAmount: number;
  couponCode?: string;
  routeKey?: string;
  operatorName?: string;
}): DemoOrderInfo {
  let finalAmount = params.baseAmount;
  let discountAmount = 0;
  let appliedCoupon: string | undefined;

  if (params.couponCode) {
    const check = validateCouponLocally({
      code: params.couponCode,
      baseAmount: params.baseAmount,
      routeKey: params.routeKey,
      operatorName: params.operatorName,
    });
    if (check.valid && check.code) {
      finalAmount = check.finalAmount;
      discountAmount = check.discountAmount;
      appliedCoupon = check.code;
    }
  }

  const orderId = randomDemoToken('ord_demo');
  const upiUri = `upi://pay?pa=busgo.demo@upi&pn=BusGo%20Demo&tr=${encodeURIComponent(orderId)}&tn=${encodeURIComponent(`BusGo Demo Ticket ${params.bookingRef}`)}&am=${finalAmount.toFixed(2)}&cu=INR`;

  return {
    orderId,
    bookingRef: params.bookingRef,
    baseAmount: params.baseAmount,
    discountAmount,
    appliedCoupon,
    amount: finalAmount,
    verificationToken: `demo_local_${orderId}`,
    upiUri,
    provider: 'BusGo Demo Payment (No Real Money)',
    isSandbox: true,
    isDemoFallback: true,
  };
}

export function verifyLocalDemoOrder(outcome: 'verified' | 'pending' | 'failed', amount: number) {
  return {
    verified: outcome === 'verified',
    status: outcome,
    transactionId: randomDemoToken('txn_demo'),
    amount,
    provider: 'BusGo Demo Payment (No Real Money)',
    isSandbox: true as const,
  };
}

// Local Simulated GPS Demo routes so tracking works smoothly even on static deploys without /api/tracking
const LOCAL_ROUTE_PATHS: Record<
  string,
  { cities: [string, string]; waypoints: [number, number][]; stops: string[]; totalKm: number }
> = {
  'tirupati-bengaluru': {
    cities: ['Tirupati', 'Bengaluru'],
    stops: ['Tirupati APSRTC', 'Chittoor Bypass', 'Palamaner', 'Kolar', 'KR Puram', 'Majestic Bengaluru'],
    waypoints: [[13.6288, 79.4192], [13.2172, 79.1003], [13.2007, 78.7495], [13.1367, 78.1292], [13.0012, 77.6845], [12.9767, 77.5713]],
    totalKm: 252,
  },
  'bengaluru-tirupati': {
    cities: ['Bengaluru', 'Tirupati'],
    stops: ['Majestic Bengaluru', 'KR Puram', 'Kolar', 'Palamaner', 'Chittoor Bypass', 'Tirupati APSRTC'],
    waypoints: [[12.9767, 77.5713], [13.0012, 77.6845], [13.1367, 78.1292], [13.2007, 78.7495], [13.2172, 79.1003], [13.6288, 79.4192]],
    totalKm: 252,
  },
  'hyderabad-bengaluru': {
    cities: ['Hyderabad', 'Bengaluru'],
    stops: ['MGBS Hyderabad', 'Jadcherla', 'Kurnool', 'Anantapur', 'Chikkaballapur', 'Majestic Bengaluru'],
    waypoints: [[17.3782, 78.4836], [16.7591, 78.1333], [15.8281, 78.0373], [14.6819, 77.6006], [13.4355, 77.7315], [12.9767, 77.5713]],
    totalKm: 575,
  },
  'chennai-bengaluru': {
    cities: ['Chennai', 'Bengaluru'],
    stops: ['Koyambedu Chennai', 'Sriperumbudur', 'Vellore', 'Krishnagiri', 'Hosur', 'Electronic City Bengaluru'],
    waypoints: [[13.0694, 80.1948], [12.9675, 79.9419], [12.9165, 79.1325], [12.5186, 78.2137], [12.7409, 77.8253], [12.8452, 77.6602]],
    totalKm: 348,
  },
  'hyderabad-vijayawada': {
    cities: ['Hyderabad', 'Vijayawada'],
    stops: ['MGBS Hyderabad', 'Choutuppal', 'Suryapet', 'Kodad', 'Nandigama', 'PNBS Vijayawada'],
    waypoints: [[17.3782, 78.4836], [17.2535, 78.8931], [17.1439, 79.6239], [16.9979, 79.9612], [16.7745, 80.2892], [16.5062, 80.648]],
    totalKm: 274,
  },
  'tirupati-chennai': {
    cities: ['Tirupati', 'Chennai'],
    stops: ['Tirupati Central', 'Puttur', 'Tiruttani', 'Tiruvallur', 'Poonamallee', 'Koyambedu Chennai'],
    waypoints: [[13.6288, 79.4192], [13.4384, 79.553], [13.1786, 79.6119], [13.1438, 79.9089], [13.0473, 80.0945], [13.0694, 80.1948]],
    totalKm: 138,
  },
  'chennai-madurai': {
    cities: ['Chennai', 'Madurai'],
    stops: ['Koyambedu Chennai', 'Chengalpattu', 'Villupuram', 'Trichy', 'Dindigul', 'Mattuthavani Madurai'],
    waypoints: [[13.0694, 80.1948], [12.6918, 79.9756], [11.9401, 79.4861], [10.7905, 78.7047], [10.3673, 77.9803], [9.9252, 78.1198]],
    totalKm: 462,
  },
  'bengaluru-kochi': {
    cities: ['Bengaluru', 'Kochi'],
    stops: ['Majestic Bengaluru', 'Hosur', 'Salem', 'Coimbatore', 'Thrissur', 'Vyttila Kochi'],
    waypoints: [[12.9767, 77.5713], [12.7409, 77.8253], [11.6643, 78.146], [11.0168, 76.9558], [10.5276, 76.2144], [9.9671, 76.3186]],
    totalKm: 552,
  },
  'bengaluru-mysuru': {
    cities: ['Bengaluru', 'Mysuru'],
    stops: ['Majestic Bengaluru', 'Bidadi', 'Ramanagara', 'Channapatna', 'Mandya', 'Mysuru Suburb'],
    waypoints: [[12.9767, 77.5713], [12.7966, 77.3863], [12.715, 77.2813], [12.6518, 77.2067], [12.5218, 76.8951], [12.2958, 76.6394]],
    totalKm: 145,
  },
  'hyderabad-visakhapatnam': {
    cities: ['Hyderabad', 'Visakhapatnam'],
    stops: ['MGBS Hyderabad', 'Suryapet', 'Vijayawada', 'Eluru', 'Rajahmundry', 'Dwaraka Visakhapatnam'],
    waypoints: [[17.3782, 78.4836], [17.1439, 79.6239], [16.5062, 80.648], [16.7107, 81.0952], [17.0005, 81.804], [17.6868, 83.2185]],
    totalKm: 620,
  },
  'mumbai-pune': {
    cities: ['Mumbai', 'Pune'],
    stops: ['Dadar Mumbai', 'Vashi', 'Panvel', 'Lonavala', 'Talegaon', 'Wakad Pune'],
    waypoints: [[19.0178, 72.8478], [19.0771, 72.9986], [18.9894, 73.1175], [18.7557, 73.4091], [18.735, 73.6756], [18.5987, 73.7647]],
    totalKm: 150,
  },
  'kadapa-chennai': {
    cities: ['Kadapa', 'Chennai'],
    stops: ['Kadapa Old Stand', 'Nandalur', 'Rajampet', 'Kodur', 'Tiruvallur', 'Koyambedu Chennai'],
    waypoints: [[14.4673, 78.8242], [14.2738, 79.118], [14.1956, 79.1586], [13.9547, 79.3547], [13.1438, 79.9089], [13.0694, 80.1948]],
    totalKm: 268,
  },
  'tirupati-kadapa': {
    cities: ['Tirupati', 'Kadapa'],
    stops: ['Tirupati Central', 'Renigunta', 'Kodur', 'Rajampet', 'Nandalur', 'Kadapa Bus Stand'],
    waypoints: [[13.6288, 79.4192], [13.6499, 79.5122], [13.9547, 79.3547], [14.1956, 79.1586], [14.2738, 79.118], [14.4673, 78.8242]],
    totalKm: 138,
  },
  'tirupati-hyderabad': {
    cities: ['Tirupati', 'Hyderabad'],
    stops: ['Tirupati RTC', 'Naidupeta', 'Nellore', 'Ongole', 'Nalgonda', 'MGBS Hyderabad'],
    waypoints: [[13.6288, 79.4192], [13.9041, 79.8981], [14.4426, 79.9865], [15.5057, 80.0499], [17.0575, 79.269], [17.3782, 78.4836]],
    totalKm: 558,
  },
};

export function buildLocalTrackingTelemetry(rawKeyInput: string): TrackingTelemetry {
  const rawKey = String(rawKeyInput || '').toLowerCase().trim();
  const route = LOCAL_ROUTE_PATHS[rawKey] || LOCAL_ROUTE_PATHS['tirupati-bengaluru'];
  const cycleMs = 12 * 60 * 1000;
  const seedOffset = Array.from(rawKey).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 9000;
  const progress = ((Date.now() + seedOffset) % cycleMs) / cycleMs;
  const clamped = Math.max(0, Math.min(0.9999, progress));
  const scaled = clamped * (route.waypoints.length - 1);
  const idx = Math.floor(scaled);
  const localT = scaled - idx;
  const [lat1, lng1] = route.waypoints[idx];
  const [lat2, lng2] = route.waypoints[idx + 1];
  const lat = Number((lat1 + (lat2 - lat1) * localT).toFixed(5));
  const lng = Number((lng1 + (lng2 - lng1) * localT).toFixed(5));
  const speedKmh = 62 + Math.round(Math.sin(progress * Math.PI * 6) * 8);
  const distanceRemainingKm = Math.max(2, Math.round(route.totalKm * (1 - progress)));
  const etaMinutes = Math.max(4, Math.round((distanceRemainingKm / speedKmh) * 60));
  const nextStopIdx = Math.min(route.stops.length - 1, idx + 1);

  return {
    routeKey: rawKey in LOCAL_ROUTE_PATHS ? rawKey : 'tirupati-bengaluru',
    fromCity: route.cities[0],
    toCity: route.cities[1],
    waypoints: route.waypoints,
    stops: route.stops,
    lat,
    lng,
    progress: Number(progress.toFixed(3)),
    speedKmh,
    distanceRemainingKm,
    totalKm: route.totalKm,
    etaMinutes,
    nextStop: route.stops[nextStopIdx],
    isSimulated: true,
    label: 'Simulated GPS Demo (No API Key Required)',
    lastUpdated: new Date().toISOString(),
  };
}
