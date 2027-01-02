import { familyClaims } from '@/lib/family/db';
import { redirect } from 'next/navigation';
import { DataSaverSwitch } from '@/components/family/offline/DataSaverSwitch';
import { PackButton } from '@/components/family/offline/PackButton';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import { SyllabusList, type SyllabusListChapter } from '@/components/family/SyllabusList';
import { StatusBadge } from '@/components/family/StatusBadge';
import { childSubjects, readFamilyCatalog } from '@/lib/family/catalog';
import { chapterFitsClass, readableChapters } from '@/lib/family/chapter-store';
import { listRequests, readSourceModes, requestStudyStatus, sourceShown } from '@/lib/family/chapter-requests';
import { readOwnSyllabus } from '@/lib/family/child-syllabus';
import { isPrePrimary, syllabusBoardOf } from '@/lib/family/children';
import { classText, fill } from '@/lib/family/fill';
import { openSubjects } from '@/lib/family/learning';
import { subjectAccess, visibleSections } from '@/lib/family/modules';
import { readFamilySwitches, switchOn } from '@/lib/family/flags';
import { indiaDate } from '@/lib/time/india';
import { OFFLINE_KEYS } from '@/lib/family/offline-words';
import { chapterPacks } from '@/lib/family/pack';
import { STUDY_STATUS_KEY } from '@/lib/family/study-status';
import { SchoolSyllabus } from '@/components/family/SchoolSyllabus';
import { StudySearch } from '@/components/family/StudySearch';
import { StudySections } from '@/components/family/StudySections';
import { SubjectStrip } from '@/components/family/SubjectStrip';
import { SEARCH_KEYS } from '@/lib/family/search-words';
import { waitingBySubject } from '@/lib/family/quiz';
import { servedQuizCards } from '@/lib/family/quiz-served';
import { TonightPractice } from '@/components/family/TonightPractice';
import { TEST_LIST_KEYS, TestList } from '@/components/family/school-test/TestList';
import { childOnlineTests } from '@/lib/family/online-tests';
import { activeLinks, childSchoolSyllabus, schoolBooksFor, schoolStudyOf, schoolSyllabusSubjects } from '@/lib/family/school';
import { familyPageRead, firstStepsNext, requireFamilyPage } from '@/lib/family/server';
import { UNDERSTAND_KEYS } from '@/lib/family/understand-words';
import { bookFor, bookHref, isBorrowed } from '@/lib/family/books';
import { readerAssets } from '@/lib/family/reader-assets';
import { familyWords } from '@/lib/family/words';
import { t, type MessageKey } from '@/lib/i18n';

// Study (M1-5, C251): the child's subject, its chapters and topics from the catalog released to everyone for the
// child's class. Nursery, LKG and UKG (C263) see a plain note: their module comes later.
// C651: the tutor is the Ask tab, so nothing is pinned over the chapters. The other areas (English, Tech Lab, Draw,
// Future) are one tap each at the top of this page, for every class.
// W6-A (C395): the subject strip, then the chapters as one accordion (a row per chapter; inside it the topics, the
// worksheets, the published chapter to read and hear, the offline pack). A chapter the parent asked for is a row of the
// same list with its badge.

// The subject tabs are the subjects of the child's class (C264): the stage's school subjects and whatever the catalog
// holds for the class, the free one first once claimed.

export default async function FamilyStudyPage({ searchParams }: { searchParams: { subject?: string; tutor?: string; chapter?: string } }) {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const next = firstStepsNext(page);
  if (next) redirect(next);
  const child = page.child!;
  const lang = page.childLang;
  // The tutor was on this page until C651: a link kept from then opens Ask.
  if (searchParams.tutor && !isPrePrimary(child.classLevel)) redirect(`/family/ask?${new URLSearchParams({ ...(searchParams.subject ? { subject: searchParams.subject } : {}), tutor: searchParams.tutor })}`);
  const kicker = classText((k) => t(lang, k), child.classLevel);
  const switches = await familyPageRead(page, (db) => readFamilySwitches(db, page.session.accountId));
  const areas = (
    <StudySections
      label={t(lang, 'fam.study.areas')}
      sections={visibleSections((flag) => switchOn(switches, flag))}
      names={{ english: t(lang, 'fam.study.area.english'), tech: t(lang, 'fam.tab.tech'), draw: t(lang, 'fam.tab.draw'), future: t(lang, 'fam.tab.future') }}
    />
  );
  if (isPrePrimary(child.classLevel)) {
    return (
      <div lang={lang} className="flex min-h-screen flex-col">
        <SubPageHeader back="/family" backLabel={t(lang, 'fam.nav.home')} kicker={kicker} title={t(lang, 'fam.study.title')} tone="ink" />
        <main className="relative mx-auto -mt-8 flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pb-24">
          {areas}
          <p data-pre-primary className="fam-card bg-white p-5 text-base text-slate">
            {t(lang, 'fam.study.prePrimary')}
          </p>
        </main>
      </div>
    );
  }
  const board = syllabusBoardOf(child);
  // C298: subjects Control opens to every child (the pilot's EVS) stay open whatever the free subject is.
  const [ofChild, openToAll, links] = await familyPageRead(page, async (db) => [await childSubjects(db, child), await openSubjects(db), await activeLinks(db, page.session.accountId)] as const);
  // The school's own syllabus (C230-AA), for a child matched to a connected school's student: every subject the school
  // wrote chapters for has its tab (C720), whatever the child's board lists.
  const atSchool = links.length ? await childSchoolSyllabus(familyClaims(page.session), links, child.childId) : null;
  const subjects = [...new Set([...ofChild, ...schoolSyllabusSubjects(atSchool)])];
  const requested = subjects.find((s) => s === searchParams.subject);
  const subject = requested ?? (child.freeSubject && subjects.includes(child.freeSubject) ? child.freeSubject : subjects[0]);
  const access = subjectAccess(child, subject, openToAll);
  // S3 (C376): the parent's choice of source for this subject (none: every source shown), the child's chapter requests
  // (the missing-chapter queue behind the Received and Digitizing badges), and the chapters that can be opened.
  // One after the other: each read holds a savepoint on the family's single connection.
  const [modes, requests] = await familyPageRead(page, async (db) => {
    const m = await readSourceModes(db, page.session.accountId, child.childId);
    return [m, await listRequests(db, page.session.accountId, child.childId)] as const;
  });
  const mode = modes[subject];
  const readable = access.open ? await familyPageRead(page, (db) => readableChapters(db, { board, classLevel: child.classLevel, subject, childId: child.childId })) : [];
  const subjectRequests = requests.filter((r) => r.subject === subject);
  const catalog = access.open && sourceShown(mode, 'catalog') ? await familyPageRead(page, (db) => readFamilyCatalog(db, { board, classLevel: child.classLevel, subject, lang })) : null;
  // C230-AB: the syllabus the parent saved for this child and subject, below the board's catalog when there is one.
  // Each line opens Understand as a typed question about it.
  const own = access.open && sourceShown(mode, 'parent') ? await familyPageRead(page, (db) => readOwnSyllabus(db, page.session.accountId, child.childId, subject)) : null;
  const ownHref = (itemId: string) => `/family/understand?kind=own&key=${encodeURIComponent(itemId)}`;
  const school = access.open && sourceShown(mode, 'school') ? schoolStudyOf(atSchool, subject) : { chapters: null, tonight: [] };
  // C561: the book the child's school reads for this class, in place of the board's book.
  const schoolBooks = access.open && links.length ? await schoolBooksFor(familyClaims(page.session), links, child.childId) : [];
  // AQ-4 (C365): the school's online tests for the child's class, coming up or open now, whatever the subject chosen.
  const tests = links.length ? await childOnlineTests(familyClaims(page.session), links, child.childId) : [];
  const schoolChapters = school.chapters;
  // M2-9 (C283): a pack downloads only for the child's free subject, with the parent's consent (the pack route checks
  // both too).
  const offline = switchOn(switches, 'offline') && switchOn(switches, 'understand');
  const packs = offline && catalog && page.consents.study_core && (child.freeSubject === subject || openToAll.includes(subject)) ? new Map((await familyPageRead(page, (db) => chapterPacks(db, { accountId: page.session.accountId, child }, subject))).map((p) => [p.chapter.key, p])) : null;
  const ow = offline ? familyWords(lang, OFFLINE_KEYS) : {};
  // M2-4 (C278): a Worksheet action per topic while the module is switched on.
  const worksheets = access.open && switchOn(switches, 'worksheets');
  const tone = subject;
  // W22-S1: the quizzes waiting in each subject (never taken, or a review due), shown as a badge on the subject's chip.
  const waiting = waitingBySubject(await familyPageRead(page, (db) => servedQuizCards(db, { accountId: page.session.accountId, childId: child.childId }, indiaDate(), { all: true })));

  const readerHref = (key: string) => `/family/study/chapter/${encodeURIComponent(key)}`;
  const readerLabel = t(lang, 'fam.study.openChapter');
  const catalogKeys = new Set(catalog?.chapters.map((c) => c.key) ?? []);
  const readableByKey = new Map(readable.map((c) => [c.key, c]));
  // Every chapter listed from the catalog is released to everyone. "Published" is a staff word: a family sees no badge on a
  // chapter it can open, only on one it asked for (below).
  const publishedBadge = undefined;
  type CatalogChapter = NonNullable<typeof catalog>['chapters'][number];
  const catalogRow = (c: CatalogChapter): SyllabusListChapter => {
      const pack = packs?.get(c.key);
      return {
        key: c.key,
        title: c.title,
        href: `/family/understand?kind=chapter&key=${encodeURIComponent(c.key)}`,
        hrefLabel: t(lang, 'fam.study.understandChapter'),
        reader: readableByKey.has(c.key) ? { href: readerHref(c.key), label: readerLabel } : undefined,
        status: publishedBadge,
        extra: pack && pack.topics.length > 0 ? <PackButton w={ow} lang={lang} childId={child.childId} chapterKey={c.key} chapterTitle={c.title} bytes={pack.bytes} missing={pack.missing.length} /> : undefined,
        topics: c.topics.map((tp) => ({
          key: tp.key,
          title: tp.title,
          href: `/family/understand?kind=topic&key=${encodeURIComponent(tp.key)}`,
          worksheet: worksheets ? { href: `/family/study/worksheet/${encodeURIComponent(tp.key)}`, label: t(lang, 'fam.worksheet.action'), ariaLabel: fill(t(lang, 'fam.worksheet.openFor'), { topic: tp.title }) } : undefined,
        })),
      };
  };
  // The child's book (founder, 9 Nov 2026; src/lib/family/books.ts): its chapters first, in the book's order. One tap opens
  // the chapter with its written lessons (C648): the syllabus's own lines for that chapter, which asked the tutor, are not
  // listed beside them.
  const book = access.open && sourceShown(mode, 'catalog') ? bookFor({ board, classLevel: child.classLevel, subject, schoolBooks }) : null;
  // C718: the NCERT book read because the child's own board has none here stands under its own heading, which says so,
  // after the board's own chapters.
  const borrowed = !!book && isBorrowed(book, board);
  const inBook = new Set(book?.chapters.flatMap((c) => c.catalogKey ?? []) ?? []);
  const bookRows = (book?.chapters ?? []).map((bc): SyllabusListChapter => ({ key: bc.key, title: bc.title[lang === 'hi' ? 'hi' : 'en'], reader: { href: bookHref(bc.key), label: readerLabel }, status: publishedBadge, topics: [] }));
  const rows: SyllabusListChapter[] = [
    ...(borrowed ? [] : bookRows),
    // A school's own book is the whole syllabus of its subject (C561): the board's catalog chapters are not added under it.
    ...(book?.audience === 'school' ? [] : (catalog?.chapters ?? []).filter((c) => !inBook.has(c.key)).map(catalogRow)),
    // S1 (C374), S3 (C376): a published chapter to read and hear that is not in the catalog (the parent's own, the showcase).
    // Only the child's own chapters, and published ones of this class: a trial or test chapter of another class (or with
    // no class) is not listed (founder, 16 Nov: the list showed a harness chapter and mixed classes).
    ...readable
      .filter((c) => !catalogKeys.has(c.key) && (c.own || chapterFitsClass(c.key, child.classLevel)))
      .map((c): SyllabusListChapter => ({ key: c.key, title: c.title[lang === 'hi' ? 'hi' : 'en'], reader: { href: readerHref(c.key), label: readerLabel }, status: publishedBadge, topics: [] })),
    // S3 (C376): the chapters the parent asked for, with the queue's badge (Received, Digitizing) or "Not possible".
    ...subjectRequests.map((r): SyllabusListChapter => {
      const st = requestStudyStatus(r.status);
      return {
        key: `request:${r.requestId}`,
        title: r.title,
        mark: 'dot',
        data: 'data-chapter-requests',
        topics: [],
        status: st ? <StatusBadge status={st} label={t(lang, STUDY_STATUS_KEY[st])} /> : <span className="shrink-0 text-sm font-semibold text-slate">{t(lang, 'fam.request.declined')}</span>,
      };
    }),
  ];
  const tabHref = (s: string) => `/family/study?subject=${s}`;
  const w = familyWords(lang, [...UNDERSTAND_KEYS, 'fam.school.syllabusTitle', 'fam.school.syllabusAsk', 'fam.school.tonightTitle', 'fam.school.tonightLead', 'fam.school.tonightAsk'] as MessageKey[]);
  // C657: with a book on this page, the reader's script and style are fetched while the child chooses (and the server
  // that sends them is woken), so the chapter tapped next opens without waiting for them.
  const warm = book ? readerAssets() : null;
  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      {warm && <link rel="prefetch" href={warm.js} as="script" />}
      {warm && <link rel="prefetch" href={warm.css} as="style" />}
      <SubPageHeader back="/family" backLabel={t(lang, 'fam.nav.home')} kicker={kicker} title={t(lang, 'fam.study.title')} subject={subject} wide />
      <main data-study-main className="relative mx-auto -mt-8 flex w-full max-w-none flex-1 flex-col gap-4 px-2 pb-[calc(var(--fam-bottom,0px)+5.25rem)] sm:px-3 lg:max-w-[68rem]">
        <StudySearch w={familyWords(lang, SEARCH_KEYS)} />
        {areas}
        <SubjectStrip lang={lang} label={t(lang, 'fam.study.subjects')} subjects={subjects} current={subject} hrefOf={tabHref} locked={(s) => !subjectAccess(child, s, openToAll).open} waiting={waiting} />
        <TestList w={familyWords(lang, TEST_LIST_KEYS)} lang={lang} tests={tests} />
        {!access.open ? (
          <p data-family-locked className="fam-surface bg-white p-5 text-base text-slate">
            {t(lang, 'fam.subject.notOpen')}
          </p>
        ) : (
          <>
            {school.tonight.length > 0 && <TonightPractice w={w} topics={school.tonight} tone={tone} />}
            {rows.length > 0 && <SyllabusList id="fam-chapters" title={t(lang, 'fam.study.chapters')} tone={subject} chapters={rows} openKey={searchParams.chapter} />}
            {borrowed && <SyllabusList id="fam-ncert" title={t(lang, 'fam.study.ncert')} note={t(lang, 'fam.study.ncertNote')} tone={subject} chapters={bookRows} />}
            {schoolChapters && <SchoolSyllabus w={w} chapters={schoolChapters} tone={tone} />}
            {own && (
              <SyllabusList
                id="fam-own-syllabus"
                title={t(lang, 'fam.syllabus.yours')}
                tone={subject}
                chapters={own.chapters.map((c) => ({ title: c.title, href: ownHref(c.itemId), hrefLabel: t(lang, 'fam.study.understandChapter'), topics: c.topics.map((tp) => ({ title: tp.title, href: ownHref(tp.itemId) })) }))}
              />
            )}
            {!catalog && !own && !book && !schoolChapters && (
              <p data-family-no-catalog className="fam-surface bg-white p-5 text-base text-slate">
                {t(lang, 'fam.study.noCatalog')}
              </p>
            )}
            {offline && <DataSaverSwitch w={ow} />}
          </>
        )}
      </main>
    </div>
  );
}
