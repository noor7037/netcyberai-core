import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { SHOWN_ROW, shownDay } from '@/components/dashboards/ShownRows';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { listSent, sentTotals, SENT_ROWS_MAX } from '@/lib/pulse/drafts';
import { indiaDate } from '@/lib/time/india';

// The Sent tab of Daily Pulse (C578 school f): the messages sent for the last 7 days, newest first, each with how
// many went out, how many were held back and what parents answered. Read by the Pulse library's own list in the
// reader's session (a teacher: their own classes). No message's words are shown here, only its counts.
const READERS = ['principal', 'school_admin', 'teacher'];
const DAY_MS = 86_400_000;

export async function PulseSentList() {
  const session = await getServerSession();
  if (!session?.schoolId || !READERS.includes(session.role)) return null;
  const schoolId = session.schoolId;
  const { lang } = getLang(session.sub);
  const to = indiaDate();
  const from = indiaDate(new Date(Date.now() - 6 * DAY_MS));
  let read: Awaited<ReturnType<typeof listSent>>;
  let total: number;
  try {
    [read, total] = await withTenantContext(session, async (db) => [await listSent(db, schoolId, from, to, SENT_ROWS_MAX), (await sentTotals(db, schoolId, from, to)).sent] as const);
  } catch {
    return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(lang, 'c578f.pulse.sent.failed')}</p>;
  }
  return (
    <section lang={lang} data-pulse-sent-list className="flex flex-col gap-3">
      <h2 className="text-base font-bold text-slate">{t(lang, 'c578f.pulse.sent.title', { count: total })}</h2>
      <p className="text-sm text-slate/70">{t(lang, 'c578f.pulse.sent.days', { from: shownDay(lang, from), to: shownDay(lang, to) })}</p>
      {read.length === 0 ? (
        <p className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(lang, 'c578f.pulse.sent.none')}</p>
      ) : (
        <ul className="grid items-start gap-2 md:grid-cols-2 xl:grid-cols-3">
          {read.map((m) => (
            <li key={m.pulse_id} data-pulse-sent-row className={SHOWN_ROW}>
              <span className="font-bold">
                {m.class_name}
                {m.subject_name ? ` · ${m.subject_name}` : ''} · {shownDay(lang, m.sent_on)}
              </span>
              <span>{t(lang, 'shown.pulse.row', { queued: m.queued, held: m.held, understood: m.understood, needsHelp: m.needs_help })}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
