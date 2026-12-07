import Link from 'next/link';
import { ControlInsightsView, DASHBOARD_TABS } from '@/components/dashboards/ControlInsightsView';
import { pickTab } from '@/components/control/console/Console';
import { loadControlInsights } from '@/lib/control/insights';
import { loadLearningPatterns } from '@/lib/control/learning-patterns';
import { loadPlatformPulse } from '@/lib/control/platform-pulse';
import { storageHealth } from '@/lib/observability/storage-health';
import { Badge } from '@/components/ui/Badge';
import { Table, type TableColumn } from '@/components/ui/Table';
import { getServerSession } from '@/lib/auth/server-session';
import { getLang } from '@/lib/i18n/server';
import { tOr, type Lang } from '@/lib/i18n';
import { withTenantContext } from '@/lib/auth/db';
import { loadControlDashboard, type ControlSchoolRow } from '@/lib/control/dashboard';

type SchoolRow = ControlSchoolRow;

const columnsFor = (lang: Lang): TableColumn<SchoolRow>[] => [
  {
    key: 'name',
    header: 'School',
    render: (s) => (
      <Link href={`/control/schools/${s.id}`} className="inline-flex min-h-[44px] items-center font-medium text-sapphire underline">
        {s.name}
      </Link>
    ),
  },
  {
    key: 'stage',
    header: 'Onboarding stage',
    render: (s) => <Badge variant={s.stage === 'go_live' ? 'success' : 'neutral'}>{tOr(lang, `onb.stage.${s.stage}`, s.stage.replace(/_/g, ' '))}</Badge>,
  },
  { key: 'students', header: 'Students', render: (s) => s.students },
  {
    key: 'isFixture',
    header: 'Type',
    render: (s) => (s.isFixture ? <Badge variant="warning">Test school</Badge> : <Badge variant="neutral">Live</Badge>),
  },
];

export const dynamic = 'force-dynamic';

export default async function ControlDashboardPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const session = await getServerSession();
  if (!session) {
    return null; // control/layout.tsx already redirects unauthenticated/unauthorized sessions before this renders
  }

  // Platform totals count live schools only; the list below shows every school (C132).
  // The decision console (C576): the measures, then one view at a time, chosen by ?tab=.
  const [{ data, ins, pulse, patterns }, storage] = await Promise.all([
    withTenantContext(session, async (client) => ({ data: await loadControlDashboard(client), ins: await loadControlInsights(client), pulse: await loadPlatformPulse(client), patterns: await loadLearningPatterns(client) })),
    storageHealth(),
  ]);
  const { lang } = getLang(session.sub);
  const tab = pickTab(searchParams?.tab, DASHBOARD_TABS);

  return <ControlInsightsView data={data} ins={ins} pulse={pulse} patterns={patterns} tab={tab} storageOk={storage === 'ok'} lang={lang} schoolsTable={<Table<SchoolRow> columns={columnsFor(lang)} rows={data.schools} getRowId={(s) => s.id} emptyTitle="No schools onboarded yet" emptyDescription="Schools created through the onboarding pipeline will appear here." />} />;
}
