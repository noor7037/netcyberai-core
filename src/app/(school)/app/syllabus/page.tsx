import Link from 'next/link';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { getServerSession } from '@/lib/auth/server-session';
import { CoverageTable } from '@/components/academics/CoverageTable';
import { SectionTabs } from '@/components/academics/SectionTabs';
import { SyllabusLibraryPanel } from '@/components/academics/SyllabusLibraryPanel';
import { SyllabusUpload } from '@/components/academics/SyllabusUpload';
import { SyllabusView } from '@/components/academics/SyllabusView';
import { ModulePage, PRIMARY_ACTION } from '@/components/app-ui/ModulePage';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// Syllabus (C578): two parts in tabs (?tab=). "Taught today" is where a teacher records what was taught (and the
// teacher's first tab); "Coverage" is how much of each class's syllabus has been taught, with the school's own
// syllabus to upload (C722) and the NetCyberAI syllabus to copy into a class that has none (the office's first tab).
export default async function SyllabusPage({ searchParams = {} }: { searchParams?: { tab?: string } }) {
  const off = await moduleOffReason('academics');
  if (off) return <ModuleOffPage moduleId="academics" reason={off} />;
  const session = await getServerSession();
  const { lang } = getLang(session?.sub ?? '');
  const teacher = session?.role === 'teacher';
  const tab = searchParams.tab === 'today' || searchParams.tab === 'coverage' ? searchParams.tab : teacher ? 'today' : 'coverage';
  return (
    <ModulePage
      primary={teacher ? <Link href="/app/today-class" data-today-class-open className={PRIMARY_ACTION}>{t(lang, 'tc.title')}</Link> : undefined}
      moduleId="academics" help="taught-today" tour="taught-today" title={t(lang, 'taught.page.title')} purpose={t(lang, 'taught.page.purpose')} about={t(lang, 'taught.page.about')}>
      <SectionTabs page="syllabus" current={tab} />
      {tab === 'coverage' ? (
        <>
          <SyllabusUpload office={session?.role === 'principal' || session?.role === 'school_admin'} />
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <CoverageTable />
            <SyllabusLibraryPanel />
          </div>
        </>
      ) : (
        <SyllabusView isTeacher={teacher} />
      )}
    </ModulePage>
  );
}
