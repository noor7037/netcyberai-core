import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { ParentsView } from '@/components/parents/ParentsView';
import { getServerSession } from '@/lib/auth/server-session';
import { withTenantContext } from '@/lib/auth/db';
import { REACH_ROLES, parentReach, type ParentReach } from '@/lib/parents/reach';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { moduleById } from '@/lib/contracts/modules';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Parents (docs/25 slice 7j, C192): one screen a guardian. The office sees every guardian; a teacher, the guardians
// of children in their own classes (the database's rule, not this page's).
export default async function ParentsPage() {
  const off = await moduleOffReason('parents', { roles: [...moduleById('parents').roles, 'teacher'] });
  if (off) return <ModuleOffPage moduleId="parents" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  // The whole school's reach (C578): for the principal and the school admin; a read that fails shows no tiles, never zeros.
  const reach: ParentReach | null =
    session?.schoolId && REACH_ROLES.includes(session.role) ? await withTenantContext(session, (client) => parentReach(client, session.schoolId as string)).catch(() => null) : null;
  return (
    <ModulePage moduleId="parents" help="see-a-guardian" tour="parents" title={t(lang, 'par.page.title')} purpose={t(lang, session?.role === 'teacher' ? 'par.page.purposeTeacher' : 'par.page.purpose')}>
      <ParentsView reach={reach} />
    </ModulePage>
  );
}
