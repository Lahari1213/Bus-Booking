import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { CITY_COORDS } from '../data/catalog';

interface BoardingMapProps {
  fromCity: string;
  toCity: string;
  boardingPoints: string[];
  droppingPoints: string[];
  selectedBoarding: string;
  selectedDropping: string;
}

/**
 * Interactive Leaflet corridor preview showing approximate schematic stop locations
 * for selected boarding and dropping points (never presented as verified street GPS).
 */
export function BoardingMap({
  fromCity,
  toCity,
  boardingPoints,
  droppingPoints,
  selectedBoarding,
  selectedDropping,
}: BoardingMapProps) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const start = CITY_COORDS[fromCity] || [13.6288, 79.4192];
    const map = L.map(elRef.current, { zoomControl: true }).setView(start, 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 17,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // Init once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const start = CITY_COORDS[fromCity] || [13.6288, 79.4192];
    const end = CITY_COORDS[toCity] || [12.9767, 77.5713];

    L.polyline([start, end], {
      color: '#1b5ff5',
      weight: 3,
      dashArray: '6, 8',
      opacity: 0.75,
    }).addTo(layer);

    const bounds: [number, number][] = [];

    boardingPoints.forEach((pt, idx) => {
      const coord: [number, number] = [start[0] + idx * 0.015, start[1] + idx * 0.018];
      const isSelected = pt === selectedBoarding;
      L.circleMarker(coord, {
        radius: isSelected ? 9 : 6,
        color: '#0e1c36',
        weight: 2,
        fillColor: isSelected ? '#16a34a' : '#86efac',
        fillOpacity: 1,
      })
        .bindTooltip(`Pickup: ${pt}`, { direction: 'top' })
        .addTo(layer);
      bounds.push(coord);
    });

    droppingPoints.forEach((pt, idx) => {
      const coord: [number, number] = [end[0] - idx * 0.015, end[1] - idx * 0.018];
      const isSelected = pt === selectedDropping;
      L.circleMarker(coord, {
        radius: isSelected ? 9 : 6,
        color: '#0e1c36',
        weight: 2,
        fillColor: isSelected ? '#dc2626' : '#fca5a5',
        fillOpacity: 1,
      })
        .bindTooltip(`Drop: ${pt}`, { direction: 'top' })
        .addTo(layer);
      bounds.push(coord);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [28, 28] });
    }
  }, [fromCity, toCity, boardingPoints, droppingPoints, selectedBoarding, selectedDropping]);

  return (
    <div className="rounded-2xl overflow-hidden border border-[#dcd2bf] dark:border-[#223252] bg-[#fbf7ef] dark:bg-[#0f1a30]">
      <div className="px-4 py-2.5 border-b border-[#dcd2bf] dark:border-[#223252] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#0e1c36] dark:text-white">
          Pickup & Drop Corridor Map
        </span>
        <span className="text-[11px] text-[#5b687f] dark:text-slate-400">
          Green = Boarding · Red = Dropping (schematic preview)
        </span>
      </div>
      <div ref={elRef} className="w-full h-56 sm:h-64" />
    </div>
  );
}
