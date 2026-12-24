import { redirect } from 'next/navigation';
import { TechCourse } from '@/components/family/tech/TechCourse';
import { courseCatalog } from '@/lib/family/tech/catalog';
import { readProgress } from '@/lib/family/tech/progress';
import { courseView } from '@/lib/family/tech/course';
import { courseClassOf, isCourseClass, readTechSettings, visibleCatalog } from '@/lib/family/tech/settings';
import { langForChild, isTechLang } from '@/lib/family/tech/text';
import { readFamilySwitches, switchOn } from '@/lib/family/flags';
import { familyPageRead, firstStepsNext, requireFamilyPage } from '@/lib/family/server';

export const dynamic = 'force-dynamic';

export default async function FamilyTechPage({ searchParams }: { searchParams: { view?: string; lang?: string } }) {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  const child = page.child;
  if (!child) redirect('/family/welcome/child');
  const ready = await familyPageRead(page, async (db) => {
    const switches = await readFamilySwitches(db, page.session.accountId);
    if (!switchOn(switches, 'tech_lab')) return null;
    return { progress: await readProgress(db, child.childId), settings: await readTechSettings(db, child.childId) };
  });
  if (!ready) redirect('/family');
  const view = Number(searchParams.view);
  const lang = isTechLang(searchParams.lang) ? searchParams.lang : langForChild(child.style);
  // C557: the parent's choices: the class the course is shown for, and the topic areas switched off (hidden, kept).
  const courseClass = courseClassOf(ready.settings, child.classLevel);
  const shown = searchParams.view && isCourseClass(view) ? view : courseClass;
  const chose = ready.settings.courseClass != null || ready.settings.strandsOff.length > 0;
  return <TechCourse key={shown} view={courseView(visibleCatalog(courseCatalog(), ready.settings), shown, ready.progress)} own={courseClass} progress={ready.progress} parentChose={chose} initialLang={lang} childId={child.childId} name={child.firstName} />;
}
