'use client';

import { useId, useState, type ReactNode } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { Icon } from '@/components/visual/Icons';

// The words of a Control page's compact header (C576): the group, the title, ONE short line, and the ⓘ that opens
// "About this page" under it, like the banner's (BannerTitle) but in the page's own text colour, on the page.
export function ConsoleTitle({ eyebrow, title, subtitle, about }: { eyebrow?: string; title: string; subtitle?: string; about?: ReactNode }) {
  const { t } = useWords();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="min-w-0 flex-1">
      {eyebrow && <p className="text-sm font-semibold text-slate/75">{eyebrow}</p>}
      <h1 className="text-2xl font-extrabold tracking-tight text-slate">{title}</h1>
      {(subtitle || about) && (
        <div className="flex items-start gap-1">
          {subtitle && <p className="max-w-prose pt-1 text-sm text-slate/85">{subtitle}</p>}
          {about && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              title={t('page.about')}
              data-page-about
              onClick={() => setOpen((o) => !o)}
              className="-my-1.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate/80 hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
            >
              <Icon name="info" className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only">{t('page.about')}</span>
            </button>
          )}
        </div>
      )}
      {about && (
        <div id={panelId} hidden={!open} className="mt-2 max-w-prose rounded-xl border border-slate/15 bg-white p-4 text-sm leading-relaxed text-slate">
          {about}
        </div>
      )}
    </div>
  );
}
