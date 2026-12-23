import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { AutomationView } from '@/components/automation/AutomationView';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Automation OS v1 (C570, docs/29 section 3): prebuilt rules, the messages that wait for the principal, and the record of runs.
export default async function AutomationPage() {
  const off = await moduleOffReason('automation');
  if (off) return <ModuleOffPage moduleId="automation" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  return (
    <ModulePage moduleId="automation" help="automation-approvals" tour="automation" title={t(lang, 'auto.page.title')} purpose={t(lang, 'auto.page.purpose')} about={t(lang, 'auto.page.about')}>
      <AutomationView />
    </ModulePage>
  );
}
