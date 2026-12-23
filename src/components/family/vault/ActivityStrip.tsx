import { fill, type Words } from '@/lib/family/fill';
import { sameInkOnBothSides } from '@/lib/family/day-text';

// The last seven days, one column each: the questions asked that day as a bar, with the weekday under it.
export function ActivityStrip({ w, lang, days }: { w: Words; lang: string; days: { key: string; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const loc = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const when = (key: string, opts: Intl.DateTimeFormatOptions) => sameInkOnBothSides(new Date(`${key}T12:00:00Z`).toLocaleDateString(loc, { ...opts, timeZone: 'UTC' }));
  return (
    <div className="flex flex-col" data-vault-strip>
      <h2 className="mb-2 text-sm font-extrabold text-slate">{w['fam.vault.last7']}</h2>
      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => (
          <div key={d.key} role="img" aria-label={fill(w['fam.vault.dayLabel'], { date: when(d.key, { day: 'numeric', month: 'short' }), count: d.count })} className="flex flex-col items-center gap-1">
            <span aria-hidden="true" className="text-xs font-bold text-slate tabular-nums">{d.count}</span>
            <span aria-hidden="true" className="flex h-14 w-full items-end rounded-lg bg-slate/5">
              <span className={`block w-full rounded-lg ${d.count > 0 ? 'bg-slate' : 'bg-slate/15'}`} style={{ height: d.count > 0 ? `${Math.max(12, Math.round((d.count / max) * 100))}%` : '4px' }} />
            </span>
            <span aria-hidden="true" className="text-xs font-semibold text-slate/80">{when(d.key, { weekday: 'short' })}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
