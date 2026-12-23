import { ModuleComingPage } from '@/components/app-shell/ModuleComingPage';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { TwinView } from '@/components/twin/TwinView';
import { getServerSession } from '@/lib/auth/server-session';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { TWIN_ROLES } from '@/lib/twin/rules';

// Digital Twin v1 (C571): the principal and the school admin ask a "what if" and see a range worked out from the
// school's own records, with every assumption and the dates it rests on. Anyone else is shown the same "not for your
// role" page as for any module outside their work, and the API refuses in the same way.
export default async function TwinPage() {
  const off = await moduleOffReason('twin');
  if (off) return <ModuleOffPage moduleId="twin" reason={off} />;
  const session = await getServerSession();
  if (!session || !(TWIN_ROLES as readonly string[]).includes(session.role)) return <ModuleComingPage moduleId="twin" />;
  const { lang } = getLang(session.sub);
  return (
    <ModulePage moduleId="twin" help="twin-what-if" tour="twin" title={t(lang, 'twin.page.title')} purpose={t(lang, 'twin.page.purpose')} about={t(lang, 'twin.page.about')}>
      <TwinView />
    </ModulePage>
  );
}
