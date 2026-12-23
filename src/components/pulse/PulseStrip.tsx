import { SummaryStrip } from '@/components/engagement/parts';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { pulseStrip } from '@/lib/communication/engagement';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { indiaDate } from '@/lib/time/india';

// The numbers at the top of Daily Pulse (C578 school f): today's messages still to send, today's sent, the
// follow-ups open, and what parents answered this week. Each links to the tab that explains it. Read in the
// reader's own session (a teacher: their own classes); a figure that cannot be read leaves the strip out.
export async function PulseStripView() {
  const session = await getServerSession();
  if (!session?.schoolId) return null;
  const schoolId = session.schoolId;
  const { lang } = getLang(session.sub);
  const today = indiaDate();
  const weekFrom = indiaDate(new Date(Date.now() - 6 * 86_400_000));
  let s: Awaited<ReturnType<typeof pulseStrip>>;
  try {
    s = await withTenantContext(session, (db) => pulseStrip(db, schoolId, today, weekFrom));
  } catch {
    return null;
  }
  return (
    <SummaryStrip
      label={t(lang, 'c578f.pulse.strip.label')}
      noData={t(lang, 'c578f.strip.nodata')}
      items={[
        { id: 'to-send', label: t(lang, 'c578f.pulse.strip.toSend'), value: s.toSend, href: '/app/pulse?tab=today', note: t(lang, 'c578f.pulse.strip.toSend.note'), attention: s.toSend > 0 },
        { id: 'sent-today', label: t(lang, 'c578f.pulse.strip.sentToday'), value: s.sentToday, href: '/app/pulse?tab=sent', note: t(lang, 'c578f.pulse.strip.sentToday.note') },
        { id: 'open', label: t(lang, 'c578f.pulse.strip.open'), value: s.open, href: '/app/pulse?tab=help', note: t(lang, 'c578f.pulse.strip.open.note'), attention: s.open > 0 },
        { id: 'replies', label: t(lang, 'c578f.pulse.strip.replies'), value: s.replies, href: '/app/pulse?tab=sent', note: t(lang, 'c578f.pulse.strip.replies.note', { count: s.sentWeek }) },
      ]}
    />
  );
}
