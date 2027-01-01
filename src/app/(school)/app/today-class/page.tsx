import { redirect } from 'next/navigation';
import { ModuleOffPage } from '@/components/app-shell/ModuleOffPage';
import { ModulePage } from '@/components/app-ui/ModulePage';
import { TodayClassView } from '@/components/academics/TodayClassView';
import { getServerSession } from '@/lib/auth/server-session';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { moduleOffReason } from '@/lib/frameworks/page-access';
import { t } from '@/lib/i18n';
import { getLang } from '@/lib/i18n/server';

// "Today's class" (C686): one card for what a teacher writes after a class: what was taught, the homework, and the
// message to parents. ?class=&subject= comes from the My Day card and opens that lesson. It is about the signed-in
// teacher's own lessons; anyone else is taken to Syllabus, where the office records a lesson.
export default async function TodayClassPage({ searchParams = {} }: { searchParams?: { class?: string; subject?: string } }) {
  const off = await moduleOffReason('academics');
  if (off) return <ModuleOffPage moduleId="academics" reason={off} />;
  const session = await getServerSession();
  if (session?.role !== 'teacher') redirect('/app/syllabus');
  const { lang } = getLang(session.sub);
  const initial = isUuid(searchParams.class) && isUuid(searchParams.subject) ? `${searchParams.class}:${searchParams.subject}` : undefined;
  return (
    <ModulePage moduleId="academics" help="todays-class" tour="today-class" title={t(lang, 'tc.title')} purpose={t(lang, 'tc.purpose')}>
      <TodayClassView initial={initial} />
    </ModulePage>
  );
}
