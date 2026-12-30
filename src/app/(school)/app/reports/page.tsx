import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import Link from 'next/link';
import { ModulePage, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { ReportsView } from '@/components/reports/ReportsView';
import { getServerSession } from '@/lib/auth/server-session';
import { mayDownloadData } from '@/lib/export/datasets';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { mayReadGrowth } from '@/lib/reports/growth';

// Reports (docs/26 slice 8h, C207): this person's own list of reports; a report opens with its days, its table
// with the total row, when it was run, the rule in one sentence and a CSV of exactly those rows. The report and
// its days are in the address (?report=…&range=… or &from=…&to=…), so a report can be bookmarked.
export default async function ReportsPage() {
  const off = await moduleOffReason('reports');
  if (off) return <ModuleOffPage moduleId="reports" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  return (
    <ModulePage moduleId="reports" help="run-a-report" tour="reports" title={t(lang, 'rpt.page.title')} purpose={t(lang, 'rpt.page.purpose')} about={t(lang, 'rpt.page.info')} more={
        session && (mayReadGrowth(session.role) || mayDownloadData(session.role)) ? (
          <>
            {mayReadGrowth(session.role) && <Link href="/app/reports/growth" className={QUIET_ACTION}>{t(lang, 'grow.open')}</Link>}
            {mayDownloadData(session.role) && <Link href="/app/reports/download" className={QUIET_ACTION}>{t(lang, 'dx.open')}</Link>}
          </>
        ) : undefined
      }>
      <ReportsView />
    </ModulePage>
  );
}
