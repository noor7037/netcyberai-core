import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { featureOff, moduleOffReason } from '@/lib/frameworks/page-access';
import { getServerSession } from '@/lib/auth/server-session';
import { shellForRole } from '@/lib/auth/guards';
import { OfficeDashboard } from '@/components/shell/OfficeDashboard';
import { getLang } from '@/lib/i18n/server';
import { chooseRange, DEFAULT_TAB, isDashboardTab } from '@/lib/insights/range';
import { indiaDate } from '@/lib/time/india';
import { redirect } from 'next/navigation';

// The dashboard is the office's (docs/26 §5): the principal and the school
// admin. Every other role's home is My Day (C136): today's work, computed.
// ?range=today|7d|30d chooses the days (anything else is today); ?from=&to= chooses any days up to a year, which wins
// over ?range= when it is a real range; ?tab= chooses the part of the dashboard (today, learning, money, parents, staff, running).
export const dynamic = 'force-dynamic';

export default async function DashboardPage({ searchParams }: { searchParams: { range?: string; from?: string; to?: string; tab?: string } }) {
  const off = await moduleOffReason('dashboard');
  if (off) return <ModuleOffPage moduleId="dashboard" reason={off} />;
  const session = await getServerSession();
  const shell = session ? shellForRole(session.role) : null;

  // The office's dashboard is a part of the plan (C212: 'principal-dashboard', Growth and Compass); without it the
  // office's home is My Day, as every other role's is.
  if (shell === 'office' && session && !(await featureOff('principal-dashboard'))) {
    const chosen = chooseRange(searchParams, indiaDate());
    return <OfficeDashboard session={session} rangeId={chosen.id} range={chosen.range} problem={chosen.problem} tab={isDashboardTab(searchParams.tab) ? searchParams.tab : DEFAULT_TAB} lang={getLang(session.sub).lang} />;
  }
  redirect('/app/my-day');
}
