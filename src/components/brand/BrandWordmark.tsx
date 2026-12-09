// The SchoolingRoot lockup (C600, recoloured C604): the SR mark and the name in live text, so it stays sharp at every
// size and takes the site's font. The name wears the mark's own colours: "Schooling" runs blue to violet like the S,
// "Root" runs green to orange like the R and its roots.
export function BrandWordmark({ className = 'h-11' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark; next/image adds nothing */}
      <img src="/brand/schoolingroot-mark.svg" alt="" width={48} height={44} className="h-full w-auto" />
      <span className="text-2xl font-extrabold leading-none tracking-tight sm:text-[1.7rem]">
        <span className="bg-gradient-to-r from-electric to-violet bg-clip-text text-transparent">Schooling</span>
        <span className="bg-gradient-to-r from-[#16A34A] to-[#EA580C] bg-clip-text text-transparent">Root</span>
      </span>
    </span>
  );
}
