import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SubjectStrip } from '@/components/family/SubjectStrip';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import { TutorWindowLazy as TutorWindow } from '@/components/family/tutor/TutorWindowLazy';
import { childSubjects } from '@/lib/family/catalog';
import { isSubject } from '@/lib/family/subjects';
import { isPrePrimary } from '@/lib/family/children';
import { familyClaims } from '@/lib/family/db';
import { classText, fill } from '@/lib/family/fill';
import { offMessage, readFamilySwitches, switchOn } from '@/lib/family/flags';
import { openSubjects } from '@/lib/family/learning';
import { subjectAccess } from '@/lib/family/modules';
import { photoGate } from '@/lib/family/photo-gate';
import { familyPageRead, firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { tutorParts } from '@/lib/family/tutor-parts';
import { TUTOR_READS_FILES } from '@/lib/family/tutor-shape';
import { TUTOR_KEYS } from '@/lib/family/tutor-words';
import { findTutor, isTutorKey, loadHall } from '@/lib/family/tutors';
import { UNDERSTAND_KEYS } from '@/lib/family/understand-words';
import { voiceDay } from '@/lib/family/voice';
import { serverVoiceReady } from '@/lib/family/voice-out';
import { VOICE_KEYS } from '@/lib/family/voice-words';
import { familyWords } from '@/lib/family/words';
import { t, type MessageKey } from '@/lib/i18n';
import { indiaDate } from '@/lib/time/india';

// Ask (C651): the tutor has its own tab, so a question is one tap from anywhere: type it, speak it or send a photo. It is
// the window that used to sit over Study's chapters (S2, C375), with the same rules. The subject strip only opens another
// subject's earlier questions: a question may be asked under any of them, and the answer moves to its own subject.
// Nursery, LKG and UKG have no tutor yet (C263), and no Ask tab.
export const dynamic = 'force-dynamic';

export default async function FamilyAskPage({ searchParams }: { searchParams: { subject?: string; tutor?: string } }) {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  // Brothers and sisters on one phone: nobody can ask until the phone knows who is studying, and Home asks that.
  if (!page.childChosen) redirect('/family');
  const child = page.child!;
  const lang = page.childLang;
  if (isPrePrimary(child.classLevel)) redirect('/family/study');
  const { listed, openToAll, switches } = await familyPageRead(page, async (db) => ({
    listed: await childSubjects(db, child),
    openToAll: await openSubjects(db),
    switches: await readFamilySwitches(db, page.session.accountId),
  }));
  // C720: a subject only the child's school has (a tab in Study) is asked about here too.
  const subjects = isSubject(searchParams.subject) && !listed.includes(searchParams.subject) ? [...listed, searchParams.subject] : listed;
  const on = switchOn(switches, 'understand');
  const parts = tutorParts(switches);
  // W16-A3: the tutor chosen in the Tutor Hall (?tutor=), while its module is on; a subject tutor opens its own subject.
  const tutorParam = isTutorKey(searchParams.tutor) ? searchParams.tutor : null;
  const chosen = on && tutorParam && parts.hall ? findTutor(await loadHall(familyClaims(page.session), (fn) => familyPageRead(page, fn), page.session.accountId, lang), tutorParam) : null;
  const requested = subjects.find((s) => s === searchParams.subject) ?? subjects.find((s) => s === chosen?.subject);
  const subject = requested ?? (child.freeSubject && subjects.includes(child.freeSubject) ? child.freeSubject : subjects[0]);
  const access = subjectAccess(child, subject, openToAll);
  const open = on && access.open;
  // W6-A (C395): Attach (and the homework helper in its menu) shows only when the photo gate, the same rules the server
  // applies to every photo, lets a photo through. One after the other: each read holds a savepoint on one connection.
  const files = open && TUTOR_READS_FILES && (await familyPageRead(page, (db) => photoGate(db, page.session.accountId, child))) === null;
  // W17-B2: whether a tutor answer's speaker button uses the server voice.
  const serverVoice = open && (await familyPageRead(page, (db) => serverVoiceReady(db, page.session.accountId)));
  // M2-7 (C281): the microphone only with the parent's voice consent and the module on, with the seconds left of the day.
  const voice =
    open && page.consents.voice_practice && switchOn(switches, 'voice_input') ? { secondsLeft: (await familyPageRead(page, (db) => voiceDay(db, page.session.accountId, child.childId, indiaDate()))).left } : null;
  // The tutor stays on the subject it teaches (every subject, for an all-subject tutor).
  const teaches = (s: string) => !!chosen && (chosen.subject === null || chosen.subject === s);
  const tutor = chosen && teaches(subject) ? { key: chosen.key, name: chosen.name } : null;
  const hrefOf = (s: string) => `/family/ask?subject=${encodeURIComponent(s)}${chosen && teaches(s) ? `&tutor=${encodeURIComponent(chosen.key)}` : ''}`;
  const w = familyWords(lang, [...UNDERSTAND_KEYS, ...TUTOR_KEYS, 'fam.tutors.chattingWith', 'fam.tutors.change', 'fam.tutors.callWith', 'fam.call.tutorDefault', 'fam.tutor.askShort', ...(voice ? VOICE_KEYS : [])] as MessageKey[]);
  // W16-B5: "Call <tutor>" in the composer, only when the call is switched on and the child may speak.
  const call =
    voice && parts.call ? { href: `/family/call?${tutor ? `tutor=${encodeURIComponent(tutor.key)}&` : ''}subject=${encodeURIComponent(subject)}`, label: fill(w['fam.tutors.callWith'], { name: tutor?.name ?? w['fam.call.tutorDefault'] }) } : null;
  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      <SubPageHeader back="/family" backLabel={t(lang, 'fam.nav.home')} kicker={classText((k) => t(lang, k), child.classLevel)} title={t(lang, 'fam.tab.ask')} subject={subject} wide
        aside={
          parts.hall ? (
            <Link href="/family/tutors" data-tutors-link className="fam-press inline-flex min-h-[44px] items-center rounded-full bg-white px-4 text-sm font-bold text-ink ring-1 ring-ink/10">
              {t(lang, 'fam.tutors.nav')}
            </Link>
          ) : undefined
        }
      />
      <main data-ask-main className="relative mx-auto -mt-8 flex w-full max-w-none flex-1 flex-col gap-4 px-2 pb-[calc(var(--fam-bottom,0px)+5.25rem)] sm:px-3 lg:max-w-[68rem]">
        {!on ? (
          <p data-ask-off className="fam-surface bg-white p-5 text-base font-semibold text-slate">
            {offMessage(switches, 'understand', lang) ?? t(lang, 'fam.understand.off')}
          </p>
        ) : (
          <>
            <SubjectStrip lang={lang} label={t(lang, 'fam.study.subjects')} subjects={subjects} current={subject} hrefOf={hrefOf} locked={(s) => !subjectAccess(child, s, openToAll).open} />
            {open ? (
              <TutorWindow w={w} subject={subject} tone={subject} voice={voice} files={files} homework={switchOn(switches, 'homework')} serverVoice={serverVoice} follow pageScroll tutor={tutor} call={call} welcome={t(lang, 'fam.ask.lead')} />
            ) : (
              <p data-family-locked className="fam-surface bg-white p-5 text-base text-slate">
                {t(lang, 'fam.subject.notOpen')}
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
