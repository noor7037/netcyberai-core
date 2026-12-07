import { SummaryStrip } from '@/components/engagement/parts';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { communicationStrip } from '@/lib/communication/engagement';
import { listNotices } from '@/lib/communication/notices';
import { NOTICES_SHOW } from '@/lib/insights/screens';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// The numbers at the top of Communication (C578 school f): conversations unanswered for 24 hours, notices waiting
// for approval, messages failed or held this week, and the share of delivered messages that were read this week.
// Each links to the tab that explains it. Read in the reader's own session (a teacher: the conversations and
// notices of their own classes; the WhatsApp figures are the office's). A figure that cannot be read is left out.
export async function CommunicationStripView() {
  const session = await getServerSession();
  if (!session?.schoolId) return null;
  const schoolId = session.schoolId;
  const office = session.role === 'principal' || session.role === 'school_admin';
  const { lang } = getLang(session.sub);
  let strip: Awaited<ReturnType<typeof communicationStrip>>;
  let waiting: number;
  try {
    [strip, waiting] = await withTenantContext(session, async (db) => [await communicationStrip(db, schoolId, office), (await listNotices(db, schoolId, 'waiting')).length] as const);
  } catch {
    return null;
  }
  const items = [
    { id: 'unanswered', label: t(lang, 'c578f.strip.unanswered'), value: strip.unanswered, href: '/app/communication?tab=inbox', note: t(lang, 'c578f.strip.unanswered.note'), attention: strip.unanswered > 0 },
    { id: 'waiting', label: t(lang, 'c578f.strip.waiting'), value: waiting, href: `/app/communication?tab=notices&show=${NOTICES_SHOW}`, note: t(lang, 'c578f.strip.waiting.note'), attention: waiting > 0 },
    ...(office
      ? [
          { id: 'trouble', label: t(lang, 'c578f.strip.trouble'), value: strip.failedOrHeld, href: '/app/communication?tab=delivery&state=failed', note: t(lang, 'c578f.strip.trouble.note'), attention: (strip.failedOrHeld ?? 0) > 0 },
          { id: 'read', label: t(lang, 'c578f.strip.read'), value: strip.read === null || !strip.reached ? null : `${Math.round((strip.read / strip.reached) * 100)}%`, href: '/app/communication?tab=delivery', note: strip.read === null ? '' : t(lang, 'c578f.strip.read.note', { read: strip.read, reached: strip.reached ?? 0 }) },
        ]
      : []),
  ];
  return <SummaryStrip label={t(lang, 'c578f.strip.label')} items={items} noData={t(lang, 'c578f.strip.nodata')} />;
}
