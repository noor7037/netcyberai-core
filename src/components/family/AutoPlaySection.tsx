'use client';

import { useState } from 'react';
import type { Words } from '@/lib/family/fill';
import { errorWords, familyApi } from './client';
import { Switch } from './settings/Switch';

// v21: the parent's switch, one per child: the tutor reads a fresh answer aloud by itself (on by default, every class).
// Saved at once (PATCH /api/family/children/[childId]/settings); a failed save puts the switch back and says so. A real
// button with role="switch", 44 px and more; no motion under reduced motion.

export type AutoPlayChild = { childId: string; firstName: string; autoPlay: boolean };

export function AutoPlaySection({ w, children }: { w: Words; children: AutoPlayChild[] }) {
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(children.map((c) => [c.childId, c.autoPlay])));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const flip = async (childId: string) => {
    const before = on[childId];
    setOn((o) => ({ ...o, [childId]: !before }));
    const r = await familyApi<{ autoPlay: boolean }>(`/api/family/children/${childId}/settings`, 'PATCH', { autoPlay: !before });
    if (r.ok) {
      setOn((o) => ({ ...o, [childId]: r.data.autoPlay }));
      setStatus({ ok: true, text: w['fam.w19.settings.saved'] });
    } else {
      setOn((o) => ({ ...o, [childId]: before }));
      setStatus({ ok: false, text: errorWords(w, r.error) });
    }
  };
  if (children.length === 0) return null;
  return (
    <section data-autoplay-section aria-labelledby="fam-autoplay" className="flex flex-col gap-3">
      <h2 id="fam-autoplay" className="sr-only">
        {w['fam.parent.autoPlay.title']}
      </h2>
      <p className="text-sm text-slate">{w['fam.parent.autoPlay.lead']}</p>
      <ul className="flex flex-col divide-y divide-slate/10">
        {children.map((c) => (
          <li key={c.childId} className="flex items-center justify-between gap-4 py-1">
            <span id={`fam-autoplay-${c.childId}`} className="min-w-0 break-words text-base font-bold text-ink">
              {c.firstName}
            </span>
            <Switch checked={on[c.childId]} labelledBy={`fam-autoplay-${c.childId}`} data={{ 'data-autoplay-child': c.childId }} onWord={w['fam.notify.on']} offWord={w['fam.notify.off']} tone="sky" onToggle={() => void flip(c.childId)} />
          </li>
        ))}
      </ul>
      {status && (
        <p role="status" className={`text-sm font-semibold ${status.ok ? 'text-slate' : 'text-ink'}`}>
          {status.text}
        </p>
      )}
    </section>
  );
}
