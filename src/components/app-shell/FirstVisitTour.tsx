'use client';

import { useEffect, useRef, useState } from 'react';
import { TOURS, type TourId, type TourSlot } from '@/lib/contracts/tours';
import type { MessageKey } from '@/lib/i18n';
import { useWords } from './Words';
import { useTours } from './ToursContext';

// A first-visit tour (docs/19 rule 8, C138): up to three short steps the
// first time a person opens a screen. It sits in the page, straight after the
// header, so it never covers the part of the screen it talks about and a
// sticky bar can never hide its Skip button (W14-D): the person can use the
// screen, or press Skip at any step.
// On a phone (C683) it is one small line, "New here?", that opens the steps or
// is skipped: the tips never push the work down by themselves.
// Escape skips it only when nothing else on the page is using Escape (an
// open form, menu or the search box closes first and the tour stays).
// Finishing or skipping remembers it on their account. While a step is
// shown, the part of the page it talks about is outlined. It comes straight
// after the page's header in reading order, and a screen reader is told the
// step when it appears and each time it changes.
export function FirstVisitTour({ id }: { id: TourId }) {
  const { lang, t } = useWords();
  const { seen, markSeen } = useTours();
  const [at, setAt] = useState(0);
  // Phones only: the steps are open. On wider screens they always are (CSS).
  const [opened, setOpened] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  // The line that was tapped is gone: the steps take the focus, and are read out.
  useEffect(() => {
    if (opened) card.current?.focus();
  }, [opened]);
  // What a screen reader is told: set after the page has loaded, so the first step is announced too.
  const [said, setSaid] = useState('');
  const steps: readonly { slot?: TourSlot }[] = TOURS[id].steps;
  const show = seen !== null && !seen.has(id);
  const slot = show ? steps[at]?.slot : undefined;

  // Outline the part of the page this step is about.
  useEffect(() => {
    if (!slot || (!opened && window.matchMedia('(max-width: 767px)').matches)) return;
    const el = document.querySelector<HTMLElement>(slot === 'tools' ? (window.matchMedia('(max-width: 767px)').matches ? '[data-shell-brand]' : '[data-shell-tools]') : `[data-module-page] [data-slot="${slot}"]`);
    if (!el) return;
    el.setAttribute('data-tour-here', '');
    return () => el.removeAttribute('data-tour-here');
  }, [slot, opened]);

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const el = e.target as HTMLElement | null;
      const inTour = !!el?.closest?.('[data-tour]');
      // Escape belongs first to whatever else is open or being typed in.
      const busy = !!document.querySelector('dialog[open], [aria-modal="true"], [data-shell-drawer], [role="menu"], [role="listbox"]') || (!!el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
      if (inTour || !busy) markSeen(id);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [show, id, markSeen]);

  const stepText = show ? `${t('tour.label')}. ${t('tour.step', { n: at + 1, total: steps.length })}: ${t(`tour.${id}.${at + 1}.title` as MessageKey)}. ${t(`tour.${id}.${at + 1}.text` as MessageKey)}` : '';
  useEffect(() => setSaid(stepText), [stepText]);

  if (!show) return null;
  const last = at === steps.length - 1;
  const button = 'inline-flex min-h-[44px] items-center justify-center rounded-md px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

  return (
    <aside
      lang={lang}
      aria-label={t('tour.label')}
      data-tour={id}
      className="relative w-full rounded-2xl border border-slate/20 bg-white md:max-w-md md:shadow-md print:hidden"
    >
      {!opened && (
        <div data-tour-line className="flex items-center justify-between gap-2 px-1 md:hidden">
          <button type="button" onClick={() => setOpened(true)} className={`${button} min-w-0 !justify-start !px-3 text-left text-sapphire`}>
            {t('tour.start')}
          </button>
          <button type="button" onClick={() => markSeen(id)} className={`${button} shrink-0 !px-3 text-slate`}>
            {t('tour.skip')}
          </button>
        </div>
      )}
      <div ref={card} tabIndex={-1} className={`p-4 outline-none ${opened ? '' : 'hidden md:block'}`}>
        <p className="text-xs font-bold uppercase tracking-wider text-slate/70">{t('tour.step', { n: at + 1, total: steps.length })}</p>
        <span role="status" className="sr-only">
          {said}
        </span>
        <div>
          <p className="mt-1 text-base font-extrabold text-slate">{t(`tour.${id}.${at + 1}.title` as MessageKey)}</p>
          <p className="mt-1 text-sm text-slate">{t(`tour.${id}.${at + 1}.text` as MessageKey)}</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => (last ? markSeen(id) : setAt(at + 1))} className={`${button} bg-sapphire text-white`}>
            {t(last ? 'tour.done' : 'tour.next')}
          </button>
          {at > 0 && (
            <button type="button" onClick={() => setAt(at - 1)} className={`${button} border border-slate/20 bg-white text-slate`}>
              {t('tour.back')}
            </button>
          )}
          {!last && (
            <button type="button" onClick={() => markSeen(id)} className={`${button} ml-auto bg-white text-sapphire underline`}>
              {t('tour.skip')}
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
