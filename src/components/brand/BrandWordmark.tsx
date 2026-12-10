import { companyName } from '@/lib/site-config';

// The SchoolingRoot lockup (C600, recoloured C604): the SR mark, the name in the mark's own colours ("Schooling"
// blue to violet like the S, "Root" green to orange like the R), and "by NetCyberAI" under it (founder, C605). Live
// text, so it stays sharp at every size and takes the site's font.
export function BrandWordmark({ className = 'h-11' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark; next/image adds nothing */}
      <img src="/brand/schoolingroot-mark.svg" alt="" width={48} height={44} className="h-full w-auto" />
      <span className="flex flex-col justify-center gap-1">
        <span className="text-2xl font-extrabold leading-none tracking-tight sm:text-[1.7rem]">
          <span className="bg-gradient-to-r from-royal to-grape-deep bg-clip-text text-transparent">Schooling</span>
          <span className="bg-gradient-to-r from-[#15803D] to-tangerine-deep bg-clip-text text-transparent">Root</span>
        </span>
        <span className="text-[0.62rem] font-bold uppercase leading-none tracking-[0.22em] text-slate/70">by {companyName}</span>
      </span>
    </span>
  );
}
