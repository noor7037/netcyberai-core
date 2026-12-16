import type { ReactNode } from 'react';
import { Icon, type IconName } from './parts';
import { TONES, type SettingsTone } from '../settings/tones';

// One compact row that opens what it names (C506). The content stays mounted while closed (hidden), so a draft typed
// in an open panel is not lost when the row is closed; `open` and `onToggle` are the parent area's, so a link can open it.
// `tone` (2026-12-16 redesign, the Me tab): the row is a full-width layer in the group's colour, not a card; its
// background alternates by its place in the stack (the stack sets it). Without a tone it stays the card it was.
export function Disclosure({ id, title, icon, open, onToggle, children, tone, shade }: { id: string; title: string; icon: IconName; open: boolean; onToggle: () => void; children: ReactNode; tone?: SettingsTone; shade?: string }) {
  const layer = !!tone;
  const tile = tone ? TONES[tone].tile : 'bg-lesson-sky text-lesson-sky-deep';
  return (
    <section data-parent-row={id} className={layer ? `${shade ?? 'bg-white'} border-b border-slate/10 last:border-b-0` : 'fam-card'}>
      <h2>
        <button type="button" id={`fam-parent-row-${id}`} aria-expanded={open} aria-controls={`fam-parent-row-body-${id}`} onClick={onToggle} className={`fam-press flex w-full items-center gap-3 text-left ${layer ? 'min-h-[64px] px-4 py-2 sm:px-6' : 'min-h-[56px] px-3'}`}>
          <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-xl ${layer ? 'h-10 w-10' : 'h-9 w-9'} ${tile}`}>
            <Icon name={icon} size={20} />
          </span>
          <span className="min-w-0 flex-1 break-words text-base font-bold text-slate">{title}</span>
          <Icon name="chevron" size={20} className={`shrink-0 text-slate transition-transform motion-reduce:transition-none ${open ? 'rotate-90' : ''}`} />
        </button>
      </h2>
      <div id={`fam-parent-row-body-${id}`} role="region" aria-labelledby={`fam-parent-row-${id}`} hidden={!open} className={`flex flex-col gap-4 pb-4 [&[hidden]]:hidden ${layer ? 'px-4 sm:px-6' : 'px-3 pb-3'}`}>
        {children}
      </div>
    </section>
  );
}
