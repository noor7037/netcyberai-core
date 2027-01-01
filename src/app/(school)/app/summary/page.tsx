import { redirect } from 'next/navigation';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { EveningSummarySwitch } from '@/components/dashboards/EveningSummarySwitch';
import { EveningSummaryView } from '@/components/dashboards/EveningSummaryView';
import { ownEveningSummary, SessionRevokedError, withBackendConnection, withTenantContext } from '@/lib/auth/db';
import { canAccessApp } from '@/lib/auth/guards';
import { getServerSession } from '@/lib/auth/server-session';
import type { SchoolRole } from '@/lib/contracts/modules';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { indiaDate } from '@/lib/time/india';
import { buildEveningSummary, isEmptySummary, type EveningSummary } from '@/lib/summary/evening';
import { assistantDay } from '@/lib/summary/assistants';
import { dateWords, summarySections } from '@/lib/summary/words';

// The evening summary (C626) for the principal and the office: the school's day as the 19:00 email says it, for today, counted now
// inside this person's own tenant context. The principal also has the switch for the email.

export const dynamic = 'force-dynamic';

export default async function SummaryPage() {
  const session = await getServerSession();
  if (!canAccessApp(session)) redirect('/login');
  const role = session!.role as SchoolRole;
  if (role !== 'principal' && role !== 'school_admin') redirect('/app/my-day');
  const { lang } = getLang(session!.sub);
  const now = new Date();
  const date = indiaDate(now);

  let summary: EveningSummary | null = null;
  try {
    const assistants = await withBackendConnection((db) => assistantDay(db, session!.schoolId!, now)).catch(() => null);
    summary = await withTenantContext(session!, async (db) => buildEveningSummary(db, session!.schoolId!, date, { userId: session!.sub, role, entitlements: await loadEntitlements(db, session!.schoolId!), assistants, now }));
  } catch (err) {
    if (err instanceof SessionRevokedError) redirect('/login');
    console.error('[summary] could not load', err instanceof Error ? err.name : 'error');
  }
  const on = role === 'principal' ? await ownEveningSummary(session!.sub).catch(() => true) : null;

  return (
    <ModulePage moduleId="dashboard" help="use-my-day" tour="summary" title={t(lang, 'summary.title')} purpose={t(lang, 'summary.purpose')} eyebrow={t(lang, 'summary.for', { date: dateWords(lang, date) })} phoneLine={t(lang, 'summary.for', { date: dateWords(lang, date) })} headerLang={lang}>
      <div className="flex flex-col gap-5">
        <EveningSummaryView sections={summary && !isEmptySummary(summary) ? summarySections(lang, summary) : []} lang={lang} failed={summary ? summary.failed : 1} />
        {on !== null && <EveningSummarySwitch initial={on} lang={lang} />}
      </div>
    </ModulePage>
  );
}
