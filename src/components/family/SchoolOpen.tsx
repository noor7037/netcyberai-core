'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import type { OpenSchool } from '@/lib/family/school';
import { fill, type Words } from '@/lib/family/fill';
import { familyApi } from './client';
import { ExamTimetable } from './ExamTimetable';
import { SchoolFees } from './SchoolFees';
import { EventAnswerButtons, SchoolPtm, TellSchool } from './parent/LazyLearning';
import { EventList, HomeworkList, leftWords, NoticeList, PulseList, Timetable } from './SchoolSection';
import { SchoolText } from './SchoolText';
import { LinkRow } from './ui/LinkRow';

// The school's everyday part for one child, without the parent PIN (C685): today's mark, the daily message and its
// answer, homework, notices, fees, a meeting to book, then the dates and the timetable. What a parent looks at every
// day opens in one tap; results open only where the school lets children see them, and the rest is in the parent area.
// For a child who has left (C712): their last day, the fees and receipts, and where the results open.
const CARD = 'fam-card fam-section fam-rise bg-white';

export function SchoolOpen({ w, lang, childId, school, today }: { w: Words; lang: 'en' | 'hi'; childId: string; school: OpenSchool; today: string }) {
  const { linkId, child: c } = school;
  // What this page shows is now seen (C338). Results are not shown here: they stay new until they are opened.
  useEffect(() => {
    void familyApi('/api/family/school/seen', 'POST', { linkId, kinds: ['homework', 'notices'] });
  }, [linkId]);
  return (
    <div data-school-open={c.studentId} className="flex flex-col gap-4">
      <section className={CARD}>
        <h2 className="fam-h2 text-slate">
          <SchoolText text={school.schoolName} />
        </h2>
        <p className="text-base font-semibold text-slate" data-school-left={c.left ? '' : undefined}>
          {c.left ? leftWords(w, lang, c.left) : fill(w['fam.school.today'], { mark: w[`fam.school.mark.${c.today ?? 'none'}`] })}
          {c.markedDays > 0 ? ` · ${fill(w['fam.school.present'], { present: c.presentDays, marked: c.markedDays })}` : ''}
        </p>
        {c.pulse && <PulseList w={w} lang={lang} linkId={linkId} studentId={c.studentId} pulse={c.pulse} />}
        {!c.left && <TellSchool w={w} lang={lang} linkId={linkId} studentId={c.studentId} today={today} />}
      </section>
      {(c.homework || c.notices) && (
        <section className={CARD}>
          {c.homework && <HomeworkList w={w} lang={lang} items={c.homework} />}
          {c.notices && <NoticeList w={w} lang={lang} items={c.notices} />}
        </section>
      )}
      <section className={CARD}>
        <SchoolFees w={w} lang={lang} childId={childId} />
      </section>
      {!c.left && (
        <section className={CARD}>
          <SchoolPtm
            w={w}
            lang={lang}
            linkId={linkId}
            studentId={c.studentId}
            instead={
              <Link href="/family/parent#school" data-ptm-cancel-pin className="inline-flex min-h-[44px] items-center self-start font-semibold text-ink underline underline-offset-2">
                {w['fam.school.ptmCancelPin']}
              </Link>
            }
          />
          {c.events && <EventList w={w} lang={lang} items={c.events} answer={(e) => e.canAnswer && <EventAnswerButtons w={w} linkId={linkId} studentId={c.studentId} eventId={e.eventId} first={e.answer} />} />}
          {c.examSchedule && <ExamTimetable w={w} lang={lang} papers={c.examSchedule} />}
          {c.timetable && <Timetable w={w} lang={lang} periods={c.timetable} />}
        </section>
      )}
      {school.results && (
        <div onClick={() => school.results === 'open' && void familyApi('/api/family/school/seen', 'POST', { linkId, kinds: ['results'] })}>
          <LinkRow href={school.results === 'open' ? '/family/results' : '/family/parent#school'} icon={school.results === 'open' ? 'chart' : 'lock'} card data-school-results-row={school.results}>
            {school.results === 'open' ? w['fam.school.results'] : w['fam.school.resultsPin']}
          </LinkRow>
        </div>
      )}
    </div>
  );
}
