import { ModuleComingPage } from '@/components/app-shell/ModuleComingPage';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { MyAttendanceView } from '@/components/presence/MyAttendanceView';
import { getServerSession } from '@/lib/auth/server-session';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { featureOff, moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { PRESENCE_ROLES } from '@/lib/staff/presence-rules';

// My attendance (C572, FEAT-TCH-01): a member of staff's own month, reached from the Attendance button in the bar. It
// merges the person's own leave (approved is on leave, waiting is "Waiting") and opens the existing leave form, which
// posts to the one leave API. A part of the Staff module: switched off with it.
export default async function MyAttendancePage() {
  const session = await getServerSession();
  if (!session || !PRESENCE_ROLES.includes(session.role)) return <ModuleComingPage moduleId="staff" />;
  const off = await moduleOffReason('staff', { roles: SCHOOL_ROLES });
  if (off) return <ModuleOffPage moduleId="staff" reason={off} />;
  const { lang } = getLang(session.sub);
  // Leave is also a part of the plan (C212: 'staff-leave'), as on the account page.
  const leaveOff = await featureOff('staff-leave');
  return (
    <ModulePage moduleId="staff" help="staff-check-in" tour="my-attendance" title={t(lang, 'pres.my.title')} purpose={t(lang, 'pres.my.purpose')}>
      <MyAttendanceView showLeave={!leaveOff} />
    </ModulePage>
  );
}
