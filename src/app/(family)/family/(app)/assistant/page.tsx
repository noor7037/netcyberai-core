import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { FamilyAssistantsSection } from '@/components/family/assistants/FamilyAssistantsSection';
import { FAMILY_STUDENT_ASSISTANT_KEYS } from '@/components/family/assistants/keys';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import { isPrePrimary } from '@/lib/family/children';
import { firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { familyWords } from '@/lib/family/words';
import { familyResourceUrl, parentsOpen, publicOrigin } from '@/lib/mcp/family-oauth';

// The child's own way to TopperRoot in an AI assistant (C641, founder 2026-12-16): the same address and steps as the
// parent's page. Connecting still asks for the parent's PIN on the assistant's connect screen, and the parent keeps the
// list of connections and the disconnect (/family/parent/assistants). Not for pre-primary classes.
export const dynamic = 'force-dynamic';

export default async function StudentAssistantPage() {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  const child = page.child;
  if (!child || isPrePrimary(child.classLevel)) redirect('/family/profile');
  const lang = page.childLang;
  const w = familyWords(lang, FAMILY_STUDENT_ASSISTANT_KEYS);
  const address = familyResourceUrl(publicOrigin(headers()));
  const open = await parentsOpen().catch(() => false);
  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      <SubPageHeader back="/family/profile" backLabel={w['fam.profile.title']} title={w['fam.mcp.student.title']} />
      <main className="fam-page" data-student-assistant>
        <p className="text-base text-slate">{w['fam.mcp.student.lead']}</p>
        <FamilyAssistantsSection w={w} address={address} open={open} grants={[]} names={{}} lang={lang} student />
      </main>
    </div>
  );
}
