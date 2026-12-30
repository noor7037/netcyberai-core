import { notFound, redirect } from 'next/navigation';
import { BookChapter } from '@/components/family/book/BookChapter';
import { DrawItCard } from '@/components/family/draw/templates/DrawItCard';
import { drawAllowed } from '@/lib/family/draw-done';
import { DRAW_MODULE, templateForChapter } from '@/lib/family/draw-templates';
import { DRAW_TEMPLATE_KEYS } from '@/lib/family/draw-template-words';
import { requestSchoolBooks } from '@/lib/family/school';
import { familyClaims } from '@/lib/family/db';
import { bookChapter, bookFor, readerSrc } from '@/lib/family/books';
import { loadChildSettings } from '@/lib/family/child-settings';
import { isPrePrimary, syllabusBoardOf } from '@/lib/family/children';
import { readFamilySwitches, switchOn } from '@/lib/family/flags';
import { openSubjects } from '@/lib/family/learning';
import { LESSON_ID } from '@/lib/family/lesson-link';
import { subjectAccess } from '@/lib/family/modules';
import { photoGate } from '@/lib/family/photo-gate';
import { familyPageRead, firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { isSubject } from '@/lib/family/subjects';
import { WORD_MENU_KEYS } from '@/lib/family/word-menu-words';
import { TUTOR_READS_FILES } from '@/lib/family/tutor-shape';
import { tutorParts } from '@/lib/family/tutor-parts';
import { TUTOR_KEYS } from '@/lib/family/tutor-words';
import { UNDERSTAND_KEYS } from '@/lib/family/understand-words';
import { voiceDay } from '@/lib/family/voice';
import { serverVoiceReady } from '@/lib/family/voice-out';
import { VOICE_KEYS } from '@/lib/family/voice-words';
import { familyWords } from '@/lib/family/words';
import { indiaDate } from '@/lib/time/india';
import { chapterData, readerAssets } from '@/lib/family/reader-assets';
import { t } from '@/lib/i18n';

// A chapter of the child's book in the NetCyberAI chapter reader (founder, 9 Nov 2026): topic by topic, with its
// diagrams, the labs inside the lessons, the topic checks and the chapter test, in the child's language (the reader's
// own switch changes it). The reader is served to signed-in families only (/family/learn/...) and framed here (W22-S2:
// BookChapter) under a slim bar with the tutor's face, which also plays the reader's voice and opens the tutor over the
// chapter; the tab dock steps aside (FamilyTabs) so the reader has the screen. Only a chapter of the book for this
// child's board, class and subject. The tutor has the chapter page's own gates: the 'understand' switch, the subject
// open to this child, the voice and photo gates.
export const dynamic = 'force-dynamic';

export default async function BookChapterPage({ params, searchParams }: { params: { key: string }; searchParams?: { part?: string; topic?: string } }) {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  const child = page.child!;
  if (isPrePrimary(child.classLevel)) redirect('/family/study');
  const found = bookChapter(decodeURIComponent(params.key));
  if (!found) notFound();
  // C561: a chapter of the book the child's school adopted is theirs too (read only for a school book's chapter).
  const schoolBooks = found.book.audience === 'school' ? await requestSchoolBooks(familyClaims(page.session), child.childId) : [];
  const mine = bookFor({ board: syllabusBoardOf(child), classLevel: child.classLevel, subject: found.book.subject, schoolBooks });
  if (!mine || mine.id !== found.book.id) notFound();
  const lang = page.childLang;
  const title = found.chapter.title[lang === 'hi' ? 'hi' : 'en'];
  const subject = isSubject(found.book.subject) ? found.book.subject : null;
  const [switches, openToAll] = await familyPageRead(page, (db) => Promise.all([readFamilySwitches(db, page.session.accountId), openSubjects(db)]));
  const tutorOn = !!subject && switchOn(switches, 'understand') && subjectAccess(child, subject, openToAll).open;
  const spoken =
    page.consents.voice_practice && switchOn(switches, 'voice_input') ? { secondsLeft: (await familyPageRead(page, (db) => voiceDay(db, page.session.accountId, child.childId, indiaDate()))).left } : null;
  const voice = tutorOn ? spoken : null;
  // C673: a written answer can be spoken and is checked with stars, in every subject. Without the parent's yes to
  // speaking the microphone says so; the server checks all of it again.
  const answers = { check: switchOn(switches, 'understand') && page.consents.study_core, mic: spoken ?? (switchOn(switches, 'voice_input') ? ('ask' as const) : null) };
  // W16-B5: "Call <tutor>" in the chapter's tutor window: the call opens on this chapter (and the topic the child is on).
  const callOn = voice !== null && tutorParts(switches).call;
  const files = tutorOn && TUTOR_READS_FILES && (await familyPageRead(page, (db) => photoGate(db, page.session.accountId, child))) === null;
  const w = familyWords(lang, ['fam.book.ask', 'fam.tutor.readAloud', 'fam.tutor.pause', 'fam.tutor.resume', 'fam.tutor.readPercent', 'fam.voiceOut.phone', ...WORD_MENU_KEYS, ...(tutorOn ? [...UNDERSTAND_KEYS, ...TUTOR_KEYS] : []), ...(voice ? VOICE_KEYS : []), ...(callOn ? (['fam.tutors.callWith', 'fam.call.tutorDefault'] as const) : [])]);
  // C654: the server voice reads the book when Control has set one up.
  const serverVoice = await familyPageRead(page, (db) => serverVoiceReady(db, page.session.accountId));
  // The reader keeps the child's place and what was read on this device, under this child's id (the address carries it).
  // W23: the child's "follow the voice" switch reaches the reader in its address.
  const settings = await familyPageRead(page, (db) => loadChildSettings(db, page.session.accountId, child.childId));
  // W24: ?part=test opens the chapter's own test (the Quizzes page's chapter tests); the reader takes "~test" after the chapter.
  // C648: ?topic=t03 opens that lesson, which the reader takes the same way.
  const part = searchParams?.part === 'test' ? '~test' : searchParams?.topic && LESSON_ID.test(searchParams.topic) ? `~${searchParams.topic}` : '';
  // C514: the chapter's own drawing template (by the book chapter's key or its catalog chapter), when the board is on.
  const drawing = switchOn(switches, DRAW_MODULE) ? templateForChapter([found.chapter.key, found.chapter.catalogKey], child.classLevel) : null;
  const drawOpen = drawing && drawing.parentGate ? await familyPageRead(page, (db) => drawAllowed(db, page.session.accountId, child.childId)) : true;
  const src = `${readerSrc(found.book, found.chapter, lang).replace('#', `&host=family&child=${encodeURIComponent(child.childId)}${settings.autoScroll ? '' : '&follow=0'}#`)}${part}`;
  // C657: the reader's script, style and this chapter's data are asked for now, beside the reader's own page, instead of
  // one after another once it has loaded; the reader then finds them in the phone's cache.
  const assets = readerAssets();
  return (
    <div lang={lang}>
      {assets && <link rel="preload" href={assets.js} as="script" />}
      {assets && <link rel="preload" href={assets.css} as="style" />}
      {chapterData(found.book, found.chapter).map((href) => (
        <link key={href} rel="preload" href={href} as="fetch" crossOrigin="anonymous" />
      ))}
      <BookChapter
        src={src}
        title={title}
        chapterKey={found.chapter.key}
        subject={subject ?? 'science'}
        back={{ href: `/family/study?subject=${found.book.subject}`, label: t(lang, 'fam.study.title') }}
        w={w}
        serverVoice={serverVoice}
        childName={child.firstName}
        tutor={tutorOn ? { voice, files, homework: switchOn(switches, 'homework'), call: callOn } : null}
        answers={answers}
        draw={
          drawing ? (
            <DrawItCard variant="pill" childId={child.childId} classLevel={child.classLevel} lang={lang === 'hi' ? 'hi' : 'en'} template={drawing} subject={found.book.subject} allowed={drawOpen} w={familyWords(lang, DRAW_TEMPLATE_KEYS)} />
          ) : null
        }
      />
    </div>
  );
}
