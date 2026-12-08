// The SchoolingRoot lockup (C600): the SR mark and the name, drawn as live text so it stays sharp at every size and
// takes the site's font. "Schooling" in the brand navy, "Root" in the brand emerald, as in the founder's artwork.
export function BrandWordmark({ className = 'h-8' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark; next/image adds nothing */}
      <img src="/brand/schoolingroot-mark.svg" alt="" width={36} height={33} className="h-full w-auto" />
      <span className="text-[1.35em] font-extrabold leading-none tracking-tight text-sapphire">
        Schooling<span className="text-emerald">Root</span>
      </span>
    </span>
  );
}
