import Link from 'next/link';
import type { ReactNode } from 'react';

// The Control console's parts (docs/43, C576): one look for every Control area, made of joined panels instead of a
// stack of cards. Tabs are links (?tab=…), so every view has its own address, opens on the server, and a person (or the
// screenshot harness) can go straight to it. Colour says something: coral is a fault, gold needs setup or watching,
// emerald is on track, grape is AI, royal is information. Every number that has more behind it is a link to it.

export type Tone = 'fault' | 'watch' | 'ok' | 'ai' | 'info' | 'off';

// Text, fill and line classes per tone; text colours are the AA-safe "deep" or "text" variants, which turn to tints in dark mode.
export const TONE_TEXT: Record<Tone, string> = { fault: 'text-coral-deep', watch: 'text-gold-deep', ok: 'text-emerald-text', ai: 'text-grape-deep', info: 'text-royal', off: 'text-slate/80' };
export const TONE_FILL: Record<Tone, string> = { fault: 'bg-coral', watch: 'bg-gold', ok: 'bg-emerald', ai: 'bg-grape', info: 'bg-royal', off: 'bg-slate/40' };
export const TONE_SOFT: Record<Tone, string> = { fault: 'bg-coral/15', watch: 'bg-gold/20', ok: 'bg-emerald/15', ai: 'bg-grape/15', info: 'bg-royal/10', off: 'bg-slate/10' };
const TONE_LINE: Record<Tone, string> = { fault: 'shadow-[inset_0_3px_0_theme(colors.coral.DEFAULT)]', watch: 'shadow-[inset_0_3px_0_theme(colors.gold.DEFAULT)]', ok: 'shadow-[inset_0_3px_0_theme(colors.emerald.DEFAULT)]', ai: 'shadow-[inset_0_3px_0_theme(colors.grape.DEFAULT)]', info: 'shadow-[inset_0_3px_0_theme(colors.royal.DEFAULT)]', off: '' };
const TONE_EDGE: Record<Tone, string> = { fault: 'shadow-[inset_4px_0_0_theme(colors.coral.DEFAULT)]', watch: 'shadow-[inset_4px_0_0_theme(colors.gold.DEFAULT)]', ok: 'shadow-[inset_4px_0_0_theme(colors.emerald.DEFAULT)]', ai: 'shadow-[inset_4px_0_0_theme(colors.grape.DEFAULT)]', info: 'shadow-[inset_4px_0_0_theme(colors.royal.DEFAULT)]', off: '' };
const TONE_STROKE: Record<Tone, string> = { fault: 'stroke-coral', watch: 'stroke-gold', ok: 'stroke-emerald', ai: 'stroke-grape', info: 'stroke-royal', off: 'stroke-slate/40' };
const TONE_AREA: Record<Tone, string> = { fault: 'fill-coral/10', watch: 'fill-gold/15', ok: 'fill-emerald/10', ai: 'fill-grape/10', info: 'fill-royal/10', off: 'fill-slate/5' };

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-royal';
const HIT = `hover:bg-royal/5 ${FOCUS}`;

// The tab to show: the one the address names, if it is one of this page's, else the first.
export function pickTab<T extends string>(asked: string | string[] | undefined, ids: readonly T[]): T {
  const a = Array.isArray(asked) ? asked[0] : asked;
  return (ids as readonly string[]).includes(a ?? '') ? (a as T) : ids[0];
}

export type ConsoleTab = { id: string; label: string; count?: number; tone?: Tone };

// A row of tabs under the page header. Links, not buttons: each view has its own address.
export function ConsoleTabs({ tabs, active, base, label, keep }: { tabs: readonly ConsoleTab[]; active: string; base: string; label: string; keep?: Record<string, string> }) {
  return (
    <nav aria-label={label} data-console-tabs className="-mx-1 overflow-x-auto border-b border-slate/15">
      <ul className="flex min-w-max gap-1 px-1">
        {tabs.map((tab, i) => {
          const on = tab.id === active;
          const query = new URLSearchParams({ ...(keep ?? {}), ...(i === 0 ? {} : { tab: tab.id }) }).toString();
          return (
            <li key={tab.id}>
              <Link
                href={query ? `${base}?${query}` : base}
                aria-current={on ? 'page' : undefined}
                data-console-tab={tab.id}
                className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap px-4 text-sm font-bold ${on ? 'text-slate shadow-[inset_0_-3px_0_theme(colors.royal.DEFAULT)]' : 'text-slate/75 hover:text-slate'} ${FOCUS}`}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className={`rounded-full px-2 text-xs font-bold tabular-nums ${tab.tone ? `${TONE_SOFT[tab.tone]} ${TONE_TEXT[tab.tone]}` : 'bg-slate/10 text-slate'}`}>{tab.count}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// A panel: one bordered surface with a header row (title, a short line on the right, optional actions).
export function Panel({ title, meta, actions, children, id, flush = false, className = '' }: { title: ReactNode; meta?: ReactNode; actions?: ReactNode; children: ReactNode; id?: string; flush?: boolean; className?: string }) {
  return (
    <section aria-labelledby={id} className={`min-w-0 overflow-hidden rounded-xl border border-slate/15 bg-white ${className}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate/10 px-4 py-3">
        <h2 id={id} className="flex-1 text-base font-bold text-slate">
          {title}
        </h2>
        {meta && <span className="text-sm text-slate/80">{meta}</span>}
        {actions}
      </div>
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  );
}

// A small trend line with no axes: the shape of the last weeks, beside a number.
export function Sparkline({ values, tone = 'info', className = 'h-7 w-full' }: { values: readonly number[]; tone?: Tone; className?: string }) {
  if (values.length < 2) return null;
  const w = 96;
  const h = 40;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => `${((i * w) / (values.length - 1)).toFixed(1)} ${(h - 4 - ((v - min) / range) * (h - 10)).toFixed(1)}`);
  const line = 'M' + pts.join(' L');
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={className}>
      <path d={`${line} L${w} ${h} L0 ${h}Z`} className={TONE_AREA[tone]} />
      <path d={line} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" className={TONE_STROKE[tone]} />
    </svg>
  );
}

export type Stat = { id: string; label: string; value: string; note?: string; delta?: string; deltaTone?: Tone; tone?: Tone; href?: string; trend?: readonly number[] };

// The measures that matter, side by side in one joined strip. Each one with more behind it is a link.
export function StatStrip({ stats, label, min = 170 }: { stats: readonly Stat[]; label: string; min?: number }) {
  return (
    <section aria-label={label} data-stat-strip className="grid overflow-hidden rounded-xl border border-slate/15 bg-white" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))` }}>
      {stats.map((s) => {
        const body = (
          <>
            <span className="text-sm text-slate/80">{s.label}</span>
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-2xl font-extrabold tabular-nums text-slate">{s.value}</span>
              {s.delta && <span className={`text-xs font-bold tabular-nums ${TONE_TEXT[s.deltaTone ?? 'off']}`}>{s.delta}</span>}
            </span>
            {s.trend && s.trend.length > 1 && <Sparkline values={s.trend} tone={s.tone ?? 'info'} />}
            {s.note && <span className="text-xs text-slate/80">{s.note}</span>}
          </>
        );
        const cls = `flex min-h-[44px] flex-col gap-1 border-b border-r border-slate/10 px-4 py-3 ${s.tone ? TONE_LINE[s.tone] : ''}`;
        return s.href ? (
          <Link key={s.id} href={s.href} data-stat={s.id} className={`${cls} ${HIT}`}>
            {body}
          </Link>
        ) : (
          <div key={s.id} data-stat={s.id} className={cls}>
            {body}
          </div>
        );
      })}
    </section>
  );
}

export type Decision = { id: string; title: string; why: string; area: string; tone: Tone; href: string; action: string };

// What to decide, most important first: one row each, with the reason and where to act.
export function DecisionList({ items, empty }: { items: readonly Decision[]; empty: string }) {
  if (items.length === 0) return <p className="px-4 py-6 text-sm text-slate">{empty}</p>;
  return (
    <ol data-decisions className="divide-y divide-slate/10">
      {items.map((d, i) => (
        <li key={d.id}>
          <Link href={d.href} data-decision={d.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 ${TONE_EDGE[d.tone]} ${HIT}`}>
            <span className="w-6 shrink-0 text-sm font-extrabold tabular-nums text-slate/70">{i + 1}</span>
            <span className="min-w-0 flex-[1_1_20rem]">
              <span className="block font-semibold text-slate">{d.title}</span>
              <span className="block text-sm text-slate/80">{d.why}</span>
            </span>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${TONE_SOFT[d.tone]} ${TONE_TEXT[d.tone]}`}>{d.area}</span>
            <span className="shrink-0 text-sm font-bold text-royal underline sm:min-w-[9rem] sm:text-right">{d.action}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export type Bar = { id: string; label: string; value: number; display?: string; note?: string; tone?: Tone; href?: string };

// Horizontal bars against the largest (a funnel when the rows are steps). Each row can be a link.
export function BarList({ bars, of }: { bars: readonly Bar[]; of?: number }) {
  const top = of ?? Math.max(1, ...bars.map((b) => b.value));
  return (
    <ul className="flex flex-col gap-2">
      {bars.map((b) => {
        const body = (
          <>
            <span className="flex w-full justify-between gap-3 text-sm">
              <span className="text-slate">{b.label}</span>
              <span className="font-bold tabular-nums text-slate">
                {b.display ?? b.value.toLocaleString('en-IN')} {b.note && <span className="font-semibold text-slate/75">{b.note}</span>}
              </span>
            </span>
            <span className="block h-3 w-full rounded-full bg-slate/10">
              <span className={`block h-3 rounded-full ${TONE_FILL[b.tone ?? 'info']}`} style={{ width: `${Math.max(b.value > 0 ? 2 : 0, Math.round((b.value / top) * 100))}%` }} />
            </span>
          </>
        );
        return (
          <li key={b.id}>
            {b.href ? (
              <Link href={b.href} className={`flex min-h-[44px] flex-col justify-center gap-1 rounded-md px-1 ${HIT}`}>
                {body}
              </Link>
            ) : (
              <div className="flex min-h-[44px] flex-col justify-center gap-1 px-1">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export type HeatCell = { value: number | null; change?: number | null; href?: string; label: string };

// A grid of percentages, coloured by band: under `low` is a fault, under `high` is to watch, the rest on track.
export function Heatmap({ rows, cols, cells, low = 50, high = 70, empty }: { rows: readonly string[]; cols: readonly string[]; cells: readonly (readonly HeatCell[])[]; low?: number; high?: number; empty: string }) {
  if (rows.length === 0 || cols.length === 0) return <p className="text-sm text-slate">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[32rem] border-separate border-spacing-1 text-sm">
        <thead>
          <tr>
            <th className="w-24" />
            {cols.map((c) => (
              <th key={c} scope="col" className="px-1 text-center text-xs font-bold text-slate/80">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r}>
              <th scope="row" className="pr-2 text-left font-bold text-slate">
                {r}
              </th>
              {cols.map((c, j) => {
                const cell = cells[i]?.[j];
                const v = cell?.value ?? null;
                const tone: Tone = v === null ? 'off' : v < low ? 'fault' : v < high ? 'watch' : 'ok';
                const fill = v === null ? 'bg-slate/5 text-slate/70' : tone === 'fault' ? 'bg-coral-deep text-white' : tone === 'watch' ? 'bg-gold text-gold-text' : 'bg-emerald-text text-white';
                const inner = (
                  <>
                    <span className="block font-extrabold tabular-nums">{v === null ? '–' : `${v}%`}</span>
                    {cell?.change !== undefined && cell.change !== null && <span className="block text-[11px] font-semibold tabular-nums">{cell.change > 0 ? `+${cell.change}` : cell.change}</span>}
                  </>
                );
                return (
                  <td key={c} className="p-0">
                    {cell?.href && v !== null ? (
                      <Link href={cell.href} aria-label={cell.label} className={`flex min-h-[44px] flex-col items-center justify-center rounded-md ${fill} hover:opacity-90 ${FOCUS}`}>
                        {inner}
                      </Link>
                    ) : (
                      <span aria-label={cell?.label} className={`flex min-h-[44px] flex-col items-center justify-center rounded-md ${fill}`}>
                        {inner}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// A status chip: the word carries the meaning; the colour repeats it.
export function StatusChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold ${TONE_SOFT[tone]} ${TONE_TEXT[tone]}`}>{children}</span>;
}

export type Tile = { id: string; name: string; state: string; tone: Tone; line: string; href?: string };

// Services or parts side by side, each with its state; one joined grid, each a link to where it is managed.
export function TileGrid({ tiles, label, min = 160 }: { tiles: readonly Tile[]; label: string; min?: number }) {
  return (
    <ul aria-label={label} className="grid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))` }}>
      {tiles.map((s) => {
        const body = (
          <>
            <span className="flex items-center gap-2 text-sm font-semibold text-slate">
              <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${TONE_FILL[s.tone]}`} />
              {s.name}
            </span>
            <StatusChip tone={s.tone}>{s.state}</StatusChip>
            <span className="text-sm text-slate/80">{s.line}</span>
          </>
        );
        const cls = 'flex h-full min-h-[44px] flex-col items-start gap-1 border-b border-r border-slate/10 px-4 py-3';
        return (
          <li key={s.id} data-tile={s.id}>
            {s.href ? (
              <Link href={s.href} className={`${cls} ${HIT}`}>
                {body}
              </Link>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
