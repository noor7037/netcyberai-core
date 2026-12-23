import { ModulePage } from '@/components/app-ui/ModulePage';
import { SchoolRaiseTicket } from '@/components/tickets/TicketScreens';
import { getServerSession } from '@/lib/auth/server-session';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

export default async function RaiseTicketPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  return (
    <ModulePage moduleId="raise-ticket" help="raise-a-ticket" title="Raise a ticket" purpose="Tell SchoolingRoot what you need.">
      <SchoolRaiseTicket steps={[t(lang, 'c578i.ticket.what'), t(lang, 'c578i.ticket.where'), t(lang, 'c578i.ticket.details'), t(lang, 'c578i.ticket.send')]} />
    </ModulePage>
  );
}
