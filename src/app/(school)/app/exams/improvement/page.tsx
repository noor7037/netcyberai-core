import Link from 'next/link';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { ImprovementView } from '@/components/improvement/ImprovementView';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { IMPROVEMENT_READERS } from '@/lib/improvement/groups';

// Exams -> Improvement groups (C668): a small group, a first test, a month of work, a second test.
export default async function ImprovementPage() {
  const off = await moduleOffReason('exams', { roles: IMPROVEMENT_READERS });
  if (off) return <ModuleOffPage moduleId="exams" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  return (
    <ModulePage
      moduleId="exams"
      help="run-an-improvement-group"
      tour="improvement"
      title={t(lang, 'imp.title')}
      purpose={t(lang, 'imp.purpose')}
      more={
        <Link href="/app/exams" className={QUIET_ACTION}>
          {t(lang, 'imp.exams')}
        </Link>
      }
    >
      <ImprovementView />
    </ModulePage>
  );
}
