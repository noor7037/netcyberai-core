import { ModulePage } from '@/components/app-ui/ModulePage';
import { ControlTicketDetail } from '@/components/tickets/TicketScreens';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

export default async function ControlTicketPage({ params }: { params: { ticketId: string } }) {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  return (
    <ModulePage title={t(lang, 'control.ticket.title')} purpose={t(lang, 'control.ticket.purpose')} {...controlHeader('/control/tickets', lang)} eyebrow={t(lang, 'control.tickets.title')}>
      <ControlTicketDetail ticketId={params.ticketId} />
    </ModulePage>
  );
}
