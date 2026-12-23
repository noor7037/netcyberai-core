import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { communicationInsights, type ClassShare } from '@/lib/communication/engagement';
import { t, type Lang, type MessageKey } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// The Insights tab of Communication (C578 school f), for the office: how long the school takes to answer a parent,
// which classes' parents read nothing in 30 days, and how many parents answer the Daily Pulse. Each card says how
// it is counted and shows its figures in a table beside the bar; with no data behind it, it says so.
const TH = 'py-2 pr-3 text-xs font-bold uppercase tracking-wide text-slate/70';

function Card({ id, title, how, children }: { id: string; title: string; how: string; children: React.ReactNode }) {
  return (
    <section data-comm-insight={id} className="flex min-w-0 flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate">
      <h2 className="text-base font-bold">{title}</h2>
      {children}
      <p className="text-xs text-slate/70">{how}</p>
    </section>
  );
}

function none(lang: Lang) {
  return <p data-insight-none className="rounded-md bg-off-white px-3 py-2">{t(lang, 'c578f.ins.none')}</p>;
}

function Shares({ lang, rows, head, noun }: { lang: Lang; rows: ClassShare[]; head: [string, string, string]; noun: MessageKey }) {
  if (rows.length === 0) return none(lang);
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full text-left">
        <caption className="sr-only">{t(lang, noun)}</caption>
        <thead>
          <tr>
            <th scope="col" className={TH}>{head[0]}</th>
            <th scope="col" className={TH}>{head[1]}</th>
            <th scope="col" className={TH}>{head[2]}</th>
            <th scope="col" className={`${TH} w-1/3`}><span className="sr-only">%</span></th>
          </tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr]:border-slate/10">
          {rows.map((r) => {
            const pct = r.of > 0 ? Math.round((r.part / r.of) * 100) : 0;
            return (
              <tr key={r.className}>
                <th scope="row" className="py-2 pr-3 text-left font-semibold">{r.className}</th>
                <td className="py-2 pr-3 tabular-nums">{r.part}</td>
                <td className="py-2 pr-3 tabular-nums">{r.of}</td>
                <td className="py-2 pr-3">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-slate/10"><span className="block h-full rounded-full bg-royal" style={{ width: `${pct}%` }} /></span>
                    <span className="w-10 text-right tabular-nums">{pct}%</span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const sayMinutes = (lang: Lang, m: number) => (m < 90 ? t(lang, 'c578f.ins.reply.minutes', { count: m }) : m < 60 * 36 ? t(lang, 'c578f.ins.reply.hours', { count: Math.round(m / 60) }) : t(lang, 'c578f.ins.reply.days', { count: Math.round(m / 1440) }));

export async function CommunicationInsightsView() {
  const session = await getServerSession();
  if (!session?.schoolId || (session.role !== 'principal' && session.role !== 'school_admin')) return null;
  const schoolId = session.schoolId;
  const { lang } = getLang(session.sub);
  let data: Awaited<ReturnType<typeof communicationInsights>>;
  try {
    data = await withTenantContext(session, (db) => communicationInsights(db, schoolId));
  } catch {
    return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(lang, 'c578f.ins.failed')}</p>;
  }
  const rt = data.replyTime;
  return (
    <div lang={lang} data-comm-insights className="flex flex-col gap-4">
      {data.failed > 0 && <p role="status" className="rounded-md bg-off-white px-3 py-2 text-sm font-semibold text-slate">{t(lang, 'c578f.ins.someFailed', { count: data.failed })}</p>}
      <Card id="reply-time" title={t(lang, 'c578f.ins.reply.title')} how={t(lang, 'c578f.ins.reply.how')}>
        {!rt ? (
          none(lang)
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <p className="flex flex-col"><span className="text-2xl font-extrabold tabular-nums">{rt.medianMinutes === null ? '—' : sayMinutes(lang, rt.medianMinutes)}</span><span className="text-slate/80">{t(lang, 'c578f.ins.reply.median')}</span></p>
            <p className="flex flex-col"><span className="text-2xl font-extrabold tabular-nums">{rt.answered}</span><span className="text-slate/80">{t(lang, 'c578f.ins.reply.answered')}</span></p>
            <p className="flex flex-col"><span className="text-2xl font-extrabold tabular-nums">{rt.waiting}</span><span className="text-slate/80">{t(lang, 'c578f.ins.reply.waiting')}</span></p>
          </div>
        )}
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card id="no-read" title={t(lang, 'c578f.ins.noread.title')} how={t(lang, 'c578f.ins.noread.how')}>
          <Shares lang={lang} rows={data.noRead} head={[t(lang, 'c578f.ins.col.class'), t(lang, 'c578f.ins.noread.col.part'), t(lang, 'c578f.ins.noread.col.of')]} noun="c578f.ins.noread.title" />
        </Card>
        <Card id="pulse-replies" title={t(lang, 'c578f.ins.pulse.title')} how={t(lang, 'c578f.ins.pulse.how')}>
          <Shares lang={lang} rows={data.pulse} head={[t(lang, 'c578f.ins.col.class'), t(lang, 'c578f.ins.pulse.col.part'), t(lang, 'c578f.ins.pulse.col.of')]} noun="c578f.ins.pulse.title" />
        </Card>
      </div>
    </div>
  );
}
