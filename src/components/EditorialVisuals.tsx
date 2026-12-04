import QRCode from 'qrcode';
import { useMemo } from 'react';
import type { Locale } from '../shared/types';

/**
 * Executive Conference Stage & Asia-Pacific Meridian Visual for Dark Summit Hero
 */
export function HeroArchitecturalPlate({ locale }: { locale: Locale }) {
  return (
    <div className="relative h-full min-h-[380px] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#0F233C]/90 p-6 sm:p-8 flex flex-col justify-between">
      <div className="flex items-center justify-between text-xs text-slate-300 tracking-wide">
        <span>Bali Nusa Dua · Grand Plenary</span>
        <span className="font-mono text-[#FDE449] tabular-nums">14–17 OCT 2026</span>
      </div>

      {/* Architectural Meridian & Convention Auditorium SVG */}
      <div className="my-5 flex-1 flex items-center justify-center">
        <svg
          viewBox="0 0 420 300"
          className="w-full max-w-[390px] h-auto"
          role="img"
          aria-label={
            locale === 'en'
              ? 'Asia-Pacific Pediatric Congress auditorium and meridian schematic'
              : 'Skema auditorium dan meridian Kongres Pediatri Asia-Pasifik'
          }
        >
          <defs>
            <linearGradient id="stageGlow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE449" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1D5C7A" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="domeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1A3A5F" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#302072" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Subtle Globe Meridian Rings representing 28 Asia-Pacific Nations */}
          <circle cx="210" cy="136" r="108" fill="url(#stageGlow)" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1" />
          <ellipse cx="210" cy="136" rx="58" ry="108" fill="none" stroke="#FDE449" strokeOpacity="0.32" strokeWidth="1" />
          <ellipse cx="210" cy="136" rx="108" ry="38" fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1" />
          <line x1="88" y1="136" x2="332" y2="136" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="1" />

          {/* Regional Hub Nodes (Tokyo, Seoul, Singapore, Jakarta, Bali, Melbourne) */}
          <g fill="#FDE449">
            <circle cx="268" cy="78" r="3.5" />
            <circle cx="248" cy="96" r="3" />
            <circle cx="174" cy="134" r="3.5" />
            <circle cx="192" cy="154" r="3.5" />
            <circle cx="212" cy="162" r="5" fill="#FFFFFF" stroke="#FDE449" strokeWidth="2.2" />
            <circle cx="256" cy="204" r="3.5" />
          </g>

          {/* Connecting Arcs into Bali Hub */}
          <g stroke="#FDE449" strokeOpacity="0.5" strokeWidth="1.1" fill="none" strokeDasharray="3 3">
            <path d="M 268 78 Q 252 128 212 162" />
            <path d="M 174 134 Q 192 142 212 162" />
            <path d="M 256 204 Q 236 184 212 162" />
          </g>

          {/* Architectural Convention Hall Silhouetted Base */}
          <path d="M 46 266 L 46 226 L 210 188 L 374 226 L 374 266 Z" fill="url(#domeFill)" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.1" />
          <line x1="76" y1="226" x2="76" y2="266" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />
          <line x1="120" y1="216" x2="120" y2="266" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />
          <line x1="164" y1="206" x2="164" y2="266" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />
          <line x1="256" y1="206" x2="256" y2="266" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />
          <line x1="300" y1="216" x2="300" y2="266" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />
          <line x1="344" y1="226" x2="344" y2="266" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />

          {/* Clean Clinical Pulse Accent Line along Base */}
          <path
            d="M 46 266 L 168 266 L 182 248 L 196 278 L 210 238 L 224 274 L 238 266 L 374 266"
            fill="none"
            stroke="#FDE449"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Bottom Conference Coordinates Strip */}
      <div className="border-t border-white/12 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <p className="font-semibold text-white">Bali Nusa Dua Convention Center</p>
          <p className="text-slate-400">
            {locale === 'en' ? 'Main Plenary Hall · 4 Parallel Tracks · 3,000+ Delegates' : 'Pleno Utama · 4 Jalur Paralel · 3.000+ Delegasi'}
          </p>
        </div>
        <span className="font-mono text-[#FDE449] tabular-nums">UTC+8 · WITA</span>
      </div>
    </div>
  );
}

/**
 * Executive Portrait Monogram Frame for Speaker Cards (Supports both Light and Dark Congress Surfaces)
 */
export function SpeakerEditorialPortrait({
  initials,
  countryCode,
  tone,
  size = 'md',
  dark = false,
}: {
  initials: string;
  countryCode: string;
  tone: string;
  size?: 'sm' | 'md' | 'lg';
  dark?: boolean;
}) {
  const dim = size === 'lg' ? 'h-24 w-24 text-2xl' : size === 'sm' ? 'h-12 w-12 text-sm' : 'h-16 w-16 text-lg';
  return (
    <div
      className={`${dim} relative shrink-0 rounded-xl border flex items-center justify-center overflow-hidden ${
        dark ? 'border-white/15 bg-[#1B1550]' : 'border-[#E4E1F2] bg-[#F1F5F9]'
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full opacity-25">
        <circle cx="40" cy="40" r="30" fill="none" stroke={dark ? '#FDE449' : tone} strokeWidth="0.9" />
        <line x1="0" y1="60" x2="80" y2="60" stroke={dark ? '#FFFFFF' : tone} strokeWidth="0.8" />
      </svg>
      <span
        className="relative font-display font-bold tracking-tight"
        style={{ color: dark ? '#FFFFFF' : '#302072' }}
      >
        {initials}
      </span>
      <span
        className={`absolute bottom-1 right-1.5 font-mono text-[9px] font-medium tracking-wider ${
          dark ? 'text-[#FDE449]' : 'text-[#6B6291]'
        }`}
      >
        {countryCode}
      </span>
    </div>
  );
}

/**
 * Real ISO/IEC 18004 Scannable QR Code rendered purely via React SVG rects (Zero innerHTML / XSS-safe)
 */
export function ScannableQrSvg({ value, size = 168 }: { value: string; size?: number }) {
  const matrix = useMemo(() => {
    try {
      const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
      const count = qr.modules.size;
      const cells: Array<{ x: number; y: number }> = [];
      for (let y = 0; y < count; y++) {
        for (let x = 0; x < count; x++) {
          if (qr.modules.get(x, y)) {
            cells.push({ x, y });
          }
        }
      }
      return { count, cells };
    } catch {
      return { count: 21, cells: [] };
    }
  }, [value]);

  const margin = 2;
  const viewBoxSize = matrix.count + margin * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      className="bg-white rounded-lg border border-[#E4E1F2] p-1"
      role="img"
      aria-label={`QR Code for ${value}`}
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill="#FFFFFF" />
      {matrix.cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + margin}
          y={cell.y + margin}
          width={1}
          height={1}
          fill="#302072"
        />
      ))}
    </svg>
  );
}

/**
 * Architectural Venue Campus Map SVG for Venue & Accommodation page
 */
export function NusaDuaCampusMap({ locale }: { locale: Locale }) {
  return (
    <div className="rounded-xl border border-[#E4E1F2] bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between text-xs text-[#6B6291] mb-3">
        <span>
          {locale === 'en'
            ? 'Nusa Dua Convention Precinct · Pedestrian & Shuttle Map'
            : 'Kawasan Konvensi Nusa Dua · Peta Pejalan Kaki & Shuttle'}
        </span>
        <span className="font-mono tabular-nums">ITDC Lot NW/1</span>
      </div>
      <svg viewBox="0 0 640 280" className="w-full h-auto rounded-lg bg-[#F7F7FD] border border-[#E4E1F2]">
        {/* Ocean coast right side */}
        <path d="M 520 0 Q 490 140 535 280 L 640 280 L 640 0 Z" fill="#302072" fillOpacity="0.1" />
        <text x="548" y="148" fill="#3E2C8A" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif" opacity="0.8">
          Indian Ocean
        </text>

        {/* Shuttle ring road */}
        <path
          d="M 85 52 L 430 52 Q 465 52 465 88 L 465 215 Q 465 240 430 240 L 85 240 Q 55 240 55 210 L 55 82 Q 55 52 85 52 Z"
          fill="none"
          stroke="#FDE449"
          strokeWidth="2"
          strokeDasharray="5 5"
          opacity="0.7"
        />

        {/* BNDCC Main Convention Center */}
        <rect x="190" y="92" width="168" height="84" rx="8" fill="#302072" />
        <text x="274" y="130" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Outfit, sans-serif">
          BNDCC Venue
        </text>
        <text x="274" y="148" textAnchor="middle" fill="#FDE449" fontSize="10" fontFamily="IBM Plex Mono, monospace">
          Plenary · Halls 1–4
        </text>

        {/* Westin */}
        <rect x="380" y="98" width="102" height="52" rx="6" fill="#FFFFFF" stroke="#302072" strokeWidth="1.2" />
        <text x="431" y="122" textAnchor="middle" fill="#302072" fontSize="10" fontWeight="600">The Westin</text>
        <text x="431" y="137" textAnchor="middle" fill="#6B6291" fontSize="9">2 min walk</text>

        {/* Sofitel */}
        <rect x="372" y="24" width="110" height="44" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
        <text x="427" y="45" textAnchor="middle" fill="#302072" fontSize="10" fontWeight="500">Sofitel Bali</text>
        <text x="427" y="59" textAnchor="middle" fill="#6B6291" fontSize="9">6 min walk</text>

        {/* Merusaka */}
        <rect x="372" y="196" width="110" height="44" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
        <text x="427" y="217" textAnchor="middle" fill="#302072" fontSize="10" fontWeight="500">Merusaka</text>
        <text x="427" y="231" textAnchor="middle" fill="#6B6291" fontSize="9">4 min shuttle</text>

        {/* Novotel */}
        <rect x="78" y="180" width="96" height="46" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
        <text x="126" y="201" textAnchor="middle" fill="#302072" fontSize="10" fontWeight="500">Novotel</text>
        <text x="126" y="215" textAnchor="middle" fill="#6B6291" fontSize="9">3 min shuttle</text>

        {/* Airport approach arrow */}
        <line x1="16" y1="36" x2="115" y2="36" stroke="#302072" strokeWidth="1.2" />
        <text x="18" y="28" fill="#6B6291" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          ← DPS Airport (25 min via Bali Mandara Toll)
        </text>
      </svg>
    </div>
  );
}
