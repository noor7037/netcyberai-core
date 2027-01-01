import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { CheckCopiesView } from '@/components/marking/CheckCopiesView';
import { getServerSession } from '@/lib/auth/server-session';
import { EXAM_READERS } from '@/lib/exams/exams';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Exams -> Check copies (C684): the class and subject, then the question paper from a photo; the copies and approving
// them are the paper's own screens. Who may mark what is the API's check, and the database's.
export default async function CheckCopiesPage() {
  const off = await moduleOffReason('exams', { roles: EXAM_READERS });
  if (off) return <ModuleOffPage moduleId="exams" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  return (
    <ModulePage moduleId="exams" help="check-copies" tour="check-copies" title={t(lang, 'chk.title')} purpose={t(lang, 'chk.purpose')}>
      <CheckCopiesView />
    </ModulePage>
  );
}
