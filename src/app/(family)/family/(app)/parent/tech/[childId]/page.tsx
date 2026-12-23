import { notFound, redirect } from 'next/navigation';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import { TechParentSettings } from '@/components/family/tech/TechParentSettings';
import { fill } from '@/lib/family/fill';
import { readFamilySwitches, switchOn } from '@/lib/family/flags';
import { familyPageRead, requireFamilyPage } from '@/lib/family/server';
import { courseCatalog } from '@/lib/family/tech/catalog';
import { lessonCounts } from '@/lib/family/tech/course';
import { readProgress } from '@/lib/family/tech/progress';
import { readTechSettings } from '@/lib/family/tech/settings';
import { familyWords } from '@/lib/family/words';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

// The parent's Tech & AI Lab choices for one child (C557), behind the parent PIN like the English course's page: the
// topics the child learns (C660: everything, one, or a few) and the class the course is shown for.
const KEYS = ['fam.tech.parent.title', 'fam.tech.parent.pick', 'fam.tech.parent.all', 'fam.tech.parent.allHelp', 'fam.tech.parent.or', 'fam.tech.parent.count', 'fam.tech.parent.countOne', 'fam.tech.parent.near', 'fam.tech.parent.sees', 'fam.tech.parent.class', 'fam.tech.parent.ownClass', 'fam.tech.parent.areasHelp', 'fam.tech.parent.saving', 'fam.tech.parent.saved', 'fam.tech.parent.failed', 'fam.tech.parent.retry', 'fam.tech.parent.progress'] as const;

export default async function FamilyParentTechPage({ params }: { params: { childId: string } }) {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  if (!page.parentMode) redirect('/family/parent');
  const child = page.children.find((c) => c.childId === params.childId);
  if (!child) notFound();
  const data = await familyPageRead(page, async (db) => {
    if (!switchOn(await readFamilySwitches(db, page.session.accountId), 'tech_lab')) return null;
    return { settings: await readTechSettings(db, child.childId), progress: await readProgress(db, child.childId) };
  });
  if (!data) redirect('/family/parent');
  const lang = page.parentLang;
  const w = familyWords(lang, KEYS);
  const counts = lessonCounts(courseCatalog());
  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      <SubPageHeader back="/family/parent" backLabel={t(lang, 'fam.parent.title')} title={fill(w['fam.tech.parent.title'], { name: child.firstName })} tone="ink" />
      <main className="fam-page">
        <TechParentSettings
          w={w}
          lang={lang}
          childId={child.childId}
          name={child.firstName}
          childClass={child.classLevel}
          initial={data.settings}
          counts={counts}
          passed={Object.keys(data.progress.done).length}
        />
      </main>
    </div>
  );
}
