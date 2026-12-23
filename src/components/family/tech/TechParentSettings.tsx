'use client';

import { useRef, useState } from 'react';
import { AREAS, areasOn, strandsOffFor, toggleArea, type AreaId } from '@/lib/family/tech/areas';
import type { Words } from '@/lib/family/fill';
import { fill } from '@/lib/family/fill';
import type { TechSettings } from '@/lib/family/tech/settings';
import { pick } from '@/lib/family/tech/text';
import { classWord } from '@/lib/family/tech/words';
import { AREA_TINT, AreaArt } from './AreaArt';

const CLASSES = [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

// What a parent chooses for one child's Tech & AI Lab (C557, rebuilt C660): everything in the right order, or one topic,
// or a few, and the class the course is shown for. Each tap is saved at once. A topic not chosen is hidden from the
// child; nothing is deleted. `counts`: lessons per class and topic, so every card says what the child would get.
export function TechParentSettings({ w, lang, childId, name, childClass, initial, counts, passed }: { w: Words; lang: 'en' | 'hi'; childId: string; name: string; childClass: number; initial: TechSettings; counts: Record<string, Partial<Record<AreaId, number>>>; passed: number }) {
  const [courseClass, setCourseClass] = useState<number | null>(initial.courseClass);
  const start = areasOn(initial.strandsOff);
  const [chosen, setChosen] = useState<AreaId[]>(start.length >= AREAS.length ? [] : start);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  // Taps in quick succession are saved one after another, so the last one is what stays.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const latest = useRef(0);
  // A choice saved strand by strand before C660 can leave every topic on with a few lessons still hidden: that is not
  // "everything" until the parent taps it.
  const [partial, setPartial] = useState(start.length >= AREAS.length && initial.strandsOff.length > 0);
  const everything = chosen.length === 0 && !partial;
  const level = courseClass ?? childClass;
  const here = counts[String(level)] ?? {};
  const total = Object.values(here).reduce((sum, n) => sum + (n ?? 0), 0);

  const save = (nextClass: number | null, nextChosen: AreaId[], keep = false) => {
    const turn = ++latest.current;
    setState('saving');
    queue.current = queue.current.then(async () => {
      if (turn !== latest.current) return;
      const res = await fetch('/api/family/tech/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ childId, courseClass: nextClass, strandsOff: keep ? initial.strandsOff : strandsOffFor(nextChosen) }) }).catch(() => null);
      if (turn === latest.current) setState(res?.ok ? 'saved' : 'failed');
    });
  };
  const choose = (next: AreaId[]) => { setPartial(false); setChosen(next); save(courseClass, next); };
  const tick = (
    <svg viewBox="0 0 24 24" className="h-6 w-6 flex-none rounded-full bg-emerald p-1 text-white" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  );
  const ring = (on: boolean) => (on ? 'border-emerald ring-2 ring-emerald' : 'border-ink/15');
  const list = AREAS.filter((area) => chosen.includes(area.id)).map((area) => pick(lang, area.name)).join(', ');

  return (
    <div className="flex flex-col gap-5" data-tech-parent>
      <section className="flex flex-col gap-3" aria-labelledby="tech-pick">
        <h2 id="tech-pick" className="text-xl font-extrabold text-ink">{fill(w['fam.tech.parent.pick'], { name })}</h2>
        <button type="button" aria-pressed={everything} onClick={() => choose([])} className={`fam-press flex min-h-[72px] w-full items-center gap-3 rounded-3xl border bg-white p-4 text-left ${ring(everything)}`} data-tech-all>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-lg font-bold leading-snug text-ink">{w['fam.tech.parent.all']}</span>
            <span className="text-sm leading-snug text-ink">{fill(w['fam.tech.parent.allHelp'], { n: total, c: classWord(lang, level) })}</span>
          </span>
          {everything && tick}
        </button>
        <h3 className="pt-1 text-base font-bold text-ink">{w['fam.tech.parent.or']}</h3>
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
          {AREAS.map((area) => {
            const on = chosen.includes(area.id);
            const n = here[area.id] ?? 0;
            return (
              <button key={area.id} type="button" aria-pressed={on} onClick={() => choose(toggleArea(chosen, area.id))} className={`fam-press relative flex flex-col gap-1 rounded-3xl border p-3 text-left ${ring(on)}`} style={{ background: AREA_TINT[area.id] }} data-tech-area={area.id}>
                <span className="flex items-start justify-between"><AreaArt area={area.id} className="h-16 w-16" />{on && tick}</span>
                <span className="text-base font-bold leading-snug text-ink">{pick(lang, area.name)}</span>
                <span className="text-sm leading-snug text-ink">{pick(lang, area.line)}</span>
                <span className="mt-auto pt-1 text-sm font-bold text-ink">{n === 0 ? w['fam.tech.parent.near'] : n === 1 ? w['fam.tech.parent.countOne'] : fill(w['fam.tech.parent.count'], { n })}</span>
              </button>
            );
          })}
        </div>
      </section>
      <div className="sticky z-10 flex min-h-[56px] items-center justify-between gap-3 rounded-2xl bg-emerald px-4 py-2 text-white shadow-lg" style={{ bottom: 'calc(var(--fam-dock-h, 4.5rem) + 12px)' }} data-tech-state={state}>
        <p role={state === 'failed' ? 'alert' : 'status'} className="text-sm font-bold leading-snug">
          {state === 'saving' ? w['fam.tech.parent.saving'] : state === 'failed' ? w['fam.tech.parent.failed'] : `${state === 'saved' ? `${w['fam.tech.parent.saved']} ` : ''}${fill(w['fam.tech.parent.sees'], { name, list: everything ? w['fam.tech.parent.all'] : list || AREAS.map((area) => pick(lang, area.name)).join(', ') })}`}
        </p>
        {state === 'failed' && <button type="button" className="min-h-[44px] flex-none rounded-full bg-white px-4 text-sm font-bold text-ink" onClick={() => save(courseClass, chosen, partial)}>{w['fam.tech.parent.retry']}</button>}
      </div>
      <label className="flex flex-col gap-2 text-base font-bold text-ink">
        {w['fam.tech.parent.class']}
        <select className="fam-row border-r-[14px] border-white bg-white" value={courseClass == null ? '' : String(courseClass)} onChange={(event) => { const next = event.target.value === '' ? null : Number(event.target.value); setCourseClass(next); save(next, chosen, partial); }}>
          <option value="">{`${fill(w['fam.tech.parent.ownClass'], { name })} (${classWord(lang, childClass)})`}</option>
          {CLASSES.map((c) => <option key={c} value={String(c)}>{classWord(lang, c)}</option>)}
        </select>
      </label>
      <p className="text-sm leading-relaxed text-ink">{fill(w['fam.tech.parent.areasHelp'], { name })}{passed > 0 ? ` ${fill(w['fam.tech.parent.progress'], { name, d: passed })}` : ''}</p>
    </div>
  );
}
