'use client';

import type { ReactNode } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { examTypeName, offeredExamTypes, OTHER_EXAM_TYPE } from '@/lib/contracts/exam-types';
import type { ExamsScreen, ExamSummary, PaperSummary } from '@/lib/exams/exams';
import { examJourney, isPublishedExam, STEP_IDS, type StepId } from '@/lib/exams/journey';
import type { PaperExtras } from '@/lib/exams/paper-extras';
import { CandidatesPanel } from '@/components/marking/CandidatesPanel';
import { MakeEveryPaper } from '@/components/papers/MakeEveryPaper';
import { ExamJourneyBar } from './ExamJourneyBar';
import { emptyPaper, PaperRow, type PaperForm } from './PaperForm';
import { PRIMARY, SECTION, TAP } from './SchemeParts';
import { dayWords } from './exam-format';

// One exam on its own steps (C578): the same six steps as the list's bar, each a section of the page (?step=). Plan: the
// exam's name, type and who sits it. Papers: one for each class and subject. Check copies: for each paper, the two ways
// (by hand, or scan and the AI suggests); the teacher confirms every AI-suggested mark before anyone sees it. Review:
// each class's result and the AI-marked copies waiting for a check. Publish and Report cards: where a class is published
// and its report cards are made. Everything here existed on the exams list; it is only gathered by step.

type Labels = Record<StepId, string>;
type States = { done: string; current: string; todo: string };

export function ExamDetail({
  exam,
  data,
  parts,
  step,
  labels,
  states,
  extras,
  busy,
  adding,
  baseHref,
  onAdding,
  onAdd,
  onRemovePaper,
  onRemove,
  onType,
}: {
  exam: ExamSummary;
  data: ExamsScreen;
  parts: { key: string; name: string }[];
  step: StepId;
  labels: Labels;
  states: States;
  extras: Record<string, PaperExtras>;
  busy: boolean;
  adding: PaperForm | null;
  baseHref: string;
  onAdding: (paper: PaperForm | null) => void;
  onAdd: (paper: PaperForm) => void;
  onRemovePaper: (paperId: string) => void;
  onRemove: () => void;
  onType: (examType: string) => void;
}) {
  const { t, lang } = useT();
  const journey = examJourney(exam.papers);
  const published = isPublishedExam(exam.papers);
  const open = exam.status === 'open' && !published;
  const classes = [...new Map(exam.papers.map((p) => [p.classId, p.className])).entries()];
  const publishedClass = (classId: string) => exam.papers.some((p) => p.classId === classId && p.published);
  const anyMarks = exam.papers.some((p) => p.hasMarks);
  const online = exam.papers.some((p) => extras[p.paperId]?.online);
  const hrefs = Object.fromEntries(STEP_IDS.map((id) => [id, `${baseHref}&step=${id}`])) as Record<StepId, string>;
  const paperTitle = (p: PaperSummary) => `${p.className} · ${p.subjectName}`;
  const onlineBadge = (p: PaperSummary) => (extras[p.paperId]?.online ? <Badge variant="neutral" data-paper-online>{t(`ex2.online.${extras[p.paperId]!.online}` as 'ex2.online.open')}</Badge> : null);
  const section = (id: StepId, lead: string, children: ReactNode) => (
    <section data-exam-step-section={id} aria-labelledby={`ex-step-${id}`} className={SECTION}>
      <div className="flex flex-wrap items-center gap-x-1">
        <h3 id={`ex-step-${id}`} className="text-base font-bold">{labels[id]}</h3>
      </div>
      <p className="text-slate/80">{lead}</p>
      {children}
    </section>
  );

  return (
    <article data-exam={exam.examId} data-exam-detail className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-1">
            <h2 className="break-words text-lg font-bold">{exam.name}</h2>
            <InfoTip>{t('ex.exam.noRank')}</InfoTip>
          </div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate/70">
            <span data-exam-type={exam.examType}>{examTypeName(data.examTypes, exam.examType, lang)}</span>
            {online && <Badge variant="neutral" data-exam-online>{t('ex2.type.online')}</Badge>}
            <span>{exam.term ? t('ex.exam.term', { term: exam.term }) : t('ex.exam.noTerm')}</span>
            {exam.madeBy && <span>{t('ex.exam.madeBy', { name: exam.madeBy })}</span>}
          </p>
        </div>
        <Badge variant={published ? 'success' : 'neutral'}>{t(published ? 'ex.exam.published' : 'ex.exam.open')}</Badge>
      </div>

      <ExamJourneyBar journey={journey} labels={labels} states={states} hrefs={hrefs} active={step} />

      {step === 'plan' &&
        section(
          'plan',
          t('ex2.plan.lead'),
          <div className="flex flex-col gap-3">
            {data.mayRun && !classes.some(([classId]) => publishedClass(classId)) && (
              <div className="max-w-xs">
                <Select id={`exam-${exam.examId.slice(0, 8)}-type`} label={t('ex.make.type')} value={data.examTypes.some((x) => x.key === exam.examType) ? exam.examType : OTHER_EXAM_TYPE} disabled={busy} onChange={(e) => onType(e.target.value)}>
                  {offeredExamTypes(data.examTypes, exam.examType).map((x) => (
                    <option key={x.key} value={x.key}>{lang === 'hi' ? x.hi : x.en}</option>
                  ))}
                </Select>
              </div>
            )}
            <CandidatesPanel examId={exam.examId} />
            {data.mayRun && (
              <div className="flex flex-wrap gap-2">
                <a href="/app/exams/scheme" className={TAP}>{t('ex.page.scheme')}</a>
                {!anyMarks && !published && (
                  <button type="button" data-exam-remove className={TAP} disabled={busy} onClick={onRemove}>{t('ex.exam.remove')}</button>
                )}
              </div>
            )}
          </div>
        )}

      {step === 'papers' &&
        section(
          'papers',
          t('ex2.papers.lead'),
          <div className="flex flex-col gap-3">
            {!exam.papers.length && <p data-exam-no-papers className="rounded-md bg-off-white px-3 py-2">{t('ex2.papers.none')}</p>}
            <ul className="grid gap-2 xl:grid-cols-2">
              {exam.papers.map((p) => (
                <li key={p.paperId} data-paper={p.paperId} data-paper-entered={p.roll > 0 && p.entered >= p.roll ? 'yes' : 'no'} data-paper-published={p.published ? 'yes' : 'no'} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate/10 p-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{paperTitle(p)} {onlineBadge(p)}</p>
                    <p className="text-slate/70">
                      {p.date ? dayWords(p.date, lang) : t('ex.paper.noDate')} · {p.components.map((c) => t('ex.paper.partMax', { part: c.name, max: c.max })).join(' · ')}
                    </p>
                    {p.chapters.length > 0 && <p className="text-slate/70">{p.chapters.join(' · ')}</p>}
                  </div>
                  {data.mayRun && !p.hasMarks && !p.published && (
                    <button type="button" data-paper-remove className={TAP} disabled={busy} onClick={() => onRemovePaper(p.paperId)}>{t('ex.paper.remove')}</button>
                  )}
                </li>
              ))}
            </ul>
            {/* AQ-2 (C362): every paper's questions from what was taught, one job a paper. */}
            {open && (data.mayRun || exam.papers.some((p) => p.mayEnter)) && exam.papers.length > 0 && <MakeEveryPaper examId={exam.examId} papers={exam.papers} />}
            {data.mayRun &&
              (adding ? (
                <div className="flex flex-col gap-2">
                  <PaperRow index={0} idPrefix={`exam-${exam.examId.slice(0, 8)}-paper`} paper={adding} parts={parts} data={data} onChange={(v) => onAdding(v)} />
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={PRIMARY} disabled={busy} onClick={() => onAdd(adding)}>{t('ex.exam.addPaperSave')}</button>
                    <button type="button" className={TAP} onClick={() => onAdding(null)}>{t('ex.cancel')}</button>
                  </div>
                </div>
              ) : (
                <div>
                  <button type="button" className={TAP} onClick={() => onAdding(emptyPaper())}>{t('ex.exam.addPaper')}</button>
                </div>
              ))}
          </div>
        )}

      {step === 'check' &&
        section(
          'check',
          t('ex2.check.lead'),
          <div className="flex flex-col gap-3">
            <p data-check-rule className="rounded-md bg-off-white px-3 py-2 font-semibold">{t('ex2.check.rule')}</p>
            {!exam.papers.length && <p className="rounded-md bg-off-white px-3 py-2">{t('ex2.papers.none')}</p>}
            <ul className="grid gap-3 xl:grid-cols-2">
              {exam.papers.map((p) => {
                const complete = p.roll > 0 && p.entered >= p.roll;
                const ex = extras[p.paperId];
                const may = p.mayEnter && exam.status === 'open';
                return (
                  <li key={p.paperId} data-paper={p.paperId} data-paper-entered={complete ? 'yes' : 'no'} data-paper-published={p.published ? 'yes' : 'no'} className="flex flex-col gap-3 rounded-md border border-slate/10 p-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">{paperTitle(p)} {onlineBadge(p)}</p>
                      <p className="flex flex-wrap items-center gap-2">
                        <Badge variant={complete ? 'success' : 'warning'}>{complete ? t('ex.paper.entered') : t('ex.paper.waiting')}</Badge>
                        <span>{t('ex.progress', { entered: p.entered, roll: p.roll })}</span>
                        {complete && p.enteredBy && <span className="text-slate/70">{t('ex.paper.enteredBy', { name: p.enteredBy })}</span>}
                      </p>
                      {p.roll > 0 && (
                        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-slate/10">
                          <div className="h-full bg-sapphire" style={{ width: `${Math.min(100, Math.round((p.entered / p.roll) * 100))}%` }} />
                        </div>
                      )}
                      {ex?.sheets && <p data-paper-sheets className="mt-1 text-slate/80">{t('ex2.check.sheets', { total: ex.sheets.total, toCheck: ex.sheets.toCheck, approved: ex.sheets.approved })}</p>}
                    </div>
                    {may ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                          <a href={`/app/exams/papers/${p.paperId}`} data-enter-marks className={PRIMARY}>{t('ex2.check.hand')}</a>
                          <p className="text-slate/70">{t('ex2.check.handHow')}</p>
                        </div>
                        <div className="flex flex-col gap-1">
                          <a href={`/app/exams/papers/${p.paperId}/marking`} data-mark-with-ai className={TAP}>{t('ex2.check.scan')}</a>
                          <p className="text-slate/70">{t('ex2.check.scanHow')}</p>
                          <a href={`/app/exams/papers/${p.paperId}/marking/scan`} data-scan-phone className="inline-flex min-h-[44px] items-center font-semibold text-royal-deep underline">{t('ex2.check.scanPhone')}</a>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1">
                        <a href={`/app/exams/papers/${p.paperId}`} className={`${TAP} self-start`}>{t('ex.paper.open')}</a>
                        {p.published && <p className="text-slate/70">{t('ex2.check.frozen')}</p>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

      {step === 'review' &&
        section(
          'review',
          t('ex2.review.lead'),
          <div className="flex flex-col gap-3">
            {!classes.length && <p className="rounded-md bg-off-white px-3 py-2">{t('ex2.papers.none')}</p>}
            <ul className="grid gap-2 xl:grid-cols-2">
              {classes.map(([classId, className]) => {
                const mine = exam.papers.filter((p) => p.classId === classId);
                const toCheck = mine.reduce((n, p) => n + (extras[p.paperId]?.sheets?.toCheck ?? 0), 0);
                const done = mine.filter((p) => p.roll > 0 && p.entered >= p.roll).length;
                return (
                  <li key={classId} className="flex flex-col gap-2 rounded-md border border-slate/10 p-3">
                    <p className="font-semibold">{className}</p>
                    <p className="text-slate/80">{t('ex2.review.state', { done, papers: mine.length })}</p>
                    {toCheck > 0 && <p data-review-to-check className="font-semibold">{t('ex2.review.toCheck', { n: toCheck })}</p>}
                    <div className="flex flex-wrap gap-2">
                      <a href={`/app/exams/${exam.examId}/classes/${classId}`} data-class-result={classId} className={TAP}>{t('ex.exam.resultOf', { className })}</a>
                      {toCheck > 0 &&
                        mine.filter((p) => (extras[p.paperId]?.sheets?.toCheck ?? 0) > 0).map((p) => (
                          <a key={p.paperId} href={`/app/exams/papers/${p.paperId}/marking`} className={TAP}>{t('ex2.review.checkCopies', { subject: p.subjectName })}</a>
                        ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

      {step === 'publish' &&
        section(
          'publish',
          t('ex2.publish.lead'),
          <ul className="grid gap-2 xl:grid-cols-2">
            {classes.map(([classId, className]) => (
              <li key={classId} className="flex flex-col gap-2 rounded-md border border-slate/10 p-3">
                <p className="flex flex-wrap items-center gap-2 font-semibold">{className} <Badge variant={publishedClass(classId) ? 'success' : 'neutral'}>{t(publishedClass(classId) ? 'ex.exam.published' : 'ex2.publish.not')}</Badge></p>
                <a href={`/app/exams/${exam.examId}/classes/${classId}/report-cards`} data-report-cards-link={classId} className={`${TAP} self-start`}>
                  {publishedClass(classId) ? t('rc.exam.published', { className }) : t('rc.exam.reportCards', { className })}
                </a>
              </li>
            ))}
            {!classes.length && <li className="rounded-md bg-off-white px-3 py-2">{t('ex2.papers.none')}</li>}
          </ul>
        )}

      {step === 'reports' &&
        section(
          'reports',
          t('ex2.reports.lead'),
          <div className="flex flex-col gap-3">
            {classes.some(([classId]) => publishedClass(classId)) ? (
              <ul className="grid gap-2 xl:grid-cols-2">
                {classes.filter(([classId]) => publishedClass(classId)).map(([classId, className]) => (
                  <li key={classId} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate/10 p-3">
                    <span className="font-semibold">{className}</span>
                    <a href={`/app/exams/${exam.examId}/classes/${classId}/report-cards`} className={PRIMARY}>{t('ex2.reports.open')}</a>
                  </li>
                ))}
              </ul>
            ) : (
              <p data-reports-none className="rounded-md bg-off-white px-3 py-2">{t('ex2.reports.none')}</p>
            )}
            {data.mayRun && published && <a href={`/app/exams?tab=insights&exam=${exam.examId}`} data-open-insights className={`${TAP} self-start`}>{t('ex2.reports.insights')}</a>}
          </div>
        )}
    </article>
  );
}
