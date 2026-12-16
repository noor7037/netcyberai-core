import type { ReactNode } from 'react';
import { Icon, type IconName } from '../parent/parts';
import { TONES, layerShade, type SettingsTone } from './tones';

// One group of settings as a full-width layer: a small coloured icon tile and a clear title, then its rows with a
// hairline between each. Layers sit edge to edge with a hairline between them and alternate their light background.
// Put them inside LayerStack, which pulls them out to the screen's edges on a phone.
export function LayerStack({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`-mx-4 flex flex-col border-y border-slate/10 lg:mx-0 lg:overflow-hidden lg:rounded-2xl lg:border ${className}`}>{children}</div>;
}

export function Layer({ id, title, icon, tone, index, children }: { id: string; title: string; icon: IconName; tone: SettingsTone; index: number; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`${layerShade(tone, index)} px-4 py-5 ${index > 0 ? 'border-t border-slate/10' : ''} sm:px-6`}>
      <h2 id={id} className="fam-h2 mb-1 flex items-center gap-3 text-ink">
        <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONES[tone].tile}`}>
          <Icon name={icon} size={22} />
        </span>
        {title}
      </h2>
      <div className="flex flex-col divide-y divide-slate/10">{children}</div>
    </section>
  );
}
