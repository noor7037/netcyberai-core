import { ModulePage } from '@/components/app-ui/ModulePage';
import { ControlTicketQueue } from '@/components/tickets/TicketScreens';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { controlHeader } from '@/lib/nav/control-sections';

// The founder's ticket queue (C126): every school's tickets, newest
// activity first. The /api/control/tickets routes check the platform
// admin's session; the layout above already keeps everyone else out.
export default async function ControlTicketsPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  return (
    <ModulePage title={t(lang, 'control.tickets.title')} purpose={t(lang, 'control.tickets.purpose')} {...controlHeader('/control/tickets', lang)}>
      <ControlTicketQueue />
    </ModulePage>
  );
}
