import type { ReactNode } from 'react';
import { Icon } from '@/components/visual/Icons';

// The line a page carries when it describes something SchoolingRoot is still building, so nobody reads it as ready.
export function BuildingNote({ children }: { children: ReactNode }) {
  return (
    <p data-building-note className="flex items-start gap-3 rounded-2xl border border-amber bg-white p-4 text-base font-semibold text-slate">
      <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-amber-text" />
      <span>{children}</span>
    </p>
  );
}
