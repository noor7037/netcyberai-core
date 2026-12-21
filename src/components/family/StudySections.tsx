import Link from 'next/link';
import type { StudySection } from '@/lib/family/modules';

// The other areas inside Study (C651): what used to be tabs of their own, one tap each at the top of the page, only those
// switched on. Their names are short and say what is inside; the English course is named for speaking, so it is not
// taken for the school subject beside it.
const AREA: Record<StudySection, { href: string; disc: string; icon: string }> = {
  english: { href: '/family/english', disc: 'bg-cyan', icon: 'M4 4h16v13h-7l-5 4v-4H4zM9 13l3-6 3 6M10 11h4' },
  tech: { href: '/family/tech', disc: 'bg-turquoise', icon: 'M9 3h6M10 3v5L5 18a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3L14 8V3M8 14h8' },
  draw: { href: '/family/draw', disc: 'bg-coral', icon: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3' },
  future: { href: '/family/future', disc: 'bg-leaf', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z' },
};

export function StudySections({ label, sections, names }: { label: string; sections: readonly StudySection[]; names: Record<StudySection, string> }) {
  if (sections.length === 0) return null;
  return (
    <nav aria-label={label} data-study-sections className="relative">
      <ul className="flex gap-2">
        {sections.map((s) => (
          <li key={s} data-section={s} className="min-w-0 flex-1">
            <Link href={AREA[s].href} className="fam-surface fam-press flex h-full min-h-[84px] flex-col items-center justify-center gap-1.5 bg-white px-1 py-2 text-center text-sm font-bold leading-tight text-ink lg:min-h-[64px] lg:flex-row lg:gap-3 lg:text-base">
              <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink ${AREA[s].disc}`}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
                  <path d={AREA[s].icon} />
                </svg>
              </span>
              {names[s]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
