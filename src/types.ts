export type LanguageCode = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml';

export type ThemeMode = 'light' | 'dark';

export type AppView =
  | 'home'
  | 'search'
  | 'seats'
  | 'checkout'
  | 'ticket'
  | 'bookings'
  | 'track'
  | 'support'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'admin';

export type LayoutType = 'sleeper' | 'seater' | 'semi-sleeper';

export interface BusItem {
  id: string;
  operatorName: string;
  busNumber: string;
  busType: string;
  isAC: boolean;
  layoutType: LayoutType;
  fromCity: string;
  toCity: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  distanceKm: number;
  price: number;
  totalSeats: number;
  rating: number;
  boardingPoints: string[];
  droppingPoints: string[];
  amenities: string[];
  active: boolean;
  routeKey: string;
}

export type TravelPreference = 'ac' | 'sleeper' | 'seater' | 'luxury' | 'women-friendly';

export interface SearchQuery {
  from: string;
  to: string;
  date: string;
  passengers: number;
  preferences?: TravelPreference[];
}

export interface PassengerDetail {
  seatNumber: string;
  name: string;
  age: string;
  gender: 'male' | 'female' | 'other';
  phone: string;
}

export interface BookingRecord {
  bookingId: string;
  userId: string;
  busId: string;
  operatorName: string;
  busNumber: string;
  busType: string;
  fromCity: string;
  toCity: string;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  boardingPoint: string;
  droppingPoint: string;
  seatNumbers: string[];
  passengers: PassengerDetail[];
  totalAmount: number;
  paymentId: string;
  paymentMethod: string;
  paymentStatus: 'verified' | 'pending' | 'failed' | 'refund_processing';
  bookingStatus: 'confirmed' | 'completed' | 'cancelled';
  lang: LanguageCode;
  qrPayload: string;
  routeKey?: string;
  isLocalDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PaymentHistoryItem {
  paymentId: string;
  bookingId: string;
  userId: string;
  amount: number;
  method: string;
  provider: string;
  isSandbox: boolean;
  status: 'verified' | 'pending' | 'failed' | 'refund_processing';
  createdAt: unknown;
}

export interface CancellationItem {
  id?: string;
  bookingId: string;
  userId: string;
  reason: string;
  originalAmount: number;
  refundAmount: number;
  refundPercent: number;
  refundStatus: 'pending' | 'processing' | 'completed' | 'rejected';
  createdAt: unknown;
  updatedAt: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'booking' | 'payment' | 'reminder' | 'cancellation' | 'refund' | 'schedule';
  read: boolean;
  lang: LanguageCode;
  createdAt: unknown;
}

export interface SupportTicketItem {
  id: string;
  userId: string;
  name: string;
  contact: string;
  topic: 'booking' | 'payment' | 'cancellation' | 'tracking' | 'other';
  message: string;
  lang: LanguageCode;
  status: 'open' | 'resolved';
  createdAt: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  preferredLang: LanguageCode;
  theme: ThemeMode;
  role: 'passenger' | 'admin';
  email?: string;
  phone?: string;
}

export interface TrackingTelemetry {
  routeKey: string;
  fromCity: string;
  toCity: string;
  waypoints: [number, number][];
  stops: string[];
  lat: number;
  lng: number;
  progress: number;
  speedKmh: number;
  distanceRemainingKm: number;
  totalKm: number;
  etaMinutes: number;
  nextStop: string;
  isSimulated: boolean;
  label: string;
  lastUpdated: string;
}
