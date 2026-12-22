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
  lang: LanguageCode;
  notifTitle: string;
  notifMessage: string;
}): Promise<BookingRecord> {
  const batch = writeBatch(db);
  const qrPayload = JSON.stringify({
    app: 'BusGo',
    bid: params.bookingId,
    bus: params.bus.busNumber,
    from: params.bus.fromCity,
    to: params.bus.toCity,
    date: params.journeyDate,
    seats: params.seatNumbers,
    pay: params.paymentId,
    mode: 'SANDBOX',
  });

  // 1. Atomic seat locks prevent duplicate bookings on the same bus+date+seat
  for (const seat of params.seatNumbers) {
    const lockId = `${params.bus.id}_${params.journeyDate}_${seat}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    batch.set(doc(db, 'seatLocks', lockId), {
      busId: params.bus.id,
      journeyDate: params.journeyDate,
      seatNumber: seat,
      lockedBy: params.userId,
      bookingId: params.bookingId,
      status: 'booked',
      createdAt: serverTimestamp(),
    });
  }

  // 2. Payment record
  batch.set(doc(db, 'payments', params.paymentId), {
    paymentId: params.paymentId,
    bookingId: params.bookingId,
    userId: params.userId,
    amount: params.totalAmount,
    method: params.paymentMethod,
    provider: 'BusGo Sandbox Gateway',
    isSandbox: true,
    status: 'verified',
    createdAt: serverTimestamp(),
  });

  // 3. Booking record
  const bookingPayload = {
    bookingId: params.bookingId,
    userId: params.userId,
    busId: params.bus.id,
    operatorName: params.bus.operatorName,
    busNumber: params.bus.busNumber,
    busType: params.bus.busType,
    fromCity: params.bus.fromCity,
    toCity: params.bus.toCity,
    journeyDate: params.journeyDate,
    departureTime: params.bus.departureTime,
    arrivalTime: params.bus.arrivalTime,
    boardingPoint: params.boardingPoint,
    droppingPoint: params.droppingPoint,
    seatNumbers: params.seatNumbers,
    passengers: params.passengers,
    totalAmount: params.totalAmount,
    paymentId: params.paymentId,
    paymentMethod: params.paymentMethod,
    paymentStatus: 'verified' as const,
    bookingStatus: 'confirmed' as const,
    lang: params.lang,
    qrPayload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  batch.set(doc(db, 'bookings', params.bookingId), bookingPayload);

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

  try {
    await batch.commit();
    return { ...bookingPayload, routeKey: params.bus.routeKey };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${params.bookingId}`);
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
