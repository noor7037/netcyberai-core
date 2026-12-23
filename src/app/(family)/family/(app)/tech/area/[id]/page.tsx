import { notFound, redirect } from 'next/navigation';
import { TechArea } from '@/components/family/tech/TechArea';
import { areaById } from '@/lib/family/tech/areas';
import { courseCatalog, labUse } from '@/lib/family/tech/catalog';
import { areaView, visibleAreas } from '@/lib/family/tech/course';
import { readProgress } from '@/lib/family/tech/progress';
import { courseClassOf, isCourseClass, readTechSettings, visibleCatalog } from '@/lib/family/tech/settings';
import { isTechLang, langForChild } from '@/lib/family/tech/text';
import { readFamilySwitches, switchOn } from '@/lib/family/flags';
import { familyPageRead, firstStepsNext, requireFamilyPage } from '@/lib/family/server';

export const dynamic = 'force-dynamic';

// One topic of the Tech & AI Lab (C660). A topic the parent switched off goes back to the course.
export default async function FamilyTechAreaPage({ params, searchParams }: { params: { id: string }; searchParams: { view?: string; lang?: string } }) {
  const area = areaById(params.id);
  if (!area) notFound();
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  const child = page.child;
  if (!child) redirect('/family/welcome/child');
  const ready = await familyPageRead(page, async (db) => {
    if (!switchOn(await readFamilySwitches(db, page.session.accountId), 'tech_lab')) return null;
    return { progress: await readProgress(db, child.childId), settings: await readTechSettings(db, child.childId) };
  });
  if (!ready) redirect('/family');
  const catalog = visibleCatalog(courseCatalog(), ready.settings);
  if (!visibleAreas(catalog).includes(area.id)) redirect('/family/tech');
  const own = courseClassOf(ready.settings, child.classLevel);
  const view = Number(searchParams.view);
  const shown = searchParams.view && isCourseClass(view) ? view : own;
  return <TechArea view={areaView(catalog, shown, area.id, labUse())} own={own} progress={ready.progress} initialLang={isTechLang(searchParams.lang) ? searchParams.lang : langForChild(child.style)} childId={child.childId} name={child.firstName} />;
}
