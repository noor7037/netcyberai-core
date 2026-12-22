import { redirect } from 'next/navigation';
import { ConsentStep } from '@/components/family/FirstSteps';
import { firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { familyWords } from '@/lib/family/words';
import type { MessageKey } from '@/lib/i18n';

// The agree tap on its own: only for an account that has a PIN but no study_core consent (the one-screen welcome
// records both together). Nothing is processed before it.
const KEYS: MessageKey[] = [
  'fam.app.name',
  'fam.consent.title', 'fam.consent.lead', 'fam.consent.item.child', 'fam.consent.item.answers', 'fam.consent.item.ai', 'fam.consent.item.school', 'fam.consent.item.never',
  'fam.consent.item.control', 'fam.consent.agree', 'fam.consent.notNow', 'fam.err.network', 'fam.err.not_signed_in', 'fam.err.parent_pin_required',
];

export default async function FamilyConsentStepPage() {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next !== '/family/welcome/consent') redirect(next ?? '/family');
  return (
    <div lang={page.parentLang}>
      <ConsentStep w={familyWords(page.parentLang, KEYS)} />
    </div>
  );
}
