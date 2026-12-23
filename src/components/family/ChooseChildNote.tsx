import Link from 'next/link';
import type { Words } from '@/lib/family/fill';

// Two children on one phone and none chosen: the server answers 409 `choose_child` rather than guess (children.ts
// chosenChild). A screen that gets it says so in the child's language and links to the home page, which asks "Who is
// learning?" first (FamilyHeader, ChildSwitcher). One line, one big link; the same on every screen that can meet it.
export function ChooseChildNote({ w, className = '' }: { w: Words; className?: string }) {
  return (
    <p role="status" data-choose-child className={`flex flex-col items-start gap-1 text-sm font-semibold text-slate ${className}`}>
      <span>{w['fam.choose.line']}</span>
      <Link href="/family" data-choose-child-link className="fam-press inline-flex min-h-[44px] items-center font-bold text-ink underline decoration-saffron decoration-2 underline-offset-4">
        {w['fam.choose.go']}
      </Link>
    </p>
  );
}
