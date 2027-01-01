import { companyName } from '@/lib/site-config';

// The SchoolingRoot lockup (C600, recoloured C604): the SR mark, the name in the mark's own colours ("Schooling"
// blue to violet like the S, "Root" green to orange like the R), and "by NetCyberAI" under it (founder, C605). Live
// text, so it stays sharp at every size and takes the site's font. `onDark`: light words for a dark band, with no white
// box behind them. `compact`: smaller on a phone, so a button and the menu fit beside it at 360 px.
export function BrandWordmark({ className = 'h-11', onDark = false, compact = false }: { className?: string; onDark?: boolean; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center ${compact ? 'gap-1.5 sm:gap-2.5' : 'gap-2.5'} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark; next/image adds nothing */}
      <img src="/brand/schoolingroot-mark.svg" alt="" width={48} height={44} className="h-full w-auto" />
      <span className="flex flex-col justify-center gap-1">
        <span className={`font-extrabold leading-none tracking-tight ${compact ? 'text-[1.05rem] sm:text-[1.7rem]' : 'text-2xl sm:text-[1.7rem]'}`}>
          {onDark ? (
            'SchoolingRoot'
          ) : (
            <>
              <span className="bg-gradient-to-r from-royal to-grape-deep bg-clip-text text-transparent">Schooling</span>
              <span className="bg-gradient-to-r from-[#15803D] to-tangerine-deep bg-clip-text text-transparent">Root</span>
            </>
          )}
        </span>
        <span className={`text-[0.62rem] font-bold uppercase leading-none tracking-[0.22em] ${onDark ? 'opacity-80' : 'text-slate/70'} ${compact ? 'max-sm:text-[0.56rem] max-sm:tracking-[0.16em]' : ''}`}>by {companyName}</span>
      </span>
    </span>
  );
}
