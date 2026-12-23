import { redirect } from 'next/navigation';
import { WelcomeStep } from '@/components/family/FirstSteps';
import { listFamilyBoards } from '@/lib/family/children';
import { firstStepsNext, familyPageRead, requireFamilyPage } from '@/lib/family/server';
import { familyStates } from '@/lib/family/states';
import { familyWords } from '@/lib/family/words';
import type { MessageKey } from '@/lib/i18n';

// The parent's one screen after the email code (C650): the child's first name and class, the board (CBSE unless
// changed), the parent PIN and the agree tap. Nothing is kept before the tap.
const KEYS: MessageKey[] = [
  'fam.app.name', 'fam.welcome.title', 'fam.welcome.lead', 'fam.welcome.change', 'fam.welcome.pin', 'fam.welcome.pinHelp', 'fam.welcome.keep', 'fam.welcome.keepMore',
  'fam.consent.item.child', 'fam.consent.item.answers', 'fam.consent.item.ai', 'fam.consent.item.school', 'fam.consent.item.never', 'fam.consent.item.control',
  'fam.welcome.agreeStart', 'fam.consent.notNow',
  'fam.child.firstName', 'fam.child.firstNameHelp', 'fam.child.class', 'fam.child.board', 'fam.child.boardPick', 'fam.child.state', 'fam.child.statePick', 'fam.child.required',
  'fam.board.CBSE', 'fam.board.CISCE', 'fam.board.STATE', 'fam.board.NIOS', 'fam.board.IB', 'fam.board.CAIE',
  'fam.class.label', 'fam.class.nursery', 'fam.class.lkg', 'fam.class.ukg',
  'fam.child.stream', 'fam.child.streamPick', 'fam.child.streamHelp', 'fam.stream.science', 'fam.stream.commerce', 'fam.stream.humanities',
  'fam.err.first_name', 'fam.err.class', 'fam.err.board', 'fam.err.state', 'fam.err.stream', 'fam.err.format', 'fam.err.too_simple', 'fam.err.pin_exists', 'fam.err.too_many',
  'fam.err.invalid', 'fam.err.network', 'fam.err.not_signed_in',
];

export default async function FamilyWelcomePage() {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next !== '/family/welcome') redirect(next ?? '/family');
  const lang = page.parentLang;
  const boards = await familyPageRead(page, (db) => listFamilyBoards(db, lang));
  return (
    <div lang={lang}>
      <WelcomeStep w={familyWords(lang, KEYS)} states={familyStates(lang)} boards={boards} />
    </div>
  );
}
