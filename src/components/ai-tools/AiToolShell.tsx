'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';

// The one pattern of the school's AI tools (C578): a one-line header (what the tool does and what it reads), a short
// strip of real counts, then tabs carried in the address (?tab=) with the decision list first. Each tool hands in its
// own parts; nothing here reads data, decides, sends or changes who sees what.
export type AiStat = { id: string; label: string; value: ReactNode; tab?: string; attention?: boolean; note?: string };
export type AiTab = { id: string; label: string; count?: number; content: ReactNode };

const TAB_BASE = 'inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

// The tab named in the address (?tab=), kept in the address as it changes (the address is rewritten in place, other
// parts of it kept, and the page does not scroll). The first tab is the one with no ?tab=.
function useAiTab(first: string): [string | null, (next: string) => void] {
  const params = useSearchParams();
  const fromUrl = params?.get('tab') ?? null;
  const [tab, setTab] = useState<string | null>(fromUrl);
  useEffect(() => setTab(fromUrl), [fromUrl]);
  // Another part of the same tool opened a tab (a button in a panel): follow it.
  useEffect(() => {
    const follow = (e: Event) => setTab((e as CustomEvent<string | null>).detail);
    window.addEventListener('ai-tab', follow);
    return () => window.removeEventListener('ai-tab', follow);
  }, []);
  const open = useCallback(
    (next: string) => {
      setTab(next);
      const url = new URL(window.location.href);
      if (next === first) url.searchParams.delete('tab');
      else url.searchParams.set('tab', next);
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
      window.dispatchEvent(new CustomEvent('ai-tab', { detail: next }));
    },
    [first],
  );
  return [tab, open];
}

// Opens a tab of the tool by its id from outside the shell (a button in a tab's own words).
export function useOpenAiTab(first: string) {
  return useAiTab(first)[1];
}

export function AiToolShell({ id, line, label, stats = [], tabs, aside }: { id: string; line: string; label: string; stats?: AiStat[]; tabs: AiTab[]; aside?: ReactNode }) {
  const [asked, open] = useAiTab(tabs[0]?.id ?? '');
  const active = tabs.find((x) => x.id === asked) ?? tabs[0];
  const row = useRef<HTMLDivElement | null>(null);
  // A tab named in the address can sit past the edge of the scrolling row on a phone: only the row moves.
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el && row.current) row.current.scrollLeft = Math.max(0, el.offsetLeft - 16);
  }, [active?.id]);
  const move = (e: React.KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    open(next.id);
    requestAnimationFrame(() => document.getElementById(`${id}-tab-${next.id}`)?.focus());
  };
  return (
    <div data-ai-tool={id} className="flex min-w-0 flex-col gap-4 text-sm text-slate">
      <p data-ai-line className="max-w-3xl rounded-xl bg-sapphire/5 px-4 py-3 font-medium text-slate">{line}</p>
      {stats.length > 0 && (
        <ul data-ai-strip className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map((s) => {
            const inner = (
              <>
                <span className={`text-2xl font-extrabold tabular-nums ${s.attention ? 'text-red-800' : 'text-slate'}`}>{s.value}</span>
                <span className="text-sm font-medium text-slate/80">{s.label}</span>
                {s.note && <span className="text-xs text-slate/70">{s.note}</span>}
              </>
            );
            const cls = 'flex h-full min-h-[44px] min-w-0 flex-col gap-0.5 rounded-xl border border-slate/10 bg-white p-3 text-left shadow-sm';
            return (
              <li key={s.id} data-ai-stat={s.id}>
                {s.tab ? (
                  <button type="button" onClick={() => open(s.tab!)} className={`${cls} w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal`}>
                    {inner}
                  </button>
                ) : (
                  <div className={cls}>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {tabs.length > 1 && (
        <div ref={row} role="tablist" aria-label={label} data-ai-tabs className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((x, i) => {
            const on = x.id === active.id;
            return (
              <button
                key={x.id}
                id={`${id}-tab-${x.id}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={`${id}-panel-${x.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => open(x.id)}
                onKeyDown={(e) => move(e, i)}
                className={`${TAB_BASE} ${on ? 'border-sapphire bg-sapphire text-white' : 'border-slate/20 bg-white text-slate'}`}
              >
                {x.label}
                {typeof x.count === 'number' && x.count > 0 && <span className={`rounded-full px-2 text-xs font-bold ${on ? 'bg-white/20 text-white' : 'bg-slate/10 text-slate'}`}>{x.count}</span>}
              </button>
            );
          })}
        </div>
      )}
      <div className={aside ? 'grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : 'min-w-0'}>
        <div className="min-w-0">
          {tabs.map((x) => (
            <div
              key={x.id}
              id={`${id}-panel-${x.id}`}
              role={tabs.length > 1 ? 'tabpanel' : undefined}
              aria-labelledby={tabs.length > 1 ? `${id}-tab-${x.id}` : undefined}
              hidden={x.id !== active.id}
              data-ai-panel={x.id}
              className={`min-w-0 flex-col gap-4 ${x.id === active.id ? 'flex' : 'hidden'}`}
            >
              {x.content}
            </div>
          ))}
        </div>
        {aside && <div className="flex min-w-0 flex-col gap-4">{aside}</div>}
      </div>
    </div>
  );
}

// "Off / waiting for data": says what is missing and the one step that turns it on.
export function AiToolEmpty({ title, step, action }: { title: string; step: string; action?: ReactNode }) {
  return (
    <div data-ai-empty className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-slate/20 bg-white p-4">
      <p className="text-base font-bold">{title}</p>
      <p className="max-w-prose">{step}</p>
      {action}
    </div>
  );
}
