import type { BusItem } from '../types';
import type { OperatorBrand } from '../data/branding';

export function BusBrandLogo({
  brand,
  size = 36,
  onDark = false,
}: {
  brand: OperatorBrand;
  size?: number;
  onDark?: boolean;
}) {
  const bg = onDark ? brand.secondaryColor : brand.primaryColor;
  const fg = onDark ? brand.textOnSecondary : brand.textOnPrimary;

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        color: fg,
        borderColor: brand.accentColor,
      }}
      className="rounded-xl border flex items-center justify-center shrink-0 font-display font-extrabold select-none shadow-xs"
      aria-hidden="true"
    >
      <svg width={Math.round(size * 0.56)} height={Math.round(size * 0.56)} viewBox="0 0 24 24" fill="none">
        {brand.motif === 'crown' && (
          <path d="M3 18h18l-1.5-10-4.5 4L12 5l-3 7-4.5-4L3 18Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        )}
        {brand.motif === 'leaf' && (
          <path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14Zm0 0 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {brand.motif === 'sun' && (
          <>
            <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2" />
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {brand.motif === 'star' && (
          <path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7L12 3Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
        )}
        {brand.motif === 'wings' && (
          <path d="M3 15c3-5 6.5-7 9-7s6 2 9 7c-3 1-6 1-9-2-3 3-6 3-9 2Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        )}
        {brand.motif === 'compass' && (
          <>
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <path d="m15.5 8.5-2.1 5.1-5.1 2.1 2.1-5.1 5.1-2.1Z" fill="currentColor" />
          </>
        )}
        {brand.motif === 'diamond' && (
          <path d="M12 3 21 12l-9 9-9-9 9-9Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        )}
        {brand.motif === 'flame' && (
          <path d="M12 2c2.5 3.5 6 6.5 6 11a6 6 0 1 1-12 0c0-2.7 1.3-5.2 3.2-7.2.4 1.9 1.6 2.9 2.4 3.2C11.4 6.6 11.4 4.2 12 2Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        )}
        {brand.motif === 'shield' && (
          <path d="M12 3 5 6v6c0 4.5 3 8.1 7 9 4-.9 7-4.5 7-9V6l-7-3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        )}
      </svg>
    </div>
  );
}

/**
 * Crisp SVG commercial coach exterior rendered in the operator's exact colour palette,
 * with clearly readable company name, registration number, and realistic coach details.
 */
export function BusLiveryView({
  bus,
  brand,
  angle,
  compact = false,
}: {
  bus: Pick<BusItem, 'fromCity' | 'toCity' | 'busNumber'>;
  brand: OperatorBrand;
  angle: 'side' | 'front' | 'rear';
  compact?: boolean;
}) {
  const heightClass = compact ? 'h-24' : 'h-full w-full';

  if (angle === 'front') {
    return (
      <div className={`${heightClass} w-full bg-gradient-to-b from-slate-100 via-slate-200 to-slate-300 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4`}>
        <svg viewBox="0 0 420 280" className="w-full h-full max-w-[380px]" role="img" aria-label={`${brand.name} front exterior view`}>
          {/* Shadow */}
          <ellipse cx="210" cy="258" rx="140" ry="12" fill="rgba(15,23,42,0.22)" />
          {/* Mirrors */}
          <path d="M74 96c-22 2-26 12-26 32v28h16v-36c0-10 4-14 14-14" fill={brand.primaryColor} stroke="#0f172a" strokeWidth="2" />
          <path d="M346 96c22 2 26 12 26 32v28h-16v-36c0-10-4-14-14-14" fill={brand.primaryColor} stroke="#0f172a" strokeWidth="2" />
          {/* Wheels */}
          <rect x="88" y="218" width="38" height="38" rx="8" fill="#0f172a" />
          <rect x="294" y="218" width="38" height="38" rx="8" fill="#0f172a" />
          {/* Coach Body */}
          <rect x="76" y="28" width="268" height="208" rx="28" fill={brand.primaryColor} stroke="#0f172a" strokeWidth="2.5" />
          {/* Roof AC Pod */}
          <rect x="134" y="14" width="152" height="18" rx="9" fill={brand.secondaryColor} />
          {/* Destination LED Header */}
          <rect x="108" y="42" width="204" height="24" rx="6" fill="#0f172a" />
          <text x="210" y="58" textAnchor="middle" fill={brand.accentColor} fontSize="11" fontWeight="700" fontFamily="monospace">
            {bus.fromCity.toUpperCase()} — {bus.toCity.toUpperCase()}
          </text>
          {/* Panoramic Windshield */}
          <rect x="92" y="74" width="236" height="84" rx="14" fill="#1e293b" stroke={brand.secondaryColor} strokeWidth="2.5" />
          <path d="M108 82 L176 82 L134 150 L98 150 Z" fill="rgba(255,255,255,0.14)" />
          {/* Front Brand Stripe */}
          <rect x="78" y="164" width="264" height="30" fill={brand.secondaryColor} />
          <text x="210" y="185" textAnchor="middle" fill={brand.textOnSecondary} fontSize="17" fontWeight="800" letterSpacing="1.6">
            {brand.name.toUpperCase()}
          </text>
          {/* Headlights */}
          <rect x="94" y="202" width="46" height="14" rx="6" fill="#fef9c3" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="280" y="202" width="46" height="14" rx="6" fill="#fef9c3" stroke="#0f172a" strokeWidth="1.5" />
          {/* Grille */}
          <rect x="158" y="202" width="104" height="14" rx="4" fill="#0f172a" />
          {/* License Plate */}
          <rect x="164" y="220" width="92" height="18" rx="3" fill="#facc15" stroke="#0f172a" strokeWidth="1.2" />
          <text x="210" y="233" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700" fontFamily="monospace">
            {bus.busNumber}
          </text>
        </svg>
      </div>
    );
  }

  if (angle === 'rear') {
    return (
      <div className={`${heightClass} w-full bg-gradient-to-b from-slate-100 via-slate-200 to-slate-300 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4`}>
        <svg viewBox="0 0 420 280" className="w-full h-full max-w-[380px]" role="img" aria-label={`${brand.name} rear exterior view`}>
          <ellipse cx="210" cy="258" rx="140" ry="12" fill="rgba(15,23,42,0.22)" />
          <rect x="88" y="218" width="38" height="38" rx="8" fill="#0f172a" />
          <rect x="294" y="218" width="38" height="38" rx="8" fill="#0f172a" />
          <rect x="76" y="28" width="268" height="208" rx="22" fill={brand.primaryColor} stroke="#0f172a" strokeWidth="2.5" />
          {/* Accent Band */}
          <path d="M76 116 L344 96 L344 134 L76 154 Z" fill={brand.secondaryColor} />
          {/* Brand Name */}
          <text x="210" y="78" textAnchor="middle" fill={brand.textOnPrimary} fontSize="22" fontWeight="800" letterSpacing="2">
            {brand.shortName}
          </text>
          <text x="210" y="96" textAnchor="middle" fill={brand.accentColor} fontSize="10" fontWeight="600" letterSpacing="1.5">
            {brand.tagline.toUpperCase()}
          </text>
          {/* Rear Engine Grille */}
          <rect x="128" y="164" width="164" height="32" rx="6" fill="rgba(15,23,42,0.4)" />
          <line x1="138" y1="173" x2="282" y2="173" stroke={brand.secondaryColor} strokeWidth="2" opacity="0.6" />
          <line x1="138" y1="181" x2="282" y2="181" stroke={brand.secondaryColor} strokeWidth="2" opacity="0.6" />
          <line x1="138" y1="189" x2="282" y2="189" stroke={brand.secondaryColor} strokeWidth="2" opacity="0.6" />
          {/* Tail Lights */}
          <rect x="88" y="198" width="34" height="16" rx="5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
          <rect x="298" y="198" width="34" height="16" rx="5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
          {/* Rear Plate */}
          <rect x="164" y="212" width="92" height="18" rx="3" fill="#facc15" stroke="#0f172a" strokeWidth="1.2" />
          <text x="210" y="225" textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="700" fontFamily="monospace">
            {bus.busNumber}
          </text>
        </svg>
      </div>
    );
  }

  // Side Livery View (Default)
  return (
    <div className={`${heightClass} w-full bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-2`}>
      <svg viewBox="0 0 680 210" className="w-full h-full" role="img" aria-label={`${brand.name} side exterior livery`}>
        {/* Road shadow */}
        <ellipse cx="340" cy="186" rx="285" ry="9" fill="rgba(15,23,42,0.22)" />
        {/* Roof AC units */}
        <rect x="180" y="24" width="160" height="12" rx="6" fill={brand.secondaryColor} />
        <rect x="370" y="26" width="84" height="10" rx="5" fill="#64748b" />
        {/* Main Body */}
        <path
          d="M52 166 L52 60 Q52 34 86 34 L608 34 Q634 34 636 62 L636 166 Z"
          fill={brand.primaryColor}
          stroke="#0f172a"
          strokeWidth="2"
        />
        {/* Sweeping Secondary Graphic */}
        <path
          d="M110 166 Q240 100 450 116 L636 96 L636 138 Q450 144 260 166 Z"
          fill={brand.secondaryColor}
        />
        {/* Accent Pinstripe */}
        <path
          d="M140 148 Q300 98 636 88"
          fill="none"
          stroke={brand.accentColor}
          strokeWidth="4"
        />
        {/* Panoramic Tinted Windows */}
        <rect x="108" y="48" width="510" height="44" rx="8" fill="#0f172a" />
        {[178, 250, 322, 394, 466, 538].map((wx) => (
          <line key={wx} x1={wx} y1="48" x2={wx} y2="92" stroke="#334155" strokeWidth="2.5" />
        ))}
        {/* Glass reflection */}
        <path d="M124 52 L170 52 L144 88 L112 88 Z" fill="rgba(255,255,255,0.16)" />
        {/* Front Windshield + Driver door */}
        <path d="M52 54 Q52 44 68 44 L98 44 L98 112 L52 112 Z" fill="#1e293b" />
        <rect x="106" y="48" width="38" height="114" rx="3" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
        {/* Visible Company Name on Side */}
        <text
          x="395"
          y="134"
          textAnchor="middle"
          fill={brand.textOnSecondary}
          fontSize="26"
          fontWeight="800"
          letterSpacing="2.2"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {brand.name.toUpperCase()}
        </text>
        <text
          x="395"
          y="151"
          textAnchor="middle"
          fill={brand.textOnSecondary}
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="1.6"
          opacity="0.82"
        >
          {brand.fleetModel.toUpperCase()} · {bus.busNumber}
        </text>
        {/* Front wheel */}
        <circle cx="152" cy="166" r="24" fill="#0f172a" stroke="#334155" strokeWidth="2" />
        <circle cx="152" cy="166" r="11" fill="#cbd5e1" />
        {/* Rear wheel(s) */}
        <circle cx="516" cy="166" r="24" fill="#0f172a" stroke="#334155" strokeWidth="2" />
        <circle cx="516" cy="166" r="11" fill="#cbd5e1" />
        {brand.isMultiAxle && (
          <>
            <circle cx="566" cy="166" r="22" fill="#0f172a" stroke="#334155" strokeWidth="2" />
            <circle cx="566" cy="166" r="10" fill="#cbd5e1" />
          </>
        )}
        {/* Headlight & Taillight */}
        <rect x="52" y="138" width="14" height="10" rx="3" fill="#fef08a" />
        <rect x="626" y="132" width="10" height="22" rx="2" fill="#dc2626" />
      </svg>
    </div>
  );
}
