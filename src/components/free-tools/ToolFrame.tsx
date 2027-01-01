'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/visual/Icons';

// The one frame every free tool sits in: the boxes on the left, the finished page on the right. On a phone the boxes
// come first and a bar at the foot of the screen opens the page, so the preview never covers a box being filled.

export const inputCls =
  'min-h-[44px] w-full rounded-md border border-slate/25 bg-white px-3 text-base text-slate placeholder:text-slate/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapphire';
export const panelCls = 'flex min-w-0 flex-col gap-5 rounded-2xl border border-slate/10 bg-white p-4 sm:p-5';
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

// What the page knows about the tool, for the one quiet line shown after a download.
const NextContext = createContext<{ href: string; cta: string } | null>(null);
export function ToolNext({ href, cta, children }: { href: string; cta: string; children: ReactNode }) {
  return <NextContext.Provider value={{ href, cta }}>{children}</NextContext.Provider>;
}

// After a download, and only then: what to do next, and where the school could go from here.
export function AfterDownload({ show, children }: { show: boolean; children?: ReactNode }) {
  const next = useContext(NextContext);
  if (!show) return null;
  return (
    <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate/80 print:hidden">
      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-text">
        <Icon name="check" className="h-4 w-4" /> Your file is ready.
      </span>
      {children}
      {next && (
        <Link href={next.href} className={`inline-flex min-h-[44px] items-center rounded-md font-semibold text-royal-deep underline underline-offset-4 ${focus}`}>
          {next.cta}
        </Link>
      )}
    </p>
  );
}

// Boxes that are not needed for the first result, closed, with how many there are.
export function MoreDetails({ count, label = 'More details', open, onToggle, children }: { count?: number; label?: string; open?: boolean; onToggle?: (open: boolean) => void; children: ReactNode }) {
  return (
    <details className="group rounded-xl border border-slate/15 bg-off-white" open={open} onToggle={(e) => onToggle?.(e.currentTarget.open)}>
      <summary className={`flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 text-sm font-bold text-slate [&::-webkit-details-marker]:hidden ${focus}`}>
        <span>
          {label}
          {count ? <span className="font-medium text-slate/70"> ({count})</span> : null}
        </span>
        <Icon name="chevronDown" className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="flex flex-col gap-5 border-t border-slate/10 p-4">{children}</div>
    </details>
  );
}

export function ExampleNote({ children = 'This is an example. It changes to yours as you type.' }: { children?: ReactNode }) {
  return (
    <p className="inline-flex w-fit items-center gap-2 rounded-full border border-slate/15 bg-white py-1 pl-1 pr-3 text-sm text-slate">
      <span className="rounded-full bg-sapphire px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-white">Example</span>
      {children}
    </p>
  );
}

export function ToolFrame({
  children,
  preview,
  previewLabel,
  thumb,
  primary,
  wide = false,
}: {
  children: ReactNode; // the boxes
  preview: ReactNode;
  previewLabel: string;
  thumb?: ReactNode; // a small picture of the page for the phone bar
  primary?: ReactNode; // the main button, for the phone bar
  wide?: boolean; // tools whose boxes are a table
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const opener = openRef.current;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    // A phone turned or widened to the two-column screen needs no overlay.
    const wideScreen = window.matchMedia('(min-width: 1024px)');
    const onWide = () => wideScreen.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    wideScreen.addEventListener('change', onWide);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      wideScreen.removeEventListener('change', onWide);
      document.body.style.overflow = '';
      opener?.focus();
    };
  }, [open]);

  return (
    <div className={`grid grid-cols-1 items-start gap-6 ${wide ? 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]' : 'lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]'} xl:gap-10`}>
      <div className="flex min-w-0 flex-col gap-4 print:hidden">{children}</div>
      <section
        aria-label={previewLabel}
        {...(open ? { role: 'dialog', 'aria-modal': true } : {})}
        className={
          open
            ? 'fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-off-white p-3'
            : 'nca-scroll hidden min-w-0 lg:sticky lg:top-20 lg:block lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-2 lg:pr-1'
        }
      >
        {open && (
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} className={`sticky top-0 z-10 mb-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md border border-slate/20 bg-white text-sm font-bold text-slate shadow-sm ${focus}`}>
            Back to the boxes
          </button>
        )}
        {preview}
      </section>
      <div className="sticky bottom-0 z-30 -mx-4 flex items-center gap-3 border-t border-slate/15 bg-white px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(6,18,51,0.08)] lg:hidden print:hidden">
        <button ref={openRef} type="button" onClick={() => setOpen(true)} className={`flex min-h-[48px] shrink-0 items-center gap-2 rounded-md border border-slate/20 bg-white px-3 text-sm font-bold text-slate ${focus}`}>
          {thumb ?? <Icon name="reports" className="h-5 w-5" />} See it
        </button>
        <div className="min-w-0 flex-1 [&>button]:w-full">{primary}</div>
      </div>
    </div>
  );
}
