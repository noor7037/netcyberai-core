import Link from 'next/link';
import { TONE_FILL, TONE_TEXT, type Tone } from '@/components/control/console/Console';

// Chart parts for the Control patterns (C577): plain SVG and HTML on the server, no chart library. Each one carries its
// own text alternative (a list or a visually hidden table), so a screen reader gets the figures, not a picture. Colour
// is never the only signal: the low group has its own shape and its own words.

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-royal';

export type Column = { id: string; label: string; value: number | null; display?: string; tone?: Tone; href?: string; small?: boolean }; // value null: no data, or hidden as too small when `small`

// Vertical columns, one per label, against a common top: weekdays, bands, months, ratings. A column with no value
// (hidden because the group is too small, or no data) shows a dash and says why in words for assistive technology.
export function Columns({ items, label, max, hiddenText, noDataText }: { items: readonly Column[]; label: string; max?: number; hiddenText: string; noDataText: string }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value ?? 0));
  const anyHidden = items.some((i) => i.value === null && i.small);
  return (
    <div>
      <div className="overflow-x-auto">
        <ol aria-label={label} className="flex min-w-[20rem] items-end gap-2">
          {items.map((c) => {
            const h = c.value === null ? 0 : Math.max(c.value > 0 ? 3 : 0, Math.round((c.value / top) * 100));
            const body = (
              <>
                <span className="text-sm font-bold tabular-nums text-slate">
                  {c.value === null ? (
                    <>
                      <span aria-hidden="true">–</span>
                      <span className="sr-only">{c.small ? hiddenText : noDataText}</span>
                    </>
                  ) : (
                    (c.display ?? c.value.toLocaleString('en-IN'))
                  )}
                </span>
                <span aria-hidden="true" className="flex h-28 w-full items-end rounded-md bg-slate/5">
                  <span className={`block w-full rounded-md ${TONE_FILL[c.tone ?? 'info']}`} style={{ height: `${h}%` }} />
                </span>
                <span className="text-center text-xs font-semibold text-slate/85">{c.label}</span>
              </>
            );
            return (
              <li key={c.id} className="min-w-[2.75rem] flex-1">
                {c.href ? (
                  <Link href={c.href} className={`flex min-h-[44px] flex-col items-center gap-1 rounded-md hover:bg-royal/5 ${FOCUS}`}>
                    {body}
                  </Link>
                ) : (
                  <div className="flex min-h-[44px] flex-col items-center gap-1">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      {anyHidden && <p className="mt-2 text-xs text-slate/80">{hiddenText}</p>}
    </div>
  );
}

export type Dot = { id: string; label: string; x: number; y: number; href?: string };

const W = 420;
const H = 300;
const PAD = { l: 46, r: 14, t: 14, b: 44 };
const floor10 = (v: number) => Math.max(0, Math.floor((v - 5) / 10) * 10);

// A scatter of dots with two lines that make four quadrants. The lower left (under both lines) is the one to act on:
// its dots are squares, its area is tinted, and its members are listed below as links.
export function Scatter({ dots, xLine, yLine, xLabel, yLabel, lowTitle, lowEmpty, label, columns }: { dots: readonly Dot[]; xLine: number; yLine: number; xLabel: string; yLabel: string; lowTitle: string; lowEmpty: string; label: string; columns: readonly [string, string, string] }) {
  const x0 = floor10(Math.min(xLine, ...dots.map((d) => d.x)));
  const y0 = floor10(Math.min(yLine, ...dots.map((d) => d.y)));
  const px = (v: number) => PAD.l + ((Math.min(100, Math.max(x0, v)) - x0) / (100 - x0)) * (W - PAD.l - PAD.r);
  const py = (v: number) => H - PAD.b - ((Math.min(100, Math.max(y0, v)) - y0) / (100 - y0)) * (H - PAD.t - PAD.b);
  const low = dots.filter((d) => d.x < xLine && d.y < yLine).sort((a, b) => a.x + a.y - (b.x + b.y));
  const isLow = new Set(low.map((d) => d.id));
  const ticks = (a: number) => [a, Math.round((a + 100) / 2), 100];
  return (
    <div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="mx-auto h-auto w-full min-w-[22rem] max-w-[34rem]">
          <rect x={PAD.l} y={py(yLine)} width={px(xLine) - PAD.l} height={H - PAD.b - py(yLine)} className="fill-coral/15" />
          <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} className="fill-none stroke-slate/30" />
          <line x1={px(xLine)} x2={px(xLine)} y1={PAD.t} y2={H - PAD.b} className="stroke-slate/50" strokeDasharray="4 3" />
          <line x1={PAD.l} x2={W - PAD.r} y1={py(yLine)} y2={py(yLine)} className="stroke-slate/50" strokeDasharray="4 3" />
          {ticks(x0).map((v) => (
            <text key={`x${v}`} x={px(v)} y={H - PAD.b + 16} textAnchor={v === x0 ? 'start' : 'middle'} className="fill-slate text-[11px]">
              {v}%
            </text>
          ))}
          {ticks(y0).map((v) => (
            <text key={`y${v}`} x={PAD.l - 6} y={py(v) + 4} textAnchor="end" className="fill-slate text-[11px]">
              {v}%
            </text>
          ))}
          <text x={(PAD.l + W - PAD.r) / 2} y={H - 6} textAnchor="middle" className="fill-slate text-xs font-semibold">
            {xLabel}
          </text>
          <text transform={`translate(12 ${(PAD.t + H - PAD.b) / 2}) rotate(-90)`} textAnchor="middle" className="fill-slate text-xs font-semibold">
            {yLabel}
          </text>
          {dots.map((d) => {
            const cx = px(d.x);
            const cy = py(d.y);
            const mark = isLow.has(d.id) ? <rect x={cx - 6} y={cy - 6} width={12} height={12} className="fill-coral-deep stroke-white" /> : <circle cx={cx} cy={cy} r={6} className="fill-royal stroke-white" />;
            const hit = <circle cx={cx} cy={cy} r={14} className="fill-transparent" />;
            return d.href ? (
              <Link key={d.id} href={d.href} aria-label={d.label} className="outline-none focus-visible:[&_circle]:stroke-royal">
                <title>{d.label}</title>
                {hit}
                {mark}
              </Link>
            ) : (
              <g key={d.id}>
                <title>{d.label}</title>
                {mark}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{columns[0]}</th>
            <th scope="col">{columns[1]}</th>
            <th scope="col">{columns[2]}</th>
          </tr>
        </thead>
        <tbody>
          {dots.map((d) => (
            <tr key={d.id}>
              <th scope="row">{d.label}</th>
              <td>{d.x}%</td>
              <td>{d.y}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <h3 className={`mt-3 text-sm font-bold ${TONE_TEXT.fault}`}>{lowTitle}</h3>
      {low.length === 0 ? (
        <p className="text-sm text-slate/85">{lowEmpty}</p>
      ) : (
        <ul className="mt-1 grid gap-x-4 sm:grid-cols-2">
          {low.map((d) => (
            <li key={d.id}>
              {d.href ? (
                <Link href={d.href} className={`flex min-h-[44px] items-center gap-2 rounded-md px-1 text-sm font-semibold text-royal underline hover:bg-royal/5 ${FOCUS}`}>
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 bg-coral-deep" />
                  {d.label}
                </Link>
              ) : (
                <span className="flex min-h-[44px] items-center gap-2 px-1 text-sm font-semibold text-slate">
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 bg-coral-deep" />
                  {d.label}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
