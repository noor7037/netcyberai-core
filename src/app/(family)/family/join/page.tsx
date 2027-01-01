import { JoinLater } from '@/components/family/school/JoinLater';
import { JoinSchool } from '@/components/family/school/JoinSchool';
import { PinGate } from '@/components/family/PinGate';
import { PIN_GATE_KEYS } from '@/lib/family/pin-gate-words';
import { familyLangBeforeSignIn, firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { familyWords } from '@/lib/family/words';
import { t, type MessageKey } from '@/lib/i18n';

// The link a school sends a parent (C689, audit S2): it opens here with the connect code after the #. Open to anyone,
// since most parents have no session yet; the page itself knows no code and connects nothing. Signing in and the first
// steps come first, then the parent PIN as for the typed code (C685), then one tap.
export const dynamic = 'force-dynamic';

const KEYS: MessageKey[] = [
  'c689.join.title', 'c689.join.lead', 'c689.join.first', 'c689.join.none', 'c689.join.old', 'c689.join.continue', 'c689.join.connect', 'c689.join.open',
  'fam.school.tooMany', 'fam.school.saveError',
];

export default async function FamilyJoinPage() {
  const page = await requireFamilyPage();
  const lang = page ? page.parentLang : familyLangBeforeSignIn();
  const next = page ? firstStepsNext(page) : '/family/sign-in';
  // A child's own phone never connects a school. Both it and the PIN door have a way on, or a waiting link would bring
  // whoever holds the phone back here from the home each time.
  const later = <JoinLater label={t(lang, 'c689.join.open')} />;
  if (page && !next && !page.parentMode && !page.session.device) return <div lang={lang}><PinGate w={familyWords(lang, PIN_GATE_KEYS)} school={later} /></div>;
  return (
    <div lang={lang} className="mx-auto flex min-h-screen w-full max-w-md flex-col">
      <header className="bg-paper px-4 pb-10 pt-8 text-ink">
        <p className="text-sm font-bold uppercase tracking-wide text-saffron-deep">{t(lang, 'fam.app.name')}</p>
      </header>
      <main className="-mt-6 flex-1 rounded-t-3xl bg-off-white px-4 pb-10 pt-6">
        {page?.session.device ? (
          <div className="flex flex-col gap-4">
            <p className="text-base text-slate">{t(lang, 'fam.phone.parentHere')}</p>
            {later}
          </div>
        ) : <JoinSchool w={familyWords(lang, KEYS)} next={next} />}
      </main>
    </div>
  );
}
