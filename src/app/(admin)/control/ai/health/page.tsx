import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { StatStrip, type Stat } from '@/components/control/console/Console';
import { CARD, INNER, NUM } from '@/components/control/ai/shared';
import { loadTutorHealth, WINDOWS, type DayHealth, type Spread, type TutorHealth, type WindowHealth } from '@/lib/ai/tutor-health';
import { canAccessControl } from '@/lib/auth/guards';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { t, type Lang, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// Control → AI → Tutor health: the tutor over the last 7 and 30 days, from what is already stored (src/lib/ai/tutor-health.ts
// lists each table and what is not stored). Server-rendered, no client script. Platform staff only: the Control layout
// refuses everyone else, this page refuses them again, and it reads only after the authenticator's step (aal2), as the
// Quality Lab does.

export const dynamic = 'force-dynamic';

// A figure with nothing stored behind it.
const dash = (_lang: Lang) => '–';
const secs = (lang: Lang, ms: number) => t(lang, 'control.ai.health.sec', { value: (Math.round(ms / 100) / 10).toFixed(1) });
const usd = (lang: Lang, v: number | null) => (v === null ? dash(lang) : v.toFixed(2));
const spreadText = (lang: Lang, s: Spread | null) => (s ? t(lang, 'control.ai.health.spread', { p50: secs(lang, s.p50), p95: secs(lang, s.p95), n: s.n }) : dash(lang));
const middle = (lang: Lang, s: Spread | null) => (s ? secs(lang, s.p50) : dash(lang));
const count = (lang: Lang, v: number | null) => (v === null ? dash(lang) : v.toLocaleString('en-IN'));

function windowStats(lang: Lang, w: WindowHealth): Stat[] {
  const k = (key: string) => t(lang, `control.ai.health.stat.${key}` as MessageKey);
  return [
    { id: 'answers', label: k('answers'), value: count(lang, w.answers) },
    { id: 'turns', label: k('textTurns'), value: count(lang, w.textTurns) },
    { id: 'failed', label: k('failed'), value: count(lang, w.failed), tone: w.failed > 0 ? 'watch' : undefined },
    { id: 'cut', label: k('cut'), value: count(lang, w.cut), tone: w.cut > 0 ? 'watch' : undefined },
    { id: 'cap', label: k('cap'), value: count(lang, w.capRefusals) },
    { id: 'first', label: k('firstWord'), value: middle(lang, w.firstText), note: w.firstText ? spreadText(lang, w.firstText) : undefined },
    { id: 'whole', label: k('whole'), value: middle(lang, w.whole), note: w.whole ? spreadText(lang, w.whole) : undefined },
    { id: 'cost', label: k('cost'), value: w.costUsd === null ? dash(lang) : `US$${w.costUsd.toFixed(2)}`, note: w.unpriced > 0 ? t(lang, 'control.ai.health.stat.unpriced', { count: w.unpriced }) : undefined },
    { id: 'checked', label: k('checked'), value: count(lang, w.checked) },
    { id: 'flagged', label: k('flagged'), value: count(lang, w.flagged), tone: w.flagged > 0 ? 'watch' : undefined },
  ];
}

function DailyTable({ days, lang }: { days: DayHealth[]; lang: Lang }) {
  const th = 'whitespace-nowrap px-3 py-2 text-left text-xs font-bold text-slate';
  const td = `whitespace-nowrap px-3 py-2 text-sm ${NUM}`;
  const heads = ['day', 'answers', 'turns', 'failed', 'cut', 'first', 'whole', 'cost'] as const;
  return (
    <div role="region" aria-label={t(lang, 'control.ai.health.daily.aria')} tabIndex={0} className="overflow-x-auto rounded-xl border border-slate/10">
      <table data-health-daily className="min-w-full border-collapse">
        <thead className="bg-slate/5">
          <tr>
            {heads.map((h) => (
              <th key={h} scope="col" className={th}>
                {t(lang, `control.ai.health.col.${h}` as MessageKey)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day} data-health-day={d.day} className="border-t border-slate/10">
              <th scope="row" className={`${td} text-left font-semibold`}>{d.day}</th>
              <td className={td}>{count(lang, d.answers)}</td>
              <td className={td}>{count(lang, d.textTurns)}</td>
              <td className={td}>{count(lang, d.failed)}</td>
              <td className={td}>{count(lang, d.cut)}</td>
              <td className={td}>{middle(lang, d.firstText)}</td>
              <td className={td}>{middle(lang, d.whole)}</td>
              <td className={td}>{usd(lang, d.costUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PaidCard({ paid, lang }: { paid: TutorHealth['paid']; lang: Lang }) {
  const tt = (key: string, params?: Record<string, string | number>) => t(lang, `control.ai.health.${key}` as MessageKey, params);
  const used = paid.limitUsd ? Math.min(100, Math.round((paid.spentUsd / paid.limitUsd) * 100)) : 0;
  return (
    <section data-health-paid className={CARD}>
      <h2 className="text-lg font-bold">{tt('paid.title')}</h2>
      <p>{tt('paid.lead', { month: paid.month })}</p>
      {paid.limitUsd === null ? (
        <p data-health-paid-off className="rounded-md bg-slate/5 p-3">{tt('paid.off')}</p>
      ) : (
        <>
          <p data-health-paid-line className={`font-semibold ${NUM}`}>{tt('paid.line', { spent: paid.spentUsd.toFixed(2), limit: paid.limitUsd.toFixed(2), held: paid.heldUsd.toFixed(2) })}</p>
          <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={used} aria-label={tt('paid.title')} className="h-3 w-full overflow-hidden rounded-full bg-slate/10">
            <div className="h-full bg-sapphire" style={{ width: `${used}%` }} />
          </div>
        </>
      )}
      <p className="text-sm">{tt('paid.pooled')}</p>
      <h3 className="font-bold">{tt('paid.customers', { count: paid.customers.length })}</h3>
      {paid.customers.length === 0 ? (
        <p>{tt('paid.noCustomers')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {paid.customers.map((c, i) => (
            <li key={i} className="rounded-md border border-slate/15 px-3 py-1 text-sm">{c.label ?? c.kind}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function TutorHealthPage() {
  const session = await getServerSession();
  if (!canAccessControl(session)) redirect('/login');
  const { lang } = getLang(session?.sub ?? '');
  const strong = session?.aal === 'aal2';
  const tt = (key: string, params?: Record<string, string | number>) => t(lang, `control.ai.health.${key}` as MessageKey, params);
  const data = session && strong ? await withTenantContext(session, (db) => loadTutorHealth(db)) : null;
  const anyUse = data ? data.days.some((d) => d.answers + d.failed + d.cut > 0 || (d.textTurns ?? 0) > 0) : false;
  return (
    <ModulePage
      title={tt('title')}
      purpose={tt('purpose')}
      about={tt('about')}
      {...controlHeader('/control/ai', lang)}
      headerLang={lang}
      more={
        <Link href="/control/ai" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sapphire underline">
          {tt('backToAi')}
        </Link>
      }
      notice={!strong ? <p data-health-need-aal2 className="rounded-md border border-slate/20 bg-off-white px-3 py-2 text-sm font-semibold text-slate">{tt('needAal2')}</p> : undefined}
    >
      {data && (
        <div className="flex flex-col gap-4">
          {!anyUse && <p data-health-empty className="rounded-md bg-slate/5 p-3">{tt('daily.empty')}</p>}
          {WINDOWS.map((w) => (
            <div key={w} data-health-window={w} className="flex flex-col gap-2">
              <h2 className="text-lg font-bold">{tt('window', { days: w })}</h2>
              <StatStrip stats={windowStats(lang, data.windows[w])} label={tt('window.aria', { days: w })} />
            </div>
          ))}
          <section data-health-daily-section className={CARD}>
            <h2 className="text-lg font-bold">{tt('daily.title')}</h2>
            <p>{tt('daily.lead')}</p>
            <DailyTable days={data.days} lang={lang} />
          </section>
          <PaidCard paid={data.paid} lang={lang} />
          <section data-health-unmet className={CARD}>
            <h2 className="text-lg font-bold">{tt('unmet.title')}</h2>
            <p>{tt('unmet.lead')}</p>
            <div className="grid gap-3 md:grid-cols-2">
              {WINDOWS.map((w) => (
                <div key={w} data-health-unmet-window={w} className={INNER}>
                  <h3 className="font-bold">{tt('window', { days: w })}</h3>
                  {data.unmet[w].length === 0 ? (
                    <p data-health-unmet-empty>{tt('unmet.empty')}</p>
                  ) : (
                    <ol className="flex flex-col gap-1">
                      {data.unmet[w].map((u) => (
                        <li key={`${u.boardId}${u.classLevel}${u.subject}${u.topicKey}${u.language}`} data-health-unmet-row className="flex flex-col gap-0.5 border-t border-slate/10 pt-1 text-sm">
                          <span className="break-all font-semibold">{u.topicKey === '*' ? u.subject.replace(/_/g, ' ') : u.topicKey}</span>
                          <span>{tt('unmet.row', { subject: u.subject.replace(/_/g, ' '), class: u.classLevel, board: u.boardId, language: u.language })}</span>
                          <span className={NUM}>{tt('unmet.asks', { asks: u.asks })}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </div>
          </section>
          <section data-health-mix className={CARD}>
            <h2 className="text-lg font-bold">{tt('mix.title')}</h2>
            <p>{tt('mix.lead')}</p>
            <p className={NUM}>{tt('mix.now', { checked: data.responses.checked, aiMade: data.responses.aiMade, withdrawn: data.responses.withdrawn })}</p>
            {data.responses.madeInWindow.map((m) => (
              <p key={m.days} className={NUM}>{tt('mix.made', { days: m.days, checked: m.checked, aiMade: m.aiMade })}</p>
            ))}
          </section>
          <section data-health-circuits className={CARD}>
            <h2 className="text-lg font-bold">{tt('circuits.title')}</h2>
            {data.circuits.length === 0 ? (
              <p>{tt('circuits.empty')}</p>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {data.circuits.map((c) => (
                  <li key={`${c.providerId}/${c.model}`} className="break-all">{tt('circuits.row', { service: `${c.providerId} / ${c.model}`, state: c.state, failures: c.consecutiveFailures })}</li>
                ))}
              </ul>
            )}
          </section>
          <section data-health-not-stored className={CARD}>
            <h2 className="text-lg font-bold">{tt('notStored.title')}</h2>
            <ul className="list-disc pl-5">
              {(['saveFailed', 'customer', 'price', 'seen'] as const).map((k) => (
                <li key={k}>{tt(`notStored.${k}`)}</li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </ModulePage>
  );
}
