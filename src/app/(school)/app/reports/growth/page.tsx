import Link from 'next/link';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage, QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { GrowthView } from '@/components/reports/GrowthView';
import { withTenantContext } from '@/lib/auth/db';
import { getServerSession } from '@/lib/auth/server-session';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { GROWTH_ROLES, mayReadGrowth, schoolGrowth } from '@/lib/reports/growth';
import { indiaDate } from '@/lib/time/india';

// Reports -> Growth so far (C664): the school's first 30 days beside its latest 30. The principal and the school admin
// only, read in their own tenant transaction; it changes nothing.
export default async function GrowthPage() {
  const off = await moduleOffReason('reports', { roles: GROWTH_ROLES });
  if (off) return <ModuleOffPage moduleId="reports" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const schoolId = session?.schoolId ?? null;
  const role = session?.role ?? '';
  const growth = session && schoolId && mayReadGrowth(role)
    ? await withTenantContext(session, async (db) => schoolGrowth(db as never, { schoolId, userId: session.sub, role }, await loadEntitlements(db, schoolId), indiaDate())).catch((err) => {
        console.error('[reports] growth could not be read', err instanceof Error ? err.name : 'error');
        return null;
      })
    : null;
  return (
    <ModulePage
      moduleId="reports"
      help="run-a-report"
      tour="growth-so-far"
      title={t(lang, 'grow.page.title')}
      purpose={t(lang, 'grow.page.purpose')}
      about={t(lang, 'grow.page.about')}
      more={
        <Link href="/app/reports" className={QUIET_ACTION}>
          {t(lang, 'dx.back')}
        </Link>
      }
    >
      <GrowthView growth={growth} lang={lang} />
    </ModulePage>
  );
}
