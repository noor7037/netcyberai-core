import { AcademicsHub } from '@/components/academics/AcademicsHub';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { academicsHub, type HubFigures } from '@/lib/academics/hub';
import { withTenantContext } from '@/lib/auth/db';
import { canAccessApp } from '@/lib/auth/guards';
import { getServerSession } from '@/lib/auth/server-session';
import type { ModuleId } from '@/lib/contracts/modules';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';
import { indiaDate } from '@/lib/time/india';

// Academics (C578): the hub of teaching and exams. One card for each area (attendance, timetable, cover, homework,
// syllabus, recovery, exams, report cards) with what it says today and a link into it. An area switched off for the
// school or not for this role has no card.
const AREAS: ModuleId[] = ['attendance', 'timetable', 'proxy', 'homework', 'academics', 'recovery', 'exams'];
const NONE: HubFigures = { attendance: null, timetable: null, proxy: null, homework: null, syllabus: null, recovery: null, exams: null };

export default async function AcademicsPage() {
  const off = await moduleOffReason('academics');
  if (off) return <ModuleOffPage moduleId="academics" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const available = new Set<ModuleId>();
  for (const id of AREAS) if (!(await moduleOffReason(id))) available.add(id);
  let figures = NONE;
  if (canAccessApp(session)) {
    const actor = { schoolId: session.schoolId, userId: session.sub, role: session.role };
    figures = await withTenantContext(session, (db) => academicsHub(db, actor, indiaDate())).catch(() => NONE);
  }
  return (
    <ModulePage moduleId="academics" help="enter-exam-marks" tour="academics" title={t(lang, 'ac.page.title')} purpose={t(lang, 'ac.page.purpose')}>
      <AcademicsHub figures={figures} lang={lang} available={available} />
    </ModulePage>
  );
}
