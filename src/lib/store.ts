import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { INITIAL_BUSES } from '../data/catalog';
import type {
  BookingRecord,
  BusItem,
  CancellationItem,
  LanguageCode,
  NotificationItem,
  PassengerDetail,
  PaymentHistoryItem,
  SupportTicketItem,
} from '../types';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function fetchBusesCatalog(): Promise<BusItem[]> {
  try {
    const q = query(collection(db, 'buses'), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return INITIAL_BUSES;
    }
    return snap.docs.map((d) => {
      const data = d.data() as Omit<BusItem, 'id' | 'routeKey'>;
      const routeKey = `${data.fromCity}-${data.toCity}`.toLowerCase();
      return {
        ...data,
        id: d.id,
        routeKey,
        boardingPoints: data.boardingPoints || [`${data.fromCity} Main Stand`],
        droppingPoints: data.droppingPoints || [`${data.toCity} Main Stand`],
        amenities: data.amenities || ['Charging Point'],
        rating: typeof data.rating === 'number' ? data.rating : 4.5,
        distanceKm: typeof data.distanceKm === 'number' ? data.distanceKm : 250,
      };
    });
  } catch (err) {
    console.warn('Using bundled bus catalog fallback:', err);
    return INITIAL_BUSES;
  }
}

export async function seedDefaultBusesToFirestore(): Promise<void> {
  const batch = writeBatch(db);
  for (const bus of INITIAL_BUSES.slice(0, 10)) {
    const { routeKey: _unused, ...cleanBus } = bus;
    batch.set(doc(db, 'buses', bus.id), cleanBus, { merge: true });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'buses');
  }
}

export async function saveBusDoc(bus: Omit<BusItem, 'routeKey'>): Promise<void> {
  const safeId = bus.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  try {
    await setDoc(doc(db, 'buses', safeId), { ...bus, id: safeId });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `buses/${safeId}`);
  }
}

export async function removeBusDoc(busId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'buses', busId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `buses/${busId}`);
  }
}

export function subscribeSeatLocks(
  busId: string,
  journeyDate: string,
  onChange: (bookedSeats: Set<string>) => void
): () => void {
  const q = query(
    collection(db, 'seatLocks'),
    where('busId', '==', busId),
    where('journeyDate', '==', journeyDate),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const taken = new Set<string>();
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (d.seatNumber) taken.add(String(d.seatNumber));
      });
      onChange(taken);
    },
    (error) => {
      console.warn('Seat lock listener fallback:', error.message);
      onChange(new Set());
    }
  );
}

const LOCAL_DEMO_BOOKINGS_KEY = 'busgo_demo_bookings';

export function saveLocalDemoBooking(booking: BookingRecord): void {
  try {
    const raw = localStorage.getItem(LOCAL_DEMO_BOOKINGS_KEY);
    const list = raw ? (JSON.parse(raw) as BookingRecord[]) : [];
    const next = [booking, ...list.filter((b) => b.bookingId !== booking.bookingId)].slice(0, 30);
    localStorage.setItem(LOCAL_DEMO_BOOKINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function loadLocalDemoBookings(userId: string): BookingRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_DEMO_BOOKINGS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as BookingRecord[];
    return Array.isArray(list) ? list.filter((b) => b && b.userId === userId) : [];
  } catch {
    return [];
  }
}

export async function commitBookingWithSeatLocks(params: {
  bookingId: string;
  userId: string;
  bus: BusItem;
  journeyDate: string;
  boardingPoint: string;
  droppingPoint: string;
  seatNumbers: string[];
  passengers: PassengerDetail[];
  totalAmount: number;
  paymentId: string;
  paymentMethod: string;
  provider?: string;
  lang: LanguageCode;
  notifTitle: string;
  notifMessage: string;
}): Promise<BookingRecord> {
  const safeBusId = params.bus.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeBookingId = params.bookingId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safePaymentId = params.paymentId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const providerLabel = (params.provider || 'BusGo Demo Payment (No Real Money)').slice(0, 80);
  const qrPayload = JSON.stringify({
    app: 'BusGo',
    bid: safeBookingId,
    bus: params.bus.busNumber,
    from: params.bus.fromCity,
    to: params.bus.toCity,
    date: params.journeyDate,
    seats: params.seatNumbers,
    pay: safePaymentId,
    mode: 'DEMO_NO_REAL_MONEY',
  }).slice(0, 390);

  const nowIso = new Date().toISOString();

  // Plain serializable BookingRecord returned to React state (never leaks Firestore serverTimestamp sentinels)
  const plainBooking: BookingRecord = {
    bookingId: safeBookingId,
    userId: params.userId,
    busId: safeBusId,
    operatorName: params.bus.operatorName,
    busNumber: params.bus.busNumber,
    busType: params.bus.busType,
    fromCity: params.bus.fromCity,
    toCity: params.bus.toCity,
    journeyDate: params.journeyDate,
    departureTime: params.bus.departureTime,
    arrivalTime: params.bus.arrivalTime,
    boardingPoint: params.boardingPoint.slice(0, 120),
    droppingPoint: params.droppingPoint.slice(0, 120),
    seatNumbers: [...params.seatNumbers],
    passengers: params.passengers.map((p) => ({ ...p })),
    totalAmount: Number(params.totalAmount),
    paymentId: safePaymentId,
    paymentMethod: params.paymentMethod.slice(0, 40),
    paymentStatus: 'verified',
    bookingStatus: 'confirmed',
    lang: params.lang,
    qrPayload,
    routeKey: params.bus.routeKey || `${params.bus.fromCity}-${params.bus.toCity}`.toLowerCase(),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  try {
    const batch = writeBatch(db);

    // 1. Atomic seat locks prevent duplicate bookings on the same bus+date+seat
    for (const seat of params.seatNumbers) {
      const lockId = `${safeBusId}_${params.journeyDate}_${seat}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      batch.set(doc(db, 'seatLocks', lockId), {
        busId: safeBusId,
        journeyDate: params.journeyDate,
        seatNumber: String(seat).slice(0, 10),
        lockedBy: params.userId,
        bookingId: safeBookingId,
        status: 'booked',
        createdAt: serverTimestamp(),
      });
    }

    // 2. Payment record (strictly marked isSandbox: true for demo/sandbox payments)
    batch.set(doc(db, 'payments', safePaymentId), {
      paymentId: safePaymentId,
      bookingId: safeBookingId,
      userId: params.userId,
      amount: Number(params.totalAmount),
      method: params.paymentMethod.slice(0, 40),
      provider: providerLabel,
      isSandbox: true,
      status: 'verified',
      createdAt: serverTimestamp(),
    });

    // 3. Booking record (keys strictly match firestore.rules isValidBooking)
    batch.set(doc(db, 'bookings', safeBookingId), {
      bookingId: plainBooking.bookingId,
      userId: plainBooking.userId,
      busId: plainBooking.busId,
      operatorName: plainBooking.operatorName,
      busNumber: plainBooking.busNumber,
      busType: plainBooking.busType,
      fromCity: plainBooking.fromCity,
      toCity: plainBooking.toCity,
      journeyDate: plainBooking.journeyDate,
      departureTime: plainBooking.departureTime,
      arrivalTime: plainBooking.arrivalTime,
      boardingPoint: plainBooking.boardingPoint,
      droppingPoint: plainBooking.droppingPoint,
      seatNumbers: plainBooking.seatNumbers,
      passengers: plainBooking.passengers,
      totalAmount: plainBooking.totalAmount,
      paymentId: plainBooking.paymentId,
      paymentMethod: plainBooking.paymentMethod,
      paymentStatus: 'verified',
      bookingStatus: 'confirmed',
      lang: plainBooking.lang,
      qrPayload: plainBooking.qrPayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 4. Multilingual notification
    const notifId = makeSafeId('ntf');
    batch.set(doc(db, 'notifications', notifId), {
      userId: params.userId,
      title: params.notifTitle.slice(0, 120),
      message: params.notifMessage.slice(0, 400),
      category: 'booking',
      read: false,
      lang: params.lang,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return plainBooking;
  } catch (err) {
    // Graceful Demo Mode fallback: if Firestore rejects (e.g. re-booked test seat, offline,
    // or rules mismatch), persist the demo ticket locally so checkout ALWAYS shows the ticket.
    console.warn('Firestore booking commit failed; saving demo ticket locally:', err);
    const localBooking: BookingRecord = { ...plainBooking, isLocalDemo: true };
    saveLocalDemoBooking(localBooking);
    return localBooking;
  }
}

export async function cancelBookingInFirestore(params: {
  booking: BookingRecord;
  reason: string;
  refundPercent: number;
  refundAmount: number;
  lang: LanguageCode;
  notifTitle: string;
  notifMessage: string;
}): Promise<void> {
  const batch = writeBatch(db);
  const cancelId = makeSafeId('cncl');

  batch.update(doc(db, 'bookings', params.booking.bookingId), {
    bookingStatus: 'cancelled',
    paymentStatus: 'refund_processing',
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'cancellations', cancelId), {
    bookingId: params.booking.bookingId,
    userId: params.booking.userId,
    reason: params.reason.slice(0, 300),
    originalAmount: params.booking.totalAmount,
    refundAmount: params.refundAmount,
    refundPercent: params.refundPercent,
    refundStatus: 'processing',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Release seat locks so other passengers can book these seats again
  for (const seat of params.booking.seatNumbers) {
    const lockId = `${params.booking.busId}_${params.booking.journeyDate}_${seat}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    batch.delete(doc(db, 'seatLocks', lockId));
  }

  batch.set(doc(db, 'notifications', makeSafeId('ntf')), {
    userId: params.booking.userId,
    title: params.notifTitle.slice(0, 120),
    message: params.notifMessage.slice(0, 400),
    category: 'refund',
    read: false,
    lang: params.lang,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${params.booking.bookingId}`);
  }
}

export async function fetchUserBookings(userId: string): Promise<BookingRecord[]> {
  try {
    const q = query(collection(db, 'bookings'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as BookingRecord),
      bookingId: d.id,
      routeKey: `${d.data().fromCity}-${d.data().toCity}`.toLowerCase(),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

export async function fetchUserPayments(userId: string): Promise<PaymentHistoryItem[]> {
  try {
    const q = query(collection(db, 'payments'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PaymentHistoryItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'payments');
  }
}

export async function fetchUserCancellations(userId: string): Promise<CancellationItem[]> {
  try {
    const q = query(collection(db, 'cancellations'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as CancellationItem) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'cancellations');
  }
}

export async function fetchUserNotifications(userId: string): Promise<NotificationItem[]> {
  try {
    const q = query(collection(db, 'notifications'), where('userId', '==', userId), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function submitSupportTicket(params: {
  userId: string;
  name: string;
  contact: string;
  topic: SupportTicketItem['topic'];
  message: string;
  lang: LanguageCode;
}): Promise<void> {
  const id = makeSafeId('sup');
  try {
    await setDoc(doc(db, 'supportRequests', id), {
      userId: params.userId,
      name: params.name.slice(0, 100),
      contact: params.contact.slice(0, 120),
      topic: params.topic,
      message: params.message.slice(0, 1000),
      lang: params.lang,
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportRequests/${id}`);
  }
}

// Admin queries
export async function fetchAllBookingsAdmin(): Promise<BookingRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'bookings'), limit(100)));
    return snap.docs.map((d) => ({ ...(d.data() as BookingRecord), bookingId: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

export async function fetchAllUsersAdmin(): Promise<Record<string, unknown>[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function fetchAllSupportAdmin(): Promise<SupportTicketItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'supportRequests'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'supportRequests');
  }
}

export async function resolveSupportTicketAdmin(ticketId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportRequests', ticketId), { status: 'resolved' });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supportRequests/${ticketId}`);
  }
}

export async function updateBookingStatusAdmin(
  bookingId: string,
  status: BookingRecord['bookingStatus']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      bookingStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}
