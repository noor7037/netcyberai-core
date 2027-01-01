'use client';

import { useId, useState, type ReactNode } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { Icon } from '@/components/visual/Icons';

// The words of a page banner (C235-C): the group, the title, ONE short line,
// and -- when the screen has more to say -- an ⓘ button that opens "About
// this page" under the line. The longer explanation is there for whoever
// wants it, not on screen for everyone, every visit. Text takes the
// banner's white; the panel is white with slate text.
//
// On a phone (C683) there is no banner: the title, a Help button and the one
// primary action in a row, so the work starts at the top. Help opens the same
// short line, the longer explanation and "Show me how". `phoneLine` is for a
// line that is information, not explanation (the date, why a part is off): it
// stays on the screen under the title.
export function BannerTitle({
  eyebrow,
  title,
  subtitle,
  about,
  icon,
  help,
  primary,
  phoneLine,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  about?: ReactNode;
  icon?: ReactNode;
  help?: ReactNode;
  primary?: ReactNode;
  phoneLine?: string;
}) {
  const { t } = useWords();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const phonePanelId = useId();
  // What Help would open beyond the line already on the screen.
  const phoneText = subtitle && subtitle !== phoneLine ? subtitle : undefined;
  const hasHelp = Boolean(phoneText || about || help);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 md:items-start md:justify-between md:gap-4">
      <div className="flex min-w-0 grow items-center gap-2 md:flex-1 md:basis-72 md:items-start md:gap-4">
        {icon && <span className="hidden md:block">{icon}</span>}
        <div className="min-w-0 flex-1">
          {eyebrow && <p className="hidden text-xs font-bold uppercase tracking-wider md:block">{eyebrow}</p>}
          <h1 className="text-xl font-extrabold tracking-tight md:text-3xl">{title}</h1>
          {phoneLine && <p className="text-sm font-medium md:hidden">{phoneLine}</p>}
          {(subtitle || about) && (
            <div className="mt-1 hidden items-start gap-1 md:flex">
              {subtitle && <p className="max-w-prose pt-0.5 text-sm font-medium md:text-base">{subtitle}</p>}
              {about && (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  title={t('page.about')}
                  data-page-about
                  onClick={() => setOpen((o) => !o)}
                  className="-my-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ring-white/40 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Icon name="info" className="h-5 w-5" aria-hidden="true" />
                  <span className="sr-only">{t('page.about')}</span>
                </button>
              )}
            </div>
          )}
          {about && (
            <div className="hidden md:block">
              <div id={panelId} hidden={!open} className="mt-3 max-w-prose rounded-2xl bg-white p-4 text-sm leading-relaxed text-slate shadow-sm">
                {about}
              </div>
            </div>
          )}
        </div>
        {hasHelp && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={phonePanelId}
            data-page-help
            onClick={() => setOpen((o) => !o)}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-md px-2 text-sm font-semibold text-sapphire focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal md:hidden print:hidden"
          >
            <Icon name="support" className="h-4 w-4" aria-hidden="true" />
            {t('page.help')}
          </button>
        )}
      </div>
      {(help || primary) && (
        <div data-banner-actions className={`${primary ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-1 md:rounded-2xl md:bg-white/95 md:p-1 md:shadow-sm md:backdrop-blur`}>
          {help && <span className="hidden md:inline-flex">{help}</span>}
          {primary && <div data-slot="primary">{primary}</div>}
        </div>
      )}
      {hasHelp && (
        <div id={phonePanelId} hidden={!open} data-page-help-panel className="basis-full md:hidden">
          <div className="flex flex-col gap-2 rounded-2xl border border-slate/10 bg-white p-4 text-sm leading-relaxed text-slate">
            {phoneText && <p>{phoneText}</p>}
            {open && about}
            {help && <div className="-ml-2">{help}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
