import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Lock, Plus, Trash2, RefreshCw, CheckCircle2, Tag } from 'lucide-react';
import { CITIES } from '../data/catalog';
import { DEFAULT_OFFERS, INDIAN_FESTIVALS, type BusOffer, type OfferScope } from '../data/offers';
import { getDict } from '../i18n';
import { db } from '../lib/firebase';
import { collection, deleteDoc, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import {
  fetchAllBookingsAdmin,
  fetchAllSupportAdmin,
  fetchAllUsersAdmin,
  makeSafeId,
  removeBusDoc,
  resolveSupportTicketAdmin,
  saveBusDoc,
  seedDefaultBusesToFirestore,
  updateBookingStatusAdmin,
} from '../lib/store';
import type {
  BookingRecord,
  BusItem,
  LanguageCode,
  SupportTicketItem,
  UserProfile,
} from '../types';

interface AdminDashboardProps {
  lang: LanguageCode;
  user: UserProfile | null;
  buses: BusItem[];
  onRefreshBuses: () => void;
  onSignIn: () => void;
}

export function AdminDashboard({
  lang,
  user,
  buses,
  onRefreshBuses,
  onSignIn,
}: AdminDashboardProps) {
  const t = getDict(lang);
  const [tab, setTab] = useState<'overview' | 'buses' | 'offers' | 'bookings' | 'users' | 'support'>('overview');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [users, setUsers] = useState<Record<string, unknown>[]>([]);
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [offers, setOffers] = useState<BusOffer[]>(DEFAULT_OFFERS);
  const [offerForm, setOfferForm] = useState({
    code: '',
    title: '',
    scope: 'festival' as OfferScope,
    festivalName: INDIAN_FESTIVALS[0] as string,
    discountValue: 10,
    maxDiscount: 200,
    minAmount: 400,
    startDate: new Date().toISOString().split('T')[0],
    endDate: '2027-01-31',
    route: 'tirupati-bengaluru',
    operator: 'Royal Express',
  });
  const [busy, setBusy] = useState(false);

  // Add bus form
  const [showAdd, setShowAdd] = useState(false);
  const [newBus, setNewBus] = useState({
    operatorName: '',
    busNumber: '',
    busType: 'AC Sleeper (2+1)',
    isAC: true,
    layoutType: 'sleeper' as BusItem['layoutType'],
    fromCity: 'Tirupati',
    toCity: 'Bengaluru',
    departureTime: '21:30',
    arrivalTime: '03:30',
    duration: '6h 00m',
    price: 750,
    totalSeats: 30,
  });

  const loadAdminData = async () => {
    if (!user || user.role !== 'admin') return;
    setBusy(true);
    try {
      const [bk, us, tk] = await Promise.all([
        fetchAllBookingsAdmin(),
        fetchAllUsersAdmin(),
        fetchAllSupportAdmin(),
      ]);
      setBookings(bk);
      setUsers(us);
      setTickets(tk);
      try {
        const snap = await getDocs(collection(db, 'offers'));
        if (!snap.empty) {
          setOffers(snap.docs.map((d) => ({ ...(d.data() as BusOffer), id: d.id })));
        }
      } catch {
        // Keep bundled sample offers visible
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, user?.role]);

  const verifiedRevenue = useMemo(
    () =>
      bookings
        .filter((b) => b.paymentStatus === 'verified' && b.bookingStatus !== 'cancelled')
        .reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0),
    [bookings]
  );

  const routeChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    bookings.forEach((b) => {
      const key = `${b.fromCity} → ${b.toCity}`;
      counts[key] = (counts[key] || 0) + 1;
    });
    const entries = Object.entries(counts).map(([route, count]) => ({ route, count }));
    if (entries.length === 0) {
      return buses.slice(0, 5).map((b) => ({
        route: `${b.fromCity.slice(0, 3)}–${b.toCity.slice(0, 3)}`,
        count: 0,
      }));
    }
    return entries.slice(0, 6);
  }, [bookings, buses]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <Lock className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white mb-2">
          {t.admin.accessDenied}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">{t.admin.accessDeniedDesc}</p>
        {!user && (
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            {t.nav.signIn}
          </button>
        )}
      </div>
    );
  }

  const handleSeed = async () => {
    setBusy(true);
    try {
      await seedDefaultBusesToFirestore();
      onRefreshBuses();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBus.operatorName.trim() || !newBus.busNumber.trim()) return;
    setBusy(true);
    try {
      await saveBusDoc({
        id: makeSafeId('bus'),
        operatorName: newBus.operatorName.trim(),
        busNumber: newBus.busNumber.trim(),
        busType: newBus.busType.trim(),
        isAC: newBus.isAC,
        layoutType: newBus.layoutType,
        fromCity: newBus.fromCity,
        toCity: newBus.toCity,
        departureTime: newBus.departureTime,
        arrivalTime: newBus.arrivalTime,
        duration: newBus.duration,
        distanceKm: 250,
        price: Number(newBus.price),
        totalSeats: Number(newBus.totalSeats),
        rating: 4.5,
        boardingPoints: [`${newBus.fromCity} Main Bus Stand`],
        droppingPoints: [`${newBus.toCity} Main Bus Stand`],
        amenities: newBus.isAC ? ['AC', 'Charging Point'] : ['Luggage Space'],
        active: true,
      });
      setShowAdd(false);
      setNewBus((prev) => ({ ...prev, operatorName: '', busNumber: '' }));
      onRefreshBuses();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
          {t.admin.title}
        </h1>
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
          {([
            ['overview', t.admin.overview],
            ['buses', t.admin.buses],
            ['offers', 'Offers'],
            ['bookings', t.admin.bookings],
            ['users', t.admin.users],
            ['support', t.admin.support],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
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

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.admin.totalBookings}</div>
              <div className="font-mono font-bold text-3xl text-slate-900 dark:text-white tabular-nums mt-1">
                {bookings.length}
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.admin.totalUsers}</div>
              <div className="font-mono font-bold text-3xl text-slate-900 dark:text-white tabular-nums mt-1">
                {users.length}
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.admin.activeBuses}</div>
              <div className="font-mono font-bold text-3xl text-slate-900 dark:text-white tabular-nums mt-1">
                {buses.filter((b) => b.active).length}
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.admin.verifiedRevenue}</div>
              <div className="font-mono font-bold text-3xl text-blue-700 dark:text-blue-400 tabular-nums mt-1">
                ₹{verifiedRevenue}
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-4">
              {t.admin.popularRoutes}
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={routeChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis dataKey="route" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'buses' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="h-10 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{t.admin.addBus}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{t.admin.seedCatalog}</span>
            </button>
          </div>

          {showAdd && (
            <form
              onSubmit={handleCreateBus}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <input
                type="text"
                placeholder="Operator name"
                value={newBus.operatorName}
                onChange={(e) => setNewBus({ ...newBus, operatorName: e.target.value })}
                required
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
              <input
                type="text"
                placeholder="Bus number (AP-03-...)"
                value={newBus.busNumber}
                onChange={(e) => setNewBus({ ...newBus, busNumber: e.target.value })}
                required
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
              <select
                value={newBus.fromCity}
                onChange={(e) => setNewBus({ ...newBus, fromCity: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={newBus.toCity}
                onChange={(e) => setNewBus({ ...newBus, toCity: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                type="text"
                placeholder="Departure (21:30)"
                value={newBus.departureTime}
                onChange={(e) => setNewBus({ ...newBus, departureTime: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
              />
              <input
                type="text"
                placeholder="Arrival (03:30)"
                value={newBus.arrivalTime}
                onChange={(e) => setNewBus({ ...newBus, arrivalTime: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
              />
              <input
                type="number"
                min={100}
                placeholder="Fare (INR)"
                value={newBus.price}
                onChange={(e) => setNewBus({ ...newBus, price: Number(e.target.value) })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
              />
              <select
                value={newBus.layoutType}
                onChange={(e) => setNewBus({ ...newBus, layoutType: e.target.value as BusItem['layoutType'] })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                <option value="sleeper">Sleeper</option>
                <option value="seater">Seater</option>
                <option value="semi-sleeper">Semi-Sleeper</option>
              </select>
              <button
                type="submit"
                disabled={busy}
                className="sm:col-span-2 lg:col-span-4 h-10 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
              >
                {t.admin.saveBus}
              </button>
            </form>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4">Operator</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4 text-right">Fare</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {buses.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                      {b.operatorName} <span className="text-xs text-slate-400 font-mono">{b.busNumber}</span>
                    </td>
                    <td className="py-3 px-4">{b.fromCity} → {b.toCity}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs">{b.departureTime} – {b.arrivalTime}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">₹{b.price}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await removeBusDoc(b.id);
                          onRefreshBuses();
                        }}
                        className="text-red-600 hover:underline text-xs inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.admin.deleteBus}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'offers' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!offerForm.code.trim() || !offerForm.title.trim()) return;
              const id = makeSafeId('off');
              const newOffer: BusOffer = {
                id,
                code: offerForm.code.trim().toUpperCase(),
                title: offerForm.title.trim(),
                subtitle: `Admin configured ${offerForm.scope} offer`,
                festivalName: offerForm.scope === 'festival' ? offerForm.festivalName : undefined,
                scope: offerForm.scope,
                discountType: 'percent',
                discountValue: Number(offerForm.discountValue),
                maxDiscount: Number(offerForm.maxDiscount),
                minAmount: Number(offerForm.minAmount),
                startDate: offerForm.startDate,
                endDate: offerForm.endDate,
                routes: offerForm.scope === 'route' ? [offerForm.route] : undefined,
                operators: offerForm.scope === 'operator' ? [offerForm.operator] : undefined,
                active: true,
                isDemoOffer: true,
                accentFrom: '#1e3a8a',
                accentTo: '#0f172a',
              };
              setOffers((prev) => [newOffer, ...prev]);
              try {
                await setDoc(doc(db, 'offers', id), {
                  code: newOffer.code,
                  title: newOffer.title,
                  scope: newOffer.scope,
                  discountType: newOffer.discountType,
                  discountValue: newOffer.discountValue,
                  maxDiscount: newOffer.maxDiscount,
                  minAmount: newOffer.minAmount,
                  startDate: newOffer.startDate,
                  endDate: newOffer.endDate,
                  active: newOffer.active,
                });
              } catch {
                // Local state retained for immediate inspection
              }
              setOfferForm((p) => ({ ...p, code: '', title: '' }));
            }}
            className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-2 font-display font-bold text-base text-slate-900 dark:text-white">
              <Tag className="w-4 h-4 text-[#1b5ff5]" />
              <span>Create Festival / Route / Operator Offer</span>
            </div>
            <input
              type="text"
              placeholder="Coupon code (e.g. DIWALI20)"
              value={offerForm.code}
              onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value.toUpperCase() })}
              required
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono uppercase"
            />
            <input
              type="text"
              placeholder="Offer title"
              value={offerForm.title}
              onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
              required
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <select
              value={offerForm.scope}
              onChange={(e) => setOfferForm({ ...offerForm, scope: e.target.value as OfferScope })}
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            >
              <option value="festival">Festival</option>
              <option value="route">Route</option>
              <option value="operator">Operator</option>
            </select>
            {offerForm.scope === 'festival' && (
              <select
                value={offerForm.festivalName}
                onChange={(e) => setOfferForm({ ...offerForm, festivalName: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                {INDIAN_FESTIVALS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            )}
            {offerForm.scope === 'route' && (
              <input
                type="text"
                placeholder="route-key (tirupati-bengaluru)"
                value={offerForm.route}
                onChange={(e) => setOfferForm({ ...offerForm, route: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
              />
            )}
            {offerForm.scope === 'operator' && (
              <input
                type="text"
                placeholder="Operator name"
                value={offerForm.operator}
                onChange={(e) => setOfferForm({ ...offerForm, operator: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            )}
            <input
              type="number"
              min={1}
              max={80}
              value={offerForm.discountValue}
              onChange={(e) => setOfferForm({ ...offerForm, discountValue: Number(e.target.value) })}
              placeholder="% off"
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
            />
            <input
              type="number"
              min={50}
              value={offerForm.maxDiscount}
              onChange={(e) => setOfferForm({ ...offerForm, maxDiscount: Number(e.target.value) })}
              placeholder="Max discount ₹"
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
            />
            <input
              type="date"
              value={offerForm.startDate}
              onChange={(e) => setOfferForm({ ...offerForm, startDate: e.target.value })}
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <input
              type="date"
              value={offerForm.endDate}
              onChange={(e) => setOfferForm({ ...offerForm, endDate: e.target.value })}
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              className="sm:col-span-2 lg:col-span-4 h-10 rounded-lg bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold"
            >
              Save Promotional Offer
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Active</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {offers.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 px-4 font-mono font-bold text-xs">{o.code}</td>
                    <td className="py-3 px-4">{o.title}</td>
                    <td className="py-3 px-4 text-xs capitalize">{o.scope}</td>
                    <td className="py-3 px-4 font-mono text-xs">{o.startDate} → {o.endDate}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={async () => {
                          const next = !o.active;
                          setOffers((prev) => prev.map((x) => (x.id === o.id ? { ...x, active: next } : x)));
                          try {
                            await updateDoc(doc(db, 'offers', o.id), { active: next });
                          } catch {
                            // Ignore if bundled sample offer
                          }
                        }}
                        className={`text-xs font-semibold ${o.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}`}
                      >
                        {o.active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          setOffers((prev) => prev.filter((x) => x.id !== o.id));
                          try {
                            await deleteDoc(doc(db, 'offers', o.id));
                          } catch {
                            // Ignore if bundled sample offer
                          }
                        }}
                        className="text-red-600 hover:underline text-xs inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Route</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Seats</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bookings.map((b) => (
                <tr key={b.bookingId}>
                  <td className="py-3 px-4 font-mono text-xs">{b.bookingId}</td>
                  <td className="py-3 px-4">{b.fromCity} → {b.toCity}</td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums">{b.journeyDate}</td>
                  <td className="py-3 px-4 font-mono text-xs">{b.seatNumbers.join(', ')}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">₹{b.totalAmount}</td>
                  <td className="py-3 px-4">
                    <select
                      value={b.bookingStatus}
                      onChange={async (e) => {
                        await updateBookingStatusAdmin(b.bookingId, e.target.value as BookingRecord['bookingStatus']);
                        loadAdminData();
                      }}
                      className="text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="confirmed">confirmed</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Language</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">UID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={String(u.id)}>
                  <td className="py-3 px-4 font-medium">{String(u.displayName || '')}</td>
                  <td className="py-3 px-4 text-xs uppercase">{String(u.preferredLang || 'en')}</td>
                  <td className="py-3 px-4 text-xs">{String(u.role || 'passenger')}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500">{String(u.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'support' && (
        <div className="space-y-3">
          {tickets.map((tk) => (
            <div
              key={tk.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">
                  {tk.name} · {tk.topic} · {tk.status}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{tk.contact}</div>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{tk.message}</p>
              </div>
              {tk.status === 'open' && (
                <button
                  type="button"
                  onClick={async () => {
                    await resolveSupportTicketAdmin(tk.id);
                    loadAdminData();
                  }}
                  className="h-9 px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 w-fit shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t.admin.markResolved}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
