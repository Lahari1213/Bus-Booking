import { BUSGO_IMAGES } from './images';
import type { BusItem } from '../types';

export interface CancellationSlab {
  window: string;
  charge: string;
  refundPercent: number;
  freeCancel: boolean;
}

export interface ReschedulePolicy {
  eligible: boolean;
  cutoff: string;
  fee: string;
  options: string;
}

export type LogoMotif =
  | 'crown'
  | 'leaf'
  | 'sun'
  | 'star'
  | 'wings'
  | 'compass'
  | 'diamond'
  | 'flame'
  | 'shield';

export interface OperatorBrand {
  key: string;
  name: string;
  shortName: string;
  colorSchemeLabel: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textOnPrimary: string;
  textOnSecondary: string;
  motif: LogoMotif;
  tagline: string;
  fleetModel: string;
  isMultiAxle: boolean;
  exteriorPhoto?: string; // Present strictly when photo colour genuinely matches operator livery
  isDemoBrand: true;
  cancellationSlabs: CancellationSlab[];
  reschedule: ReschedulePolicy;
  offers: string[];
  travelNotes: string[];
}

export const OPERATOR_BRANDS: Record<string, OperatorBrand> = {
  'Royal Express': {
    key: 'royal-express',
    name: 'Royal Express',
    shortName: 'ROYAL',
    colorSchemeLabel: 'Royal Blue + Silver',
    primaryColor: '#1E3A8A',
    secondaryColor: '#CBD5E1',
    accentColor: '#93C5FD',
    textOnPrimary: '#FFFFFF',
    textOnSecondary: '#0F172A',
    motif: 'crown',
    tagline: 'Signature Highway Comfort',
    fleetModel: 'Volvo 9600 Multi-Axle AC Sleeper',
    isMultiAxle: true,
    exteriorPhoto: BUSGO_IMAGES.coachNavySilver,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 24 hrs before departure', charge: '20% of fare', refundPercent: 80, freeCancel: false },
      { window: '12 to 24 hrs before departure', charge: '50% of fare', refundPercent: 50, freeCancel: false },
      { window: '6 to 12 hrs before departure', charge: '75% of fare', refundPercent: 25, freeCancel: false },
      { window: 'Less than 6 hrs before departure', charge: '100% of fare', refundPercent: 0, freeCancel: false },
    ],
    reschedule: {
      eligible: true,
      cutoff: 'Up to 6 hours before scheduled departure',
      fee: 'Free 1st date change (fare difference applies)',
      options: 'Switch to another Royal Express service on the same route within 7 days.',
    },
    offers: ['Demo Offer: Complimentary water bottle & fresh linen on overnight berths', 'Demo Offer: 10% early-bird discount for bookings 5+ days ahead'],
    travelNotes: ['Arrive at boarding point 15 minutes before departure.', 'Valid government photo ID required while boarding.'],
  },
  'GreenLine Travels': {
    key: 'greenline-travels',
    name: 'GreenLine Travels',
    shortName: 'GREENLINE',
    colorSchemeLabel: 'Dark Green + Gold',
    primaryColor: '#064E3B',
    secondaryColor: '#D4AF37',
    accentColor: '#FDE68A',
    textOnPrimary: '#FFFFFF',
    textOnSecondary: '#0F172A',
    motif: 'leaf',
    tagline: 'Smooth Interstate Journeys',
    fleetModel: 'BharatBenz 1624 AC Multi-Axle Sleeper',
    isMultiAxle: true,
    exteriorPhoto: BUSGO_IMAGES.coachGreenGold,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 36 hrs before departure', charge: 'Free cancellation', refundPercent: 100, freeCancel: true },
      { window: '12 to 36 hrs before departure', charge: '25% of fare', refundPercent: 75, freeCancel: false },
      { window: '4 to 12 hrs before departure', charge: '60% of fare', refundPercent: 40, freeCancel: false },
      { window: 'Less than 4 hrs before departure', charge: '100% of fare', refundPercent: 0, freeCancel: false },
    ],
    reschedule: {
      eligible: true,
      cutoff: 'Up to 8 hours before departure',
      fee: '₹50 convenience fee + fare difference',
      options: 'Reschedule once to any GreenLine Travels coach on the same corridor.',
    },
    offers: ['Demo Offer: Zero cancellation charge when cancelled 36+ hours early'],
    travelNotes: ['GPS simulation shown when live vehicle tracker is offline.', 'Pets and hazardous luggage are not permitted.'],
  },
  'Sunrise Tours': {
    key: 'sunrise-tours',
    name: 'Sunrise Tours',
    shortName: 'SUNRISE',
    colorSchemeLabel: 'Yellow + Black',
    primaryColor: '#EAB308',
    secondaryColor: '#111827',
    accentColor: '#FEF08A',
    textOnPrimary: '#0F172A',
    textOnSecondary: '#FACC15',
    motif: 'sun',
    tagline: 'Punctual Daytime Express',
    fleetModel: 'Ashok Leyland Viking Express Seater',
    isMultiAxle: false,
    exteriorPhoto: BUSGO_IMAGES.coachYellowBlack,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 24 hrs before departure', charge: '15% of fare', refundPercent: 85, freeCancel: false },
      { window: '12 to 24 hrs before departure', charge: '40% of fare', refundPercent: 60, freeCancel: false },
      { window: 'Less than 12 hrs before departure', charge: '75% of fare', refundPercent: 25, freeCancel: false },
    ],
    reschedule: {
      eligible: true,
      cutoff: 'Up to 4 hours before departure',
      fee: '₹40 flat change fee',
      options: 'Move to an earlier or later daytime Sunrise Tours departure.',
    },
    offers: ['Demo Offer: Budget-friendly family seating with wide legroom'],
    travelNotes: ['One rest stop of 15 minutes included on routes over 4 hours.'],
  },
  'BlueStar Travels': {
    key: 'bluestar-travels',
    name: 'BlueStar Travels',
    shortName: 'BLUESTAR',
    colorSchemeLabel: 'Blue + White',
    primaryColor: '#0369A1',
    secondaryColor: '#F8FAFC',
    accentColor: '#38BDF8',
    textOnPrimary: '#FFFFFF',
    textOnSecondary: '#0C4A6E',
    motif: 'star',
    tagline: 'Bright Reliable Connections',
    fleetModel: 'Volvo B8R AC Semi-Sleeper',
    isMultiAxle: false,
    exteriorPhoto: BUSGO_IMAGES.heroCoach,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 24 hrs before departure', charge: '20% of fare', refundPercent: 80, freeCancel: false },
      { window: '8 to 24 hrs before departure', charge: '50% of fare', refundPercent: 50, freeCancel: false },
      { window: 'Less than 8 hrs before departure', charge: '100% of fare', refundPercent: 0, freeCancel: false },
    ],
    reschedule: {
      eligible: true,
      cutoff: 'Up to 6 hours before departure',
      fee: 'Free if fare matches; difference payable otherwise',
      options: 'Change travel date within 5 days through My Bookings.',
    },
    offers: ['Demo Offer: Extra luggage allowance up to 15 kg per passenger'],
    travelNotes: ['Reading lights and USB charging ports at every window seat.'],
  },
  'DreamWay Express': {
    key: 'dreamway-express',
    name: 'DreamWay Express',
    shortName: 'DREAMWAY',
    colorSchemeLabel: 'Maroon + Silver',
    primaryColor: '#7F1D1D',
    secondaryColor: '#E2E8F0',
    accentColor: '#FCA5A5',
    textOnPrimary: '#FFFFFF',
    textOnSecondary: '#7F1D1D',
    motif: 'wings',
    tagline: 'Overnight Luxury Sleeper',
    fleetModel: 'Scania Metrolink Multi-Axle Sleeper',
    isMultiAxle: true,
    exteriorPhoto: BUSGO_IMAGES.coachMaroonSilver,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 48 hrs before departure', charge: 'Free cancellation', refundPercent: 100, freeCancel: true },
      { window: '24 to 48 hrs before departure', charge: '20% of fare', refundPercent: 80, freeCancel: false },
      { window: '12 to 24 hrs before departure', charge: '50% of fare', refundPercent: 50, freeCancel: false },
      { window: 'Less than 12 hrs before departure', charge: '100% of fare', refundPercent: 0, freeCancel: false },
    ],
    reschedule: {
      eligible: true,
      cutoff: 'Up to 12 hours before departure',
      fee: 'No fee on first reschedule',
      options: 'Upgrade to lower single berth by paying the difference.',
    },
    offers: ['Demo Offer: Fresh blanket & pillow provided on every sleeper berth'],
    travelNotes: ['Privacy curtains installed on both lower and upper decks.'],
  },
  'SkyRoute Travels': {
    key: 'skyroute-travels',
    name: 'SkyRoute Travels',
    shortName: 'SKYROUTE',
    colorSchemeLabel: 'Purple + White',
    primaryColor: '#581C87',
    secondaryColor: '#F5F3FF',
    accentColor: '#C084FC',
    textOnPrimary: '#FFFFFF',
    textOnSecondary: '#581C87',
    motif: 'compass',
    tagline: 'Elevated South India Travel',
    fleetModel: 'Mercedes-Benz SHD 2+1 Sleeper',
    isMultiAxle: true,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 24 hrs before departure', charge: '25% of fare', refundPercent: 75, freeCancel: false },
      { window: '12 to 24 hrs before departure', charge: '50% of fare', refundPercent: 50, freeCancel: false },
      { window: 'Less than 12 hrs before departure', charge: '85% of fare', refundPercent: 15, freeCancel: false },
    ],
    reschedule: {
      eligible: true,
      cutoff: 'Up to 8 hours before departure',
      fee: '₹60 per seat',
      options: 'Valid for date shifts up to 10 days ahead.',
    },
    offers: ['Demo Offer: Dedicated female-priority lower single berths'],
    travelNotes: ['Illustrative coach livery artwork shown for this demonstration brand.'],
  },
  'Deccan Goldline': {
    key: 'deccan-goldline',
    name: 'Deccan Goldline',
    shortName: 'DECCAN',
    colorSchemeLabel: 'Navy Blue + Gold',
    primaryColor: '#0F172A',
    secondaryColor: '#D97706',
    accentColor: '#FCD34D',
    textOnPrimary: '#FFFFFF',
    textOnSecondary: '#0F172A',
    motif: 'diamond',
    tagline: 'Executive Long-Haul Fleet',
    fleetModel: 'Volvo B11R Multi-Axle Sleeper',
    isMultiAxle: true,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 24 hrs before departure', charge: '20% of fare', refundPercent: 80, freeCancel: false },
      { window: '12 to 24 hrs before departure', charge: '45% of fare', refundPercent: 55, freeCancel: false },
      { window: 'Less than 12 hrs before departure', charge: '100% of fare', refundPercent: 0, freeCancel: false },
    ],
    reschedule: {
      eligible: true,
      cutoff: 'Up to 6 hours before departure',
      fee: '₹75 per seat + fare difference',
      options: 'Reschedule once across any Deccan Goldline night departure.',
    },
    offers: ['Demo Offer: Complimentary mineral water & onboard Wi-Fi'],
    travelNotes: ['Air suspension multi-axle chassis for smooth night rest.'],
  },
  'CrimsonWay Coaches': {
    key: 'crimsonway-coaches',
    name: 'CrimsonWay Coaches',
    shortName: 'CRIMSONWAY',
    colorSchemeLabel: 'Red + White',
    primaryColor: '#B91C1C',
    secondaryColor: '#FFFFFF',
    accentColor: '#FCA5A5',
    textOnPrimary: '#FFFFFF',
    textOnSecondary: '#991B1B',
    motif: 'flame',
    tagline: 'Fast Coastal & City Links',
    fleetModel: 'BharatBenz 2+2 AC Semi-Sleeper',
    isMultiAxle: false,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 24 hrs before departure', charge: '15% of fare', refundPercent: 85, freeCancel: false },
      { window: '6 to 24 hrs before departure', charge: '50% of fare', refundPercent: 50, freeCancel: false },
      { window: 'Less than 6 hrs before departure', charge: '100% of fare', refundPercent: 0, freeCancel: false },
    ],
    reschedule: {
      eligible: true,
      cutoff: 'Up to 4 hours before departure',
      fee: '₹50 flat fee',
      options: 'Swap timing same day if seats are open.',
    },
    offers: ['Demo Offer: Express pickup at major metro junctions'],
    travelNotes: ['Digital QR boarding accepted — no printout needed.'],
  },
  'Obsidian Prime': {
    key: 'obsidian-prime',
    name: 'Obsidian Prime',
    shortName: 'OBSIDIAN',
    colorSchemeLabel: 'Black + Metallic Grey',
    primaryColor: '#18181B',
    secondaryColor: '#94A3B8',
    accentColor: '#E2E8F0',
    textOnPrimary: '#FFFFFF',
    textOnSecondary: '#0F172A',
    motif: 'shield',
    tagline: 'Quiet Nighttime Executive',
    fleetModel: 'Scania HD Executive AC Sleeper',
    isMultiAxle: true,
    isDemoBrand: true,
    cancellationSlabs: [
      { window: 'More than 36 hrs before departure', charge: 'Free cancellation', refundPercent: 100, freeCancel: true },
      { window: '12 to 36 hrs before departure', charge: '30% of fare', refundPercent: 70, freeCancel: false },
      { window: 'Less than 12 hrs before departure', charge: '100% of fare', refundPercent: 0, freeCancel: false },
    ],
    reschedule: {
      eligible: false,
      cutoff: 'Rescheduling unavailable on discounted executive fares',
      fee: 'Cancel and rebook if travel plans change',
      options: 'Refund follows the cancellation policy table.',
    },
    offers: ['Demo Offer: Quiet-cabin lighting after 10:30 PM'],
    travelNotes: ['Illustrative demonstration livery artwork shown for this brand.'],
  },
};

export function getBusBrand(busOrOperator: Pick<BusItem, 'operatorName'> | string): OperatorBrand {
  const name = typeof busOrOperator === 'string' ? busOrOperator : busOrOperator.operatorName;
  if (OPERATOR_BRANDS[name]) return OPERATOR_BRANDS[name];
  // Deterministic fallback mapping so older Firestore bus names also get unique rich branding
  const keys = Object.keys(OPERATOR_BRANDS);
  const hash = Array.from(name).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return OPERATOR_BRANDS[keys[hash % keys.length]];
}
