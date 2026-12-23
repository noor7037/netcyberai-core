import { artColors as art, lessonColors as ink, lessonTints as tint } from '@/lib/design-tokens';
import type { AreaId } from '@/lib/family/tech/areas';

// C660: the Tech & AI Lab's own pictures, drawn in code from the lesson tokens: flat shapes, one light side and one
// dark side, a soft shadow under each, no gradients. Decorative only (aria-hidden): the words beside them are the
// content.
const line = { stroke: ink.ink, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const Shadow = ({ rx = 30, cy = 86 }: { rx?: number; cy?: number }) => <ellipse cx="48" cy={cy} rx={rx} ry={rx / 7} fill={ink.ink} opacity="0.12" />;

const SHAPES: Record<AreaId, JSX.Element> = {
  computer: (
    <>
      <Shadow rx={38} />
      <rect x="18" y="20" width="60" height="44" rx="7" fill={ink.ink} />
      <rect x="22" y="24" width="52" height="36" rx="4" fill={art.sky} />
      <path d="M22 28a4 4 0 0 1 4-4h22L30 60h-4a4 4 0 0 1-4-4z" fill={ink.card} opacity="0.45" />
      <path d="M40 38v3M56 38v3M41 48q7 6 14 0" {...line} fill="none" />
      <path d="M12 66h72l5 12a4 4 0 0 1-4 5H11a4 4 0 0 1-4-5z" fill={art.table} {...line} strokeWidth={2} />
      <path d="M22 71h52M20 76h12M38 76h20M64 76h12" stroke={ink.muted} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  coding: (
    <>
      <Shadow rx={34} />
      <path d="M16 18h14l4 5h10l4-5h26a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H48l-4 5H34l-4-5H16a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6z" fill={art.coral} />
      <path d="M16 41h14l4 5h10l4-5h16a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H48l-4 5H34l-4-5H16a6 6 0 0 1-6-6V47a6 6 0 0 1 6-6z" fill={art.sky} />
      <path d="M16 64h14l4 5h10l4-5h32a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6v-8a6 6 0 0 1 6-6z" fill={art.mint} />
      <path d="M20 29h6M54 29h16M20 52h6M54 52h8M20 77h6M54 75h22" {...line} strokeWidth={3} />
      <path d="M78 42l10 6-10 6z" fill={ink.saffron} />
    </>
  ),
  ai: (
    <>
      <Shadow rx={26} />
      <path d="M48 18v-7" {...line} />
      <circle cx="48" cy="9" r="4" fill={ink.saffron} />
      <rect x="18" y="18" width="60" height="48" rx="18" fill={art.lavender} />
      <path d="M60 18a18 18 0 0 1 18 18v12a18 18 0 0 1-18 18h-6c12-6 16-38 0-48z" fill={ink.plum} opacity="0.22" />
      <rect x="26" y="28" width="44" height="26" rx="12" fill={ink.ink} />
      <circle cx="39" cy="40" r="4" fill={art.butter} />
      <circle cx="57" cy="40" r="4" fill={art.butter} />
      <path d="M43 47q5 4 10 0" stroke={art.butter} strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M12 38v10M84 38v10" stroke={ink.plum} strokeWidth="6" strokeLinecap="round" />
      <path d="M34 72h28a8 8 0 0 1 8 8v5H26v-5a8 8 0 0 1 8-8z" fill={art.lavender} />
      <path d="M48 75l1.8 3.7 4 .6-2.9 2.8.7 4L48 84.2l-3.6 1.9.7-4-2.9-2.8 4-.6z" fill={ink.plum} />
    </>
  ),
  internet: (
    <>
      <Shadow rx={28} />
      <circle cx="44" cy="50" r="32" fill={art.mint} />
      <path d="M44 18a32 32 0 0 1 0 64c14-14 18-46 0-64z" fill={ink.teal} opacity="0.2" />
      <path d="M12 50h64M17 34h54M17 66h54M44 18c-20 18-20 46 0 64M44 18c20 18 20 46 0 64" stroke={ink.teal} strokeWidth="2.2" fill="none" />
      <path d="M58 26l32-14-12 30-7-9z" fill={ink.card} {...line} strokeWidth={2.2} />
      <path d="M71 33l19-21" {...line} strokeWidth={2.2} />
      <path d="M62 38c-6 4-10 9-12 15" stroke={ink.saffron} strokeWidth="2.5" strokeDasharray="1 6" strokeLinecap="round" fill="none" />
    </>
  ),
  safety: (
    <>
      <Shadow rx={24} />
      <path d="M48 10l30 10v24c0 20-12 32-30 40-18-8-30-20-30-40V20z" fill={art.coral} />
      <path d="M48 10l30 10v24c0 20-12 32-30 40z" fill={tint.blush.accent} opacity="0.2" />
      <rect x="33" y="42" width="30" height="23" rx="6" fill={ink.card} {...line} strokeWidth={2.2} />
      <path d="M39 42v-6a9 9 0 0 1 18 0v6" {...line} strokeWidth={3} fill="none" />
      <circle cx="48" cy="52" r="3.2" fill={ink.ink} />
      <path d="M48 54v5" {...line} />
    </>
  ),
  data: (
    <>
      <Shadow rx={36} />
      <rect x="10" y="14" width="66" height="66" rx="8" fill={ink.card} stroke={ink.line} strokeWidth="2" />
      <rect x="19" y="52" width="11" height="20" rx="3" fill={art.butter} />
      <rect x="35" y="40" width="11" height="32" rx="3" fill={art.mint} />
      <rect x="51" y="26" width="11" height="46" rx="3" fill={art.coral} />
      <path d="M17 73h50" {...line} strokeWidth={2} />
      <circle cx="68" cy="54" r="15" fill={art.sky} opacity="0.75" />
      <circle cx="68" cy="54" r="15" {...line} strokeWidth={3} fill="none" />
      <path d="M79 65l10 11" stroke={ink.saffron} strokeWidth="6" strokeLinecap="round" />
      <path d="M61 56l5 5 9-11" {...line} strokeWidth={2.8} fill="none" />
    </>
  ),
  robots: (
    <>
      <Shadow rx={32} />
      <rect x="22" y="44" width="42" height="28" rx="8" fill={art.butter} />
      <path d="M54 44h2a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-2z" fill={tint.butter.accent} opacity="0.25" />
      <rect x="27" y="24" width="32" height="18" rx="7" fill={ink.ink} />
      <circle cx="37" cy="33" r="3.5" fill={art.sky} />
      <circle cx="49" cy="33" r="3.5" fill={art.sky} />
      <circle cx="30" cy="76" r="8" fill={ink.ink} />
      <circle cx="56" cy="76" r="8" fill={ink.ink} />
      <circle cx="30" cy="76" r="3" fill={art.table} />
      <circle cx="56" cy="76" r="3" fill={art.table} />
      <path d="M64 56h8c5 0 7-3 7-8v-8" {...line} fill="none" />
      <path d="M79 14a10 10 0 0 1 5 18.6V37H74v-4.4A10 10 0 0 1 79 14z" fill={art.butter} {...line} strokeWidth={2.2} />
      <path d="M79 4v4M64 24h-4M94 24h-1M67 12l3 3M91 12l-3 3" stroke={ink.saffron} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M31 55h16M31 61h10" {...line} strokeWidth={2.2} />
    </>
  ),
  create: (
    <>
      <Shadow rx={32} />
      <path d="M46 16c22 0 38 13 38 32 0 12-8 15-17 14-7-1-11 3-9 9 2 7-3 11-12 11-21 0-36-15-36-33s15-33 36-33z" fill={art.lavender} />
      <circle cx="30" cy="38" r="6" fill={ink.saffron} />
      <circle cx="48" cy="30" r="6" fill={art.butter} />
      <circle cx="66" cy="40" r="6" fill={ink.teal} />
      <circle cx="26" cy="56" r="6" fill={art.coral} />
      <path d="M50 70l32-46 7 5-32 46-9 4z" fill={art.sky} {...line} strokeWidth={2.2} />
      <path d="M50 70l7 5" {...line} strokeWidth={2.2} />
      <path d="M82 24l4-6 7 5-4 6z" fill={art.coral} {...line} strokeWidth={2.2} />
    </>
  ),
};

export const AREA_TINT: Record<AreaId, string> = {
  computer: tint.sky.tint,
  coding: tint.butter.tint,
  ai: tint.lilac.tint,
  internet: tint.mint.tint,
  safety: tint.blush.tint,
  data: tint.sky.tint,
  robots: tint.butter.tint,
  create: tint.lilac.tint,
};

export function AreaArt({ area, className }: { area: AreaId; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true" focusable="false">
      {SHAPES[area]}
    </svg>
  );
}

// The starter pack: a seedling in a pot, the first leaf in saffron.
export function StartArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true" focusable="false">
      <Shadow rx={26} />
      <path d="M48 58V34" stroke={ink.teal} strokeWidth="4" strokeLinecap="round" />
      <path d="M48 42C30 42 24 30 24 20c16 0 24 8 24 22z" fill={art.mint} />
      <path d="M48 36c0-14 8-20 22-20 0 12-8 20-22 20z" fill={ink.saffron} />
      <path d="M26 56h44l-5 27a4 4 0 0 1-4 3H35a4 4 0 0 1-4-3z" fill={art.coral} />
      <path d="M22 52h52v9H22z" fill={art.table} {...line} strokeWidth={2.2} />
    </svg>
  );
}

// The two places on a lesson: a home by a field, and a street of buildings.
export function PlaceArt({ place, className }: { place: 'village' | 'city'; className?: string }) {
  return (
    <svg viewBox="0 0 96 64" className={className} aria-hidden="true" focusable="false">
      {place === 'village' ? (
        <>
          <circle cx="78" cy="14" r="8" fill={art.butter} />
          <path d="M0 46q24-10 48-4t48-4v26H0z" fill={art.mint} />
          <path d="M20 30h28v20H20z" fill={art.table} />
          <path d="M14 31l20-16 20 16z" fill={ink.saffron} />
          <path d="M30 38h9v12h-9z" fill={ink.ink} />
          <path d="M70 48V34" stroke={ink.ink} strokeWidth="3" strokeLinecap="round" />
          <circle cx="70" cy="28" r="10" fill={ink.teal} />
          <path d="M6 58q8-5 16 0M34 60q8-5 16 0M62 58q8-5 16 0" stroke={ink.teal} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <path d="M8 26h18v30H8z" fill={art.lavender} />
          <path d="M30 10h20v46H30z" fill={art.sky} />
          <path d="M54 22h16v34H54z" fill={art.coral} />
          <path d="M74 32h14v24H74z" fill={art.butter} />
          <path d="M12 32h4M19 32h3M12 40h4M19 40h3M35 17h4M42 17h4M35 26h4M42 26h4M35 35h4M42 35h4M59 29h6M59 37h6M79 39h5" stroke={ink.ink} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M0 56h96v8H0z" fill={ink.muted} />
          <path d="M8 60h10M30 60h10M52 60h10M74 60h10" stroke={ink.card} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
