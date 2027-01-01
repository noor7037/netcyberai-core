import { ModulePage } from '@/components/app-ui/ModulePage';
import { SchoolRaiseTicket } from '@/components/tickets/TicketScreens';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { isParkedFor } from '@/lib/contracts/entitlements';
import { PARKED_MODULES } from '@/lib/contracts/modules';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

export default async function RaiseTicketPage() {
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  // Parked parts (C690) are not offered as a subject; if the school's modules cannot be read, none of them is.
  const schoolId = session?.schoolId;
  const entitlements = schoolId ? await withTenantContext(session, (db) => loadEntitlements(db, schoolId)).catch(() => null) : null;
  const hidden = PARKED_MODULES.filter((id) => !entitlements || isParkedFor(entitlements, id));
  return (
    <ModulePage moduleId="raise-ticket" help="raise-a-ticket" title="Raise a ticket" purpose="Tell SchoolingRoot what you need.">
      <SchoolRaiseTicket hidden={hidden} steps={[t(lang, 'c578i.ticket.what'), t(lang, 'c578i.ticket.where'), t(lang, 'c578i.ticket.details'), t(lang, 'c578i.ticket.send')]} />
    </ModulePage>
  );
}
