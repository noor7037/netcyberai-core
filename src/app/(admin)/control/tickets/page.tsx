import { ModulePage } from '@/components/app-ui/ModulePage';
import { Panel, StatStrip, type Stat } from '@/components/control/console/Console';
import { ControlTicketQueue } from '@/components/tickets/TicketScreens';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { TICKET_STATUSES, type TicketStatus } from '@/lib/contracts/tickets';
import { ticketCounts, type TicketCounts } from '@/lib/control/ticket-counts';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// The founder's ticket queue (C126): every school's tickets, newest
// activity first. The /api/control/tickets routes check the platform
// admin's session; the layout above already keeps everyone else out.
// The console (C576): the counts on top (each opens the queue on that status), then the queue in one panel.
export const dynamic = 'force-dynamic';

export default async function ControlTicketsPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const asked = Array.isArray(searchParams?.status) ? searchParams?.status[0] : searchParams?.status;
  const status = (TICKET_STATUSES as readonly string[]).includes(asked ?? '') ? (asked as TicketStatus) : '';
  const c: TicketCounts | null = session ? await withTenantContext(session, (db) => ticketCounts(db)).catch(() => null) : null;
  const link = (s: TicketStatus) => `/control/tickets?status=${s}#queue`;
  const stats: Stat[] = c
    ? [
        { id: 'open', label: t(lang, 'control.cc.tickets.stat.open'), value: String(c.open), tone: c.open > 0 ? 'fault' : 'off', note: c.open > 0 && c.oldestOpenDays !== null ? t(lang, 'control.cc.tickets.stat.open.old', { n: c.oldestOpenDays }) : t(lang, 'control.cc.tickets.stat.open.note'), href: link('open') },
        { id: 'progress', label: t(lang, 'control.cc.tickets.stat.progress'), value: String(c.inProgress), tone: 'ai', href: link('in_progress') },
        { id: 'waiting', label: t(lang, 'control.cc.tickets.stat.waiting'), value: String(c.waiting), tone: c.waiting > 0 ? 'watch' : 'off', note: t(lang, 'control.cc.tickets.stat.waiting.note'), href: link('waiting_on_school') },
        { id: 'resolved', label: t(lang, 'control.cc.tickets.stat.resolved'), value: String(c.resolved), tone: 'ok', note: t(lang, 'control.cc.tickets.stat.resolved.note'), href: link('resolved') },
      ]
    : [];
  return (
    <ModulePage title={t(lang, 'control.tickets.title')} purpose={t(lang, 'control.tickets.purpose')} {...controlHeader('/control/tickets', lang)}>
      {stats.length > 0 && <StatStrip stats={stats} label={t(lang, 'control.cc.tickets.stat.aria')} />}
      <Panel id="queue" title={t(lang, 'control.cc.tickets.queue')} meta={status ? t(lang, 'control.cc.tickets.queue.filtered') : undefined}>
        <ControlTicketQueue initialStatus={status} />
      </Panel>
    </ModulePage>
  );
}
