import { redirect } from 'next/navigation';
import Link from 'next/link';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import { CallView } from '@/components/family/call/CallView';
import { ReleaseCallMic } from '@/components/family/call/ReleaseCallMic';
import { callPlaceOf, callScope, callSubject } from '@/lib/family/call-context';
import { callTutorName, CALL_KEYS } from '@/lib/family/call-words';
import { familyClaims } from '@/lib/family/db';
import { findTutor, isTutorKey, loadHall } from '@/lib/family/tutors';
import { classSubjects } from '@/lib/family/catalog';
import { isPrePrimary, syllabusBoardOf } from '@/lib/family/children';
import { offMessage, readFamilySwitches, switchOn } from '@/lib/family/flags';
import { familyPageRead, firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { requestSchoolBooks } from '@/lib/family/school';
import { voiceDay } from '@/lib/family/voice';
import { familyWords } from '@/lib/family/words';
import { indiaDate } from '@/lib/time/india';
import { t, type MessageKey } from '@/lib/i18n';

// The call (W16-A4): a child talks to a tutor by voice and hears the answer, with captions. The same gate as the
// microphone in Study: Class 1 or above, the parent's yes to learning and to speaking, the voice module on; the day's
// speaking seconds are the microphone's own. `?tutor=` names the tutor (its name, or "Your tutor"), `?chapter=` (and `?topic=`) the
// chapter the child had open when they tapped Call, kept only when it is a chapter of this child's own book (the same check
// chat makes), so the tutor teaches from it; `?subject=` the
// subject the questions are asked in (the child's own subjects; otherwise the free one, else the first). Without the
// gate the page says why in the microphone's own words and goes back to Study; nothing is recorded.
export const dynamic = 'force-dynamic';

export default async function FamilyCallPage({ searchParams }: { searchParams: { tutor?: string; subject?: string; chapter?: string; topic?: string } }) {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  const child = page.child!;
  const lang = page.childLang;
  const refuse = (key: MessageKey, custom: string | null = null) => (
    <div lang={lang} className="flex min-h-screen flex-col">
      <SubPageHeader back="/family/study" backLabel={t(lang, 'fam.tab.study')} title={t(lang, 'fam.call.title')} tone="ink" />
      <main className="relative mx-auto -mt-8 flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pb-24">
        <ReleaseCallMic />
        <p data-call-refused role="status" className="fam-card bg-white p-5 text-base text-slate">
          {custom ?? t(lang, key)}
        </p>
        <Link href="/family/study" className="fam-press inline-flex min-h-[44px] items-center self-start rounded-2xl px-1 font-bold text-ink underline decoration-saffron decoration-2 underline-offset-4">
          {t(lang, 'fam.tab.study')}
        </Link>
      </main>
    </div>
  );
  if (isPrePrimary(child.classLevel)) return refuse('fam.voice.err.not_for_class');
  const [switches, subjects] = await familyPageRead(page, async (db) =>
    Promise.all([readFamilySwitches(db, page.session.accountId), classSubjects(db, { board: syllabusBoardOf(child), classLevel: child.classLevel, stream: child.stream })])
  );
  // W16-B5: the call has its own switch in Control → Apps (tutor_call): off, the route says so in Control's words if it set
  // some, else in ours, and nothing is recorded.
  if (!switchOn(switches, 'tutor_call')) return refuse('fam.call.off', offMessage(switches, 'tutor_call', lang));
  if (!page.consents.voice_practice) return refuse('fam.voice.err.consent_required');
  if (!switchOn(switches, 'voice_input') || !switchOn(switches, 'understand')) return refuse('fam.voice.err.off');
  // The tutor the call is with (W16-B5): its name from the Tutor Hall, while the Hall is on; a tutor that is gone, or a Hall
  // that is off, leaves "Your tutor" and no persona. A subject tutor opens its own subject unless the link names one.
  // C511: the Hall and the day's speaking seconds are read together; nothing is read for the realtime leg (not used).
  const [hall, day] = await Promise.all([
    isTutorKey(searchParams.tutor) && switchOn(switches, 'tutor_hall') ? loadHall(familyClaims(page.session), (fn) => familyPageRead(page, fn), page.session.accountId, lang) : null,
    familyPageRead(page, (db) => voiceDay(db, page.session.accountId, child.childId, indiaDate())),
  ]);
  const tutor = hall && isTutorKey(searchParams.tutor) ? findTutor(hall, searchParams.tutor) : null;
  // A chapter named in the link: its subject is the call's subject unless the link names another one.
  const asked = callPlaceOf(searchParams.chapter, searchParams.topic);
  const askedSubject = asked ? callSubject(asked) : null;
  const subject = subjects.find((s) => s === searchParams.subject) ?? subjects.find((s) => s === askedSubject) ?? subjects.find((s) => s === tutor?.subject) ?? (child.freeSubject && subjects.includes(child.freeSubject) ? child.freeSubject : subjects[0]);
  if (!subject) return refuse('fam.understand.off');
  // The place is kept only when it is this child's own (their board, class and subject's book, a topic that is in it).
  const where = asked && (await callScope(child, await requestSchoolBooks(familyClaims(page.session), child.childId).catch(() => [] as string[]), asked, subject).catch(() => null)) ? asked : null;
  const w = familyWords(lang, [...CALL_KEYS, `fam.subject.${subject}` as MessageKey]);
  return (
    <CallView
      w={w}
      lang={lang === 'hi' ? 'hi' : 'en'}
      subject={subject}
      tutorName={tutor?.name ?? t(lang, callTutorName(searchParams.tutor))}
      tutorKey={tutor?.key ?? null}
      where={where}
      secondsLeft={day.left}
      endHref={where ? `/family/study/book/${encodeURIComponent(where.key)}` : `/family/study?subject=${encodeURIComponent(subject)}${tutor ? `&tutor=${encodeURIComponent(tutor.key)}` : ''}`}
    />
  );
}
