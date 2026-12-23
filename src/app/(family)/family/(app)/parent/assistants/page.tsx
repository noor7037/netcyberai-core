import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { FamilyAssistantsSection } from '@/components/family/assistants/FamilyAssistantsSection';
import { FAMILY_ASSISTANT_KEYS } from '@/components/family/assistants/keys';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import { firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { familyWords } from '@/lib/family/words';
import { familyGrants, familyResourceUrl, parentsOpen, publicOrigin } from '@/lib/mcp/family-oauth';

// The parent's own assistant (docs/51 §8, C635): in the parent area, behind the parent PIN, never on a child's own
// phone. Its own page, linked from the parent area, so the parent page stays inside its first-load budget.
export const dynamic = 'force-dynamic';

export default async function FamilyAssistantsPage() {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  if (page.session.device || !page.parentMode) redirect('/family/parent');
  const lang = page.parentLang;
  const w = familyWords(lang, [...FAMILY_ASSISTANT_KEYS, 'fam.marks.backParent']);
  const address = familyResourceUrl(publicOrigin(headers()));
  const { open, grants } = await Promise.all([parentsOpen(), familyGrants(page.session.accountId)]).then(
    ([open, grants]) => ({ open, grants }),
    () => ({ open: false, grants: [] })
  );
  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      <SubPageHeader back="/family/parent" backLabel={w['fam.marks.backParent']} title={w['fam.mcp.title']} tone="ink" />
      <main className="fam-page" data-parent-assistants>
        <FamilyAssistantsSection w={w} address={address} open={open} grants={grants} names={Object.fromEntries(page.children.map((c) => [c.childId, c.firstName]))} lang={lang} />
      </main>
    </div>
  );
}
