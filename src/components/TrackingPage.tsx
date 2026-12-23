import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Volume2, AlertCircle, Navigation, Clock, Gauge, Share2, Check } from 'lucide-react';
import { getDict } from '../i18n';
import type { LanguageCode, TrackingTelemetry } from '../types';
import { speakText } from '../utils/voice';
import { safeFetchJson } from '../utils/api';
import { buildLocalTrackingTelemetry } from '../utils/demoMode';

const TRACKABLE_ROUTES = [
  { key: 'tirupati-bengaluru', label: 'Tirupati → Bengaluru' },
  { key: 'bengaluru-tirupati', label: 'Bengaluru → Tirupati' },
  { key: 'hyderabad-bengaluru', label: 'Hyderabad → Bengaluru' },
  { key: 'chennai-bengaluru', label: 'Chennai → Bengaluru' },
  { key: 'hyderabad-vijayawada', label: 'Hyderabad → Vijayawada' },
  { key: 'tirupati-chennai', label: 'Tirupati → Chennai' },
  { key: 'chennai-madurai', label: 'Chennai → Madurai' },
  { key: 'bengaluru-kochi', label: 'Bengaluru → Kochi' },
  { key: 'bengaluru-mysuru', label: 'Bengaluru → Mysuru' },
  { key: 'hyderabad-visakhapatnam', label: 'Hyderabad → Visakhapatnam' },
  { key: 'mumbai-pune', label: 'Mumbai → Pune' },
  { key: 'kadapa-chennai', label: 'Kadapa → Chennai' },
  { key: 'tirupati-kadapa', label: 'Tirupati → Kadapa' },
  { key: 'tirupati-hyderabad', label: 'Tirupati → Hyderabad' },
];

interface TrackingPageProps {
  lang: LanguageCode;
  initialRouteKey: string;
}

export function TrackingPage({ lang, initialRouteKey }: TrackingPageProps) {
  const t = getDict(lang);
  const [routeKey, setRouteKey] = useState(
    TRACKABLE_ROUTES.some((r) => r.key === initialRouteKey) ? initialRouteKey : 'tirupati-bengaluru'
  );
  const [telemetry, setTelemetry] = useState<TrackingTelemetry | null>(null);
  const [shared, setShared] = useState(false);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const busMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const stopMarkersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    let active = true;
    const fetchPos = async () => {
      const result = await safeFetchJson<TrackingTelemetry>(`/api/tracking/${encodeURIComponent(routeKey)}`);
      if (!active) return;
      if (result.ok && result.data) {
        setTelemetry(result.data);
      } else {
        setTelemetry(buildLocalTrackingTelemetry(routeKey));
      }
    };
    fetchPos();
    const timer = window.setInterval(fetchPos, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [routeKey]);

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;
    const map = L.map(mapElRef.current, { zoomControl: true }).setView([13.2, 78.6], 8);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    stopMarkersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      busMarkerRef.current = null;
      routeLineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !telemetry) return;

    // Draw route polyline
    if (routeLineRef.current) {
      routeLineRef.current.setLatLngs(telemetry.waypoints);
    } else {
      routeLineRef.current = L.polyline(telemetry.waypoints, {
        color: '#1d4ed8',
        weight: 4,
        opacity: 0.85,
      }).addTo(map);
      map.fitBounds(routeLineRef.current.getBounds(), { padding: [32, 32] });
    }

    // Stop markers
    if (stopMarkersRef.current) {
      stopMarkersRef.current.clearLayers();
      telemetry.waypoints.forEach((pt, idx) => {
        L.circleMarker(pt, {
          radius: idx === 0 || idx === telemetry.waypoints.length - 1 ? 7 : 4.5,
          color: '#0f172a',
          weight: 2,
          fillColor: idx === 0 ? '#16a34a' : idx === telemetry.waypoints.length - 1 ? '#dc2626' : '#ffffff',
          fillOpacity: 1,
        })
          .bindTooltip(telemetry.stops[idx] || '', { direction: 'top' })
          .addTo(stopMarkersRef.current!);
      });
    }

    // Bus marker
    const busIcon = L.divIcon({
      className: 'busgo-sim-marker',
      html: `<div style="width:28px;height:28px;border-radius:9999px;background:#1d4ed8;color:#fff;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 4px 12px rgba(15,23,42,.35);">B</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    if (busMarkerRef.current) {
      busMarkerRef.current.setLatLng([telemetry.lat, telemetry.lng]);
    } else {
      busMarkerRef.current = L.marker([telemetry.lat, telemetry.lng], { icon: busIcon }).addTo(map);
    }
  }, [telemetry]);

  useEffect(() => {
    if (mapRef.current && routeLineRef.current && telemetry) {
      mapRef.current.fitBounds(routeLineRef.current.getBounds(), { padding: [32, 32] });
    }
    // Fit once on route switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  const handleSpeakStatus = () => {
    if (!telemetry) return;
    speakText(
      `${t.track.simBadge}. ${telemetry.fromCity} to ${telemetry.toCity}. ${t.track.nextStop} ${telemetry.nextStop}. ${t.track.eta} ${telemetry.etaMinutes} ${t.track.minutes}. ${t.track.distanceLeft} ${telemetry.distanceRemainingKm} ${t.track.km}.`,
      lang
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            {t.track.title}
          </h1>
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mt-1">
            {t.track.simBadge}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={routeKey}
            onChange={(e) => setRouteKey(e.target.value)}
            aria-label={t.track.selectRoute}
            className="h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
          >
            {TRACKABLE_ROUTES.map((r) => (
              <option key={r.key} value={r.key}>{r.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSpeakStatus}
            className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Volume2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>{t.track.listenStatus}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!telemetry) return;
              const text = `BusGo DEMO TRACKING: ${telemetry.fromCity} → ${telemetry.toCity} · Next stop: ${telemetry.nextStop} · ETA: ${telemetry.etaMinutes} min · ${telemetry.distanceRemainingKm} km left (Simulated GPS Demo)`;
              try {
                if (navigator.share) {
                  await navigator.share({ title: 'BusGo Journey Status (Demo)', text });
                } else {
                  await navigator.clipboard.writeText(text);
                  setShared(true);
                  setTimeout(() => setShared(false), 2000);
                }
              } catch {
                // Cancelled share
              }
            }}
            className="h-10 px-4 rounded-xl bg-[#1b5ff5] hover:bg-[#144ad0] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            {shared ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{shared ? 'Copied!' : 'Share Status'}</span>
          </button>
        </div>
      </div>

      {/* Explicit Simulated GPS Notice */}
      <div className="mb-6 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-sm text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
        <span>{t.track.simDisclaimer}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div ref={mapElRef} className="w-full h-[460px]" />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          {telemetry && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {t.track.eta}
                  </div>
                  <div className="font-mono font-bold text-xl text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {telemetry.etaMinutes} {t.track.minutes}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5" /> {t.track.distanceLeft}
                  </div>
                  <div className="font-mono font-bold text-xl text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {telemetry.distanceRemainingKm} {t.track.km}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5" /> {t.track.speed}
                  </div>
                  <div className="font-mono font-bold text-lg text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {telemetry.speedKmh} {t.track.kmh}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{t.track.nextStop}</div>
                  <div className="font-semibold text-sm text-blue-700 dark:text-blue-400 mt-1">
                    {telemetry.nextStop}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums space-y-1">
                <div>{t.track.currentLocation}: {telemetry.lat}, {telemetry.lng}</div>
                <div>{t.track.lastUpdated}: {new Date(telemetry.lastUpdated).toLocaleTimeString()}</div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  {t.track.routeStops}
                </div>
                <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {telemetry.stops.map((stop, idx) => (
                    <li key={stop} className="flex items-center gap-2">
                      <span className="font-mono text-slate-400 w-4">{idx + 1}.</span>
                      <span className={stop === telemetry.nextStop ? 'font-semibold text-blue-700 dark:text-blue-400' : ''}>
                        {stop}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
