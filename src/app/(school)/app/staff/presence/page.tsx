import { ModuleComingPage } from '@/components/app-shell/ModuleComingPage';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { PresenceRegister } from '@/components/presence/PresenceRegister';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { isMonth } from '@/lib/staff/presence-rules';

// Staff presence, for the principal and the school admin (C572, FEAT-TCH-01): the school's switch (pin the point,
// the radius, turn it on), today's register and the month's, filterable and downloadable, and the office's
// corrections and off-site permissions, each with a reason. A part of the Staff module: switched off with it.
// ?show=today comes from the dashboard number; ?month=YYYY-MM from a person's profile.
// (The page takes its props as every page does, with no default for the whole object.)
export default async function StaffPresencePage({ searchParams = {} }: { searchParams?: { show?: string; month?: string } }) {
  const session = await getServerSession();
  if (session?.role !== 'principal' && session?.role !== 'school_admin') return <ModuleComingPage moduleId="staff" />;
  const off = await moduleOffReason('staff');
  if (off) return <ModuleOffPage moduleId="staff" reason={off} />;
  const { lang } = getLang(session.sub);
  return (
    <ModulePage moduleId="staff" help="staff-check-in" tour="staff-presence" title={t(lang, 'pres.reg.title')} purpose={t(lang, 'pres.reg.purpose')} about={t(lang, 'pres.reg.about')}>
      <PresenceRegister initialShow={searchParams.show === 'month' ? 'month' : 'today'} initialMonth={isMonth(searchParams.month) ? searchParams.month : null} />
    </ModulePage>
  );
}
