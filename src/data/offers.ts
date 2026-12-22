export type OfferScope = 'festival' | 'route' | 'operator';

export interface BusOffer {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  festivalName?: string;
  scope: OfferScope;
  discountType: 'percent' | 'flat';
  discountValue: number;
  maxDiscount: number;
  minAmount: number;
  startDate: string; // YYYY-MM-DD (IST)
  endDate: string;   // YYYY-MM-DD (IST)
  routes?: string[]; // e.g. ['tirupati-bengaluru']
  operators?: string[]; // e.g. ['Royal Express']
  firstBookingOnly?: boolean;
  usageLimit?: number;
  active: boolean;
  isDemoOffer: true;
  accentFrom: string;
  accentTo: string;
}

export const INDIAN_FESTIVALS = [
  'Sankranti / Pongal',
  'Republic Day',
  "Valentine's Day",
  'Holi',
  'Ugadi',
  'Eid',
  'Independence Day',
  'Ganesh Chaturthi',
  'Dussehra',
  'Diwali',
  'Christmas',
  'New Year',
] as const;

export function getTodayIST(): string {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().split('T')[0];
}

/**
 * Sample festival, route, and operator promotions configured honestly as demo offers.
 * Automatic IST date filtering ensures only currently active promotions are shown.
 */
export const DEFAULT_OFFERS: BusOffer[] = [
  {
    id: 'off_christmas_2026',
    code: 'XMAS10',
    title: 'Christmas Special — 10% OFF',
    subtitle: 'Sample festive discount on intercity AC & sleeper coaches',
    festivalName: 'Christmas',
    scope: 'festival',
    discountType: 'percent',
    discountValue: 10,
    maxDiscount: 250,
    minAmount: 350,
    startDate: '2026-12-15',
    endDate: '2026-12-27',
    active: true,
    isDemoOffer: true,
    accentFrom: '#164e63',
    accentTo: '#0f172a',
  },
  {
    id: 'off_newyear_2027',
    code: 'NEWYEAR300',
    title: 'New Year Celebration — Up to ₹300 OFF',
    subtitle: 'Sample year-end travel offer on bookings above ₹700',
    festivalName: 'New Year',
    scope: 'festival',
    discountType: 'percent',
    discountValue: 15,
    maxDiscount: 300,
    minAmount: 700,
    startDate: '2026-12-20',
    endDate: '2027-01-05',
    active: true,
    isDemoOffer: true,
    accentFrom: '#1e3a8a',
    accentTo: '#0c1a36',
  },
  {
    id: 'off_sankranti_2027',
    code: 'PONGAL15',
    title: 'Sankranti / Pongal Special — 15% OFF',
    subtitle: 'Upcoming sample festival offer across South India routes',
    festivalName: 'Sankranti / Pongal',
    scope: 'festival',
    discountType: 'percent',
    discountValue: 15,
    maxDiscount: 250,
    minAmount: 400,
    startDate: '2027-01-10',
    endDate: '2027-01-18',
    active: true,
    isDemoOffer: true,
    accentFrom: '#7c2d12',
    accentTo: '#1c1917',
  },
  {
    id: 'off_route_tir_blr',
    code: 'TIRBLR10',
    title: 'Tirupati → Bengaluru — 10% OFF',
    subtitle: 'Sample route discount valid on eligible coaches',
    scope: 'route',
    discountType: 'percent',
    discountValue: 10,
    maxDiscount: 150,
    minAmount: 300,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    routes: ['tirupati-bengaluru'],
    active: true,
    isDemoOffer: true,
    accentFrom: '#0b3b75',
    accentTo: '#172554',
  },
  {
    id: 'off_route_kdp_chn',
    code: 'KDPCHN15',
    title: 'Kadapa → Chennai — 15% OFF',
    subtitle: 'Sample route discount on Kadapa–Chennai corridor',
    scope: 'route',
    discountType: 'percent',
    discountValue: 15,
    maxDiscount: 200,
    minAmount: 400,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    routes: ['kadapa-chennai'],
    active: true,
    isDemoOffer: true,
    accentFrom: '#064e3b',
    accentTo: '#0f172a',
  },
  {
    id: 'off_route_tir_hyd',
    code: 'TIRHYD10',
    title: 'Tirupati → Hyderabad — 10% OFF',
    subtitle: 'Sample overnight sleeper route benefit',
    scope: 'route',
    discountType: 'percent',
    discountValue: 10,
    maxDiscount: 200,
    minAmount: 600,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    routes: ['tirupati-hyderabad'],
    active: true,
    isDemoOffer: true,
    accentFrom: '#4c1d95',
    accentTo: '#0f172a',
  },
  {
    id: 'off_route_blr_tir',
    code: 'BLRTIR12',
    title: 'Bengaluru → Tirupati — 12% OFF',
    subtitle: 'Sample return-route discount for pilgrim travellers',
    scope: 'route',
    discountType: 'percent',
    discountValue: 12,
    maxDiscount: 180,
    minAmount: 400,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    routes: ['bengaluru-tirupati'],
    active: true,
    isDemoOffer: true,
    accentFrom: '#7f1d1d',
    accentTo: '#1c1917',
  },
  {
    id: 'off_op_royal',
    code: 'ROYAL10',
    title: 'Royal Express — 10% OFF',
    subtitle: 'Sample operator-exclusive discount on Royal Express fleet',
    scope: 'operator',
    discountType: 'percent',
    discountValue: 10,
    maxDiscount: 200,
    minAmount: 400,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    operators: ['Royal Express'],
    active: true,
    isDemoOffer: true,
    accentFrom: '#1e3a8a',
    accentTo: '#1e293b',
  },
  {
    id: 'off_op_greenline',
    code: 'GREEN15',
    title: 'GreenLine Travels — 15% OFF',
    subtitle: 'Sample operator-exclusive discount on GreenLine coaches',
    scope: 'operator',
    discountType: 'percent',
    discountValue: 15,
    maxDiscount: 220,
    minAmount: 350,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    operators: ['GreenLine Travels'],
    active: true,
    isDemoOffer: true,
    accentFrom: '#064e3b',
    accentTo: '#0f172a',
  },
  {
    id: 'off_op_sunrise',
    code: 'SUNRISE12',
    title: 'Sunrise Tours — 12% OFF',
    subtitle: 'Sample operator-exclusive discount on Sunrise Tours buses',
    scope: 'operator',
    discountType: 'percent',
    discountValue: 12,
    maxDiscount: 150,
    minAmount: 300,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
    operators: ['Sunrise Tours'],
    active: true,
    isDemoOffer: true,
    accentFrom: '#854d0e',
    accentTo: '#18181b',
  },
];

export function isOfferActiveToday(offer: BusOffer, todayIST = getTodayIST()): boolean {
  return offer.active && offer.startDate <= todayIST && offer.endDate >= todayIST;
}

export function getActiveOffersForBus(
  offers: BusOffer[],
  routeKey: string,
  operatorName: string,
  todayIST = getTodayIST()
): BusOffer[] {
  const rk = routeKey.toLowerCase();
  const op = operatorName.toLowerCase();
  return offers.filter((o) => {
    if (!isOfferActiveToday(o, todayIST)) return false;
    if (o.scope === 'route') {
      return Boolean(o.routes?.some((r) => r.toLowerCase() === rk));
    }
    if (o.scope === 'operator') {
      return Boolean(o.operators?.some((n) => n.toLowerCase() === op));
    }
    return true;
  });
}

export function getBestOfferBadge(offers: BusOffer[]): string | null {
  if (offers.length === 0) return null;
  const best = [...offers].sort((a, b) => b.discountValue - a.discountValue)[0];
  if (best.discountType === 'flat') return `₹${best.discountValue} OFF`;
  if (best.scope === 'festival') return `FESTIVE ${best.discountValue}% OFF`;
  return `${best.discountValue}% OFF`;
}

export function daysUntilExpiryIST(endDate: string): number {
  const today = new Date(`${getTodayIST()}T00:00:00+05:30`).getTime();
  const end = new Date(`${endDate}T23:59:59+05:30`).getTime();
  return Math.max(0, Math.ceil((end - today) / (1000 * 60 * 60 * 24)));
}
