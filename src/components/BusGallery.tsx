import { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
  Wifi,
  Zap,
  Lamp,
  Snowflake,
  Droplets,
  Tv,
  BedDouble,
} from 'lucide-react';
import type { BusItem } from '../types';
import type { OperatorBrand } from '../data/branding';
import { BUSGO_IMAGES } from '../data/images';
import { BusLiveryView } from './BusBrandVisual';

export interface GallerySlide {
  id: string;
  label: string;
  caption: string;
  kind: 'photo' | 'livery' | 'amenities';
  src?: string;
  angle?: 'side' | 'front' | 'rear';
}

export function buildBusGallerySlides(bus: BusItem, brand: OperatorBrand): GallerySlide[] {
  const slides: GallerySlide[] = [];
  if (brand.exteriorPhoto) {
    slides.push({
      id: 'ext-photo',
      label: 'Exterior',
      caption: `${brand.name} · ${brand.colorSchemeLabel} · Illustrative demo photograph`,
      kind: 'photo',
      src: brand.exteriorPhoto,
    });
  }
  slides.push({
    id: 'livery-side',
    label: 'Side View',
    caption: `${brand.name} · Side livery & branding · ${bus.busNumber}`,
    kind: 'livery',
    angle: 'side',
  });
  slides.push({
    id: 'livery-front',
    label: 'Front View',
    caption: `${brand.name} · Front branding & route header`,
    kind: 'livery',
    angle: 'front',
  });
  slides.push({
    id: 'livery-rear',
    label: 'Rear View',
    caption: `${brand.name} · Rear exterior & registration plate`,
    kind: 'livery',
    angle: 'rear',
  });
  slides.push({
    id: 'interior',
    label: bus.layoutType === 'sleeper' ? 'Sleeper Berths' : 'Cabin Interior',
    caption: `${brand.name} · ${bus.layoutType === 'sleeper' ? 'AC sleeper berth interior' : '2+2 reclining seating cabin'} · Illustrative demo photo`,
    kind: 'photo',
    src: bus.layoutType === 'sleeper' ? BUSGO_IMAGES.interiorSleeper : BUSGO_IMAGES.interiorSeater,
  });
  slides.push({
    id: 'amenities',
    label: 'Amenities',
    caption: `${brand.name} · Onboard demonstration amenities`,
    kind: 'amenities',
  });
  return slides;
}

function AmenityIcon({ label }: { label: string }) {
  const key = label.toLowerCase();
  if (key.includes('ac') || key.includes('air')) return <Snowflake className="w-5 h-5" />;
  if (key.includes('charg') || key.includes('usb')) return <Zap className="w-5 h-5" />;
  if (key.includes('light')) return <Lamp className="w-5 h-5" />;
  if (key.includes('blanket') || key.includes('pillow') || key.includes('berth')) return <BedDouble className="w-5 h-5" />;
  if (key.includes('water')) return <Droplets className="w-5 h-5" />;
  if (key.includes('wi-fi') || key.includes('wifi')) return <Wifi className="w-5 h-5" />;
  return <Tv className="w-5 h-5" />;
}

export function BusGallery({
  bus,
  brand,
  compact = false,
}: {
  bus: BusItem;
  brand: OperatorBrand;
  compact?: boolean;
}) {
  const slides = buildBusGallerySlides(bus, brand);
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const goPrev = () => {
    setZoom(1);
    setIndex((i) => (i - 1 + slides.length) % slides.length);
  };
  const goNext = () => {
    setZoom(1);
    setIndex((i) => (i + 1) % slides.length);
  };

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreen(false);
        setZoom(1);
      } else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullscreen, slides.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (delta > 45) goPrev();
    else if (delta < -45) goNext();
    touchStartX.current = null;
  };

  const renderSlide = (slide: GallerySlide, inLightbox = false) => {
    if (slide.kind === 'livery' && slide.angle) {
      return <BusLiveryView bus={bus} brand={brand} angle={slide.angle} />;
    }
    if (slide.kind === 'amenities') {
      return (
        <div
          className="w-full h-full flex flex-col justify-center p-6 sm:p-8"
          style={{
            background: `linear-gradient(135deg, ${brand.primaryColor} 0%, #0f172a 100%)`,
          }}
        >
          <div className="text-xs font-semibold tracking-wider text-white/70 mb-1">
            {brand.name} · Demo Amenities
          </div>
          <div className="font-display font-bold text-lg sm:text-xl text-white mb-5">
            Onboard Comfort Features
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {bus.amenities.map((am) => (
              <div
                key={am}
                className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 text-white text-xs sm:text-sm font-medium"
              >
                <AmenityIcon label={am} />
                <span>{am}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (slide.src && !broken[slide.id]) {
      return (
        <div className="w-full h-full bg-slate-900 flex items-center justify-center overflow-hidden">
          <img
            src={slide.src}
            alt={slide.caption}
            referrerPolicy="no-referrer"
            onError={() => setBroken((prev) => ({ ...prev, [slide.id]: true }))}
            style={{
              transform: inLightbox ? `scale(${zoom})` : 'scale(1)',
              transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="w-full h-full object-cover select-none"
          />
          {/* Subtle matching operator identity strip in bottom-left of illustrative photos */}
          <div
            className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wide shadow-sm"
            style={{
              backgroundColor: brand.primaryColor,
              color: brand.textOnPrimary,
            }}
          >
            {brand.name}
          </div>
        </div>
      );
    }
    return <BusLiveryView bus={bus} brand={brand} angle="side" />;
  };

  const active = slides[index];

  return (
    <div className="space-y-3">
      {/* Main Carousel Stage */}
      <div
        className={`relative w-full ${
          compact ? 'h-56 sm:h-64' : 'h-64 sm:h-80'
        } rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 group`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {renderSlide(active)}

        {/* Top Counter & Fullscreen Button */}
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/70 text-white text-xs font-mono tabular-nums backdrop-blur-sm">
          {index + 1} / {slides.length} · {active.label}
        </div>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setFullscreen(true);
          }}
          className="absolute top-3 right-3 h-8 w-8 rounded-lg bg-slate-950/70 hover:bg-slate-950 text-white inline-flex items-center justify-center backdrop-blur-sm transition-colors"
          aria-label="Open full-screen gallery"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {/* Left / Right Nav */}
        <button
          type="button"
          onClick={goPrev}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-slate-950/65 hover:bg-slate-950 text-white inline-flex items-center justify-center backdrop-blur-sm transition-colors"
          aria-label="Previous image"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-slate-950/65 hover:bg-slate-950 text-white inline-flex items-center justify-center backdrop-blur-sm transition-colors"
          aria-label="Next image"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Caption + Thumbnails */}
      <div className="flex flex-col gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">{active.caption}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setZoom(1);
                setIndex(idx);
              }}
              className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                idx === index
                  ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Fullscreen Lightbox with Zoom */}
      {fullscreen && (
        <div className="fixed inset-0 z-[70] bg-slate-950/95 flex flex-col p-4 sm:p-6">
          <div className="flex items-center justify-between gap-4 text-white mb-4">
            <div>
              <div className="font-display font-bold text-base sm:text-lg">
                {brand.name} — {active.label}
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                {index + 1} / {slides.length} · Zoom {Math.round(zoom * 100)}%
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(2))))}
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFullscreen(false);
                  setZoom(1);
                }}
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center"
                aria-label="Close full-screen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto rounded-xl"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="relative w-full max-w-5xl aspect-[16/9] rounded-xl overflow-hidden bg-slate-900">
              {renderSlide(active, true)}
            </div>
            <button
              type="button"
              onClick={goPrev}
              className="fixed left-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="fixed right-4 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
              aria-label="Next image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
          <p className="text-center text-xs text-slate-400 mt-3">{active.caption}</p>
        </div>
      )}
    </div>
  );
}
