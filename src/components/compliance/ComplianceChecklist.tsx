import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { t, type Lang, type MessageKey } from '@/lib/i18n';
import type { ChecklistArea, ChecklistRow } from '@/lib/compliance/checklist';

// The compliance checklist (C578): requirements grouped by area, each with its state from the school's records, its date
// and the one action. Server-rendered from rows the page read in the school's own context.
const AREAS: ChecklistArea[] = ['staff', 'public', 'fees', 'quality'];
const BADGE = { ok: 'success', attn: 'warning', unknown: 'neutral' } as const;

export function ComplianceChecklist({ lang, rows, deskAvailable }: { lang: Lang; rows: ChecklistRow[]; deskAvailable: boolean }) {
  const when = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' });
  const attn = rows.filter((r) => r.state === 'attn').length;
  return (
    <div lang={lang} data-compliance-checklist className="flex flex-col gap-4">
      <p role="status" className={`rounded-xl px-3 py-3 text-sm font-bold text-slate ${attn > 0 ? 'bg-tangerine/10' : 'bg-emerald/10'}`}>
        {rows.length === 0 ? t(lang, 'c578h.cl.empty') : attn > 0 ? t(lang, 'c578h.cl.attn', { count: attn }) : t(lang, 'c578h.cl.allOk')}
      </p>
      {!deskAvailable && <p data-checklist-nodesk className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(lang, 'c578h.cl.noDesk')}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {AREAS.map((area) => {
          const list = rows.filter((r) => r.area === area);
          if (list.length === 0) return null;
          return (
            <section key={area} aria-labelledby={`cl-${area}`} className="flex flex-col gap-2 rounded-2xl border border-slate/10 bg-white p-4">
              <h2 id={`cl-${area}`} className="text-base font-bold text-slate">{t(lang, `c578h.cl.area.${area}` as MessageKey)}</h2>
              <ul className="flex flex-col gap-2">
                {list.map((r) => (
                  <li key={r.id} data-checklist-row={r.id} data-state={r.state} className="flex flex-col gap-2 rounded-md border border-slate/10 p-3 text-sm text-slate">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">{t(lang, r.title)}</span>
                      <Badge variant={BADGE[r.state]}>{t(lang, `c578h.cl.state.${r.state}` as MessageKey)}</Badge>
                    </span>
                    <span>{t(lang, r.detail.key, r.detail.params)}</span>
                    {r.due && <span className="font-semibold">{t(lang, 'c578h.cl.due', { date: when.format(new Date(`${r.due}T00:00:00+05:30`)) })}</span>}
                    <Link href={r.href} className="inline-flex min-h-[44px] items-center self-start rounded-md border border-slate/20 px-4 font-semibold text-slate hover:bg-slate/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
                      {t(lang, r.action)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
