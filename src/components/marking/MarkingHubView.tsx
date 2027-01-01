'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '@/components/app-shell/LangContext';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { dayWords, numberWords } from '@/components/exams/exam-format';
import { SECTION, TAP } from '@/components/exams/SchemeParts';
import { Badge } from '@/components/ui/Badge';
import { Icon } from '@/components/visual/Icons';
import { BubblePanel } from '@/components/bubbles/BubblePanel';
import type { CheckStep } from '@/lib/contracts/check-copies';
import type { BubbleScreen, MarkingOverview, SaveSetupInput, SetupScreen } from '@/lib/contracts/marking';
import type { MessageKey } from '@/lib/i18n';
import { allApproved, bucketCounts, inProgress, picturesNote } from '@/lib/marking/review-view';
import { indiaDate } from '@/lib/time/india';
import { OnlineTestPanel } from '@/components/online/OnlineTestPanel';
import { CheckSteps } from './CheckSteps';
import { ExceptionsList } from './ExceptionsList';
import { PaperQuestions } from './PaperQuestions';
import { ProgressPanel } from './ProgressPanel';
import { problemWords, QuestionsEditor } from './QuestionsEditor';
import { ReviewList } from './ReviewList';
import { ScriptsUploader } from './ScriptsUploader';
import { ask, errorWords } from './parts';
import { refusedNote } from './question-words';
import { PaperMaker } from '@/components/papers/PaperMaker';

// A paper's AI marking on one screen (docs/35, C347), as the last steps of "Check copies" (C684): what is next stands
// on top. No questions yet: the question paper's photo. Questions in: the copies. Copies marked: how many are ready and
// how many need a look, with one button to approve. The paper maker, bubble sheets and the online test are under "Other
// tools", open by itself on a paper that uses them. It says in plain words when AI marking is off and why. While
// anything is being read or marked the screen asks again every few seconds, and stops when nothing is. Every list is in
// roll order. The server and the database decide who may do what; this screen only shows it.

const REFRESH_MS = 5000;

const WHY: Record<'no_limit' | 'switched_off' | 'no_provider', MessageKey> = {
  no_limit: 'mk.ai.no_limit',
  no_provider: 'mk.ai.no_provider',
  switched_off: 'mk.ai.switched_off',
};

function Step({ id, title, status, tip, children }: { id: string; title: string; status?: ReactNode; tip?: ReactNode; children: ReactNode }) {
  return (
    <section data-step={id} className={SECTION} aria-labelledby={`mk-step-${id}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id={`mk-step-${id}`} className="text-base font-bold">{title}</h2>
        {status}
        {tip}
      </div>
      {children}
    </section>
  );
}

export function MarkingHubView({ paperId }: { paperId: string }) {
  const { t, lang } = useT();
  const router = useRouter();
  const [overview, setOverview] = useState<MarkingOverview | null>(null);
  const [setup, setSetup] = useState<SetupScreen | null>(null);
  const [failed, setFailed] = useState(false);
  const [denied, setDenied] = useState(false);
  const [editing, setEditing] = useState<boolean | null>(null);
  // The paper's bubble sheets (C364), as the bubble panel last read them; it reads them again when the questions change.
  const [bubbles, setBubbles] = useState<BubbleScreen | null>(null);
  // The questions changed on the server while the editor is open (a question replaced, questions picked from the bank).
  const [stamp, setStamp] = useState(0);
  const seen = useRef(false);
  const [removeNote, setRemoveNote] = useState('');
  const [made, setMade] = useState(false);
  const onMade = useCallback(() => setMade(true), []);

  const loadOverview = useCallback(async () => {
    const r = await ask('GET', `/api/app/marking/papers/${paperId}`);
    setDenied(r.status === 403);
    if (r.ok) {
      setOverview(r.body as unknown as MarkingOverview);
      setFailed(false);
      seen.current = true;
    } else if (!seen.current) setFailed(true);
  }, [paperId]);
  const loadSetup = useCallback(async () => {
    const r = await ask('GET', `/api/app/marking/papers/${paperId}/setup`);
    if (r.ok) setSetup(r.body as unknown as SetupScreen);
  }, [paperId]);
  const reload = useCallback(async () => {
    await Promise.all([loadOverview(), loadSetup()]);
  }, [loadOverview, loadSetup]);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paperId]);

  const working = overview ? inProgress(overview) : false;
  useEffect(() => {
    if (!working) return;
    const id = window.setInterval(() => {
      if (!document.hidden) void loadOverview();
    }, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [working, loadOverview]);

  if (denied) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('ex.denied')}</p>;
  if (failed) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('mk.hub.failed')}</p>;
  if (!overview || !setup) return null;

  const { paper, ai } = overview;
  // When the answer-sheet pictures go (C230-AJ), as the sweep works it out; a warning in the last seven days.
  const pictures = overview.pictures ? picturesNote(overview.pictures, indiaDate()) : null;
  const mayChange = paper.mayMark && !paper.published;
  const questions = setup.questions;
  const noQuestions = questions.length === 0;
  const counts = bucketCounts(overview.sheets);
  const marked = counts.ready + counts.needs + counts.approved > 0;
  const allIn = allApproved(overview.sheets) && overview.missing === 0;
  const step: CheckStep = noQuestions ? 'paper' : marked ? 'approve' : 'copies';
  // The photo reader fills an empty paper's largest part, the written one; the full editor has the other parts.
  const written = paper.components.reduce((a, b) => (b.max > a.max ? b : a));
  const fromPhoto = noQuestions && mayChange && editing !== true;
  const mayUpload = mayChange && ai.on && overview.ready;
  const whyNot: MessageKey | null = !mayChange ? (paper.published ? 'mk.q.published' : 'mk.q.readOnly') : !ai.on && ai.why ? WHY[ai.why] : !overview.ready ? 'mk.up.needQuestions' : null;
  const bySubject = `${paper.className} · ${paper.subjectName}`;
  const partLine = paper.components.map((c) => t('ex.paper.partMax', { part: c.name, max: numberWords(c.max, lang) })).join(' · ');

  const saveQuestions = async (body: SaveSetupInput) => {
    const r = await ask('POST', `/api/app/marking/papers/${paperId}/setup`, body);
    if (!r.ok) return refusedNote(t, r);
    await reload();
    return null;
  };
  const removeTest = async () => {
    const r = await ask('POST', '/api/app/marking/check', { action: 'remove', paperId });
    if (r.ok) router.push('/app/exams/check');
    else setRemoveNote(errorWords(t, r));
  };

  const questionsStep = (
    <Step
      key="questions"
      id="questions"
      title={t(noQuestions ? 'chk.step.paper' : 'mk.step.questions')}
      status={noQuestions ? undefined : overview.ready ? <Badge variant="success">{t('mk.step.ready')}</Badge> : <Badge variant="warning">{t('mk.step.fix')}</Badge>}
    >
      {fromPhoto ? (
        <>
          <PaperQuestions part={written.key} max={paper.totalFollows ? null : written.max} canRead={ai.on} saveLabel={t('chk.saveQuestions')} onSave={saveQuestions} />
          <button type="button" data-questions-full className="inline-flex min-h-[44px] items-center self-start font-semibold text-sapphire underline" onClick={() => setEditing(true)}>{t('chk.hub.full')}</button>
        </>
      ) : (editing ?? noQuestions) ? (
          <QuestionsEditor
            key={questions.map((q) => q.questionId).join(',') + String(setup.locked) + `:${stamp}`}
            paperId={paperId}
            screen={setup}
            onSaved={(next) => {
              setSetup(next);
              setEditing(false);
              void loadOverview();
            }}
            onClose={() => setEditing(false)}
            onReplaced={(next) => {
              setSetup(next);
              setStamp((n) => n + 1);
              void loadOverview();
            }}
            onAsked={() => void reload()}
          />
      ) : (
          <div className="flex flex-col gap-2">
            <p data-questions-summary>
              {t(questions.length === 1 ? 'mk.q.summaryOne' : 'mk.q.summary', { n: questions.length })} ·{' '}
              {setup.paper.components
                .filter((c) => questions.some((q) => q.component === c.key))
                .map((c) => t('ex.paper.partMax', { part: c.name, max: numberWords(c.max, lang) }))
                .join(' · ')}
            </p>
            {setup.paper.components.some((c) => !questions.some((q) => q.component === c.key)) && (
              <p className="text-slate/70">{t('mk.q.byHand', { parts: setup.paper.components.filter((c) => !questions.some((q) => q.component === c.key)).map((c) => c.name).join(', ') })}</p>
            )}
            {overview.problems.length > 0 && (
              <ul className="flex flex-col gap-1">
                {overview.problems.map((p, i) => (
                  <li key={i} className="flex items-start gap-2 text-amber-text">
                    <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{problemWords(t, p, paper.components, lang)}</span>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" data-questions-open className={`${TAP} self-start`} onClick={() => setEditing(true)}>
              {mayChange ? t('mk.q.edit') : t('mk.q.view')}
            </button>
          </div>
      )}
    </Step>
  );
  const copiesStep = (
    <Step key="scripts" id="scripts" title={t(marked ? 'chk.hub.more' : 'chk.step.copies')} status={working ? <Badge variant="neutral">{t('mk.step.working')}</Badge> : undefined} tip={<InfoTip>{t('mk.step.scriptsHow')}</InfoTip>}>
      <ScriptsUploader paperId={paperId} overview={overview} mayUpload={mayUpload} why={whyNot} bubbles={bubbles} onChanged={() => void loadOverview()} />
      {(working || overview.sheets.length > 0 || Object.values(overview.pages).some((n) => n > 0)) && (
        <details data-step="progress" open={working || overview.sheets.some((s) => s.state === 'failed')} className="group rounded-md border border-slate/10 px-3 py-1">
          <summary className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 font-semibold">
            {t('chk.hub.pages')}
            <Icon name="chevronDown" className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <div className="py-2"><ProgressPanel overview={overview} mayChange={mayChange} onChanged={() => void loadOverview()} /></div>
        </details>
      )}
    </Step>
  );
  const reviewStep = (
    <Step key="review" id="review" title={t('chk.step.approve')} tip={<InfoTip>{t('mk.step.reviewHow')}</InfoTip>}>
      <ExceptionsList paperId={paperId} overview={overview} mayChange={mayChange} onChanged={() => void loadOverview()} />
      <ReviewList paperId={paperId} overview={overview} mayChange={mayChange} onChanged={() => void loadOverview()} />
    </Step>
  );
  // What is next comes first. The questions go last once they add up; until then nothing else can go on.
  const inOrder = noQuestions ? [questionsStep] : !overview.ready ? [questionsStep, copiesStep, reviewStep] : marked ? [reviewStep, copiesStep, questionsStep] : [copiesStep, reviewStep, questionsStep];

  return (
    <div lang={lang} data-marking-hub={paperId} className="flex flex-col gap-4 text-sm text-slate">
      <CheckSteps step={step} done={allIn} />
      <section className={SECTION}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold">{bySubject}</h2>
            <p className="text-slate/70">{paper.examName} · {paper.date ? dayWords(paper.date, lang) : t('ex.paper.noDate')}</p>
            <p className="text-slate/70">{partLine}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`/app/exams/papers/${paperId}`} className={TAP}>{t('mk.hub.byHand')}</a>
            <a href={`/app/exams/papers/${paperId}/insights`} data-insights-link className={TAP}>{t('mk.hub.insights')}</a>
          </div>
        </div>
        {!ai.on && ai.why && (
          <p data-ai-off={ai.why} role="status" className="flex items-start gap-2 rounded-md border border-amber/40 bg-amber/10 px-3 py-2 font-semibold text-amber-text">
            <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t(WHY[ai.why])}</span>
          </p>
        )}
        {ai.on && ai.limit !== null && (
          <p data-ai-allowance className="text-slate/70">{t('mk.ai.allowance', { used: numberWords(ai.pagesThisMonth, lang), limit: numberWords(ai.limit, lang) })}</p>
        )}
        {pictures && (
          <p
            data-pictures-until={pictures.key}
            role={pictures.warn ? 'status' : undefined}
            className={pictures.warn ? 'flex items-start gap-2 rounded-md border border-amber/40 bg-amber/10 px-3 py-2 font-semibold text-amber-text' : 'text-slate/70'}
          >
            {pictures.warn && <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />}
            <span>{t(pictures.key, { date: pictures.date ? dayWords(pictures.date, lang) : '', n: numberWords(pictures.days, lang) })}</span>
          </p>
        )}
        {paper.published && <p data-hub-published className="rounded-md bg-off-white px-3 py-2">{t('mk.q.published')}</p>}
        {!paper.published && !paper.mayMark && <p className="rounded-md bg-off-white px-3 py-2">{t('mk.q.readOnly')}</p>}
      </section>

      {inOrder}

      {/* The ways to make or sit a paper (docs/36: AQ-2 to AQ-4). Closed until wanted; what is inside still runs, so a
          paper made here, or sat on a bubble sheet or online, opens it by itself. */}
      <details data-other-tools open={made || (!!bubbles && bubbles.sitting !== 'written')} className={`${SECTION} group`}>
        <summary className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2">
          <span><span className="block text-base font-bold">{t('chk.hub.other')}</span><span className="block text-slate/70">{t('chk.hub.otherHow')}</span></span>
          <Icon name="chevronDown" className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          <PaperMaker paperId={paperId} refresh={setup} onChanged={reload} onMade={onMade} />
          <BubblePanel key={questions.map((q) => `${q.questionId}:${q.options.length}`).join(',')} paperId={paperId} onScreen={setBubbles} onChanged={() => void loadOverview()} />
          <OnlineTestPanel paperId={paperId} onChanged={() => void loadOverview()} />
          {paper.classTest && mayChange && !overview.sheets.length && (
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" data-test-remove className={TAP} onClick={() => void removeTest()}>{t('chk.hub.remove')}</button>
              {removeNote && <p role="alert" className="text-red-800">{removeNote}</p>}
            </div>
          )}
        </div>
      </details>

      <p className="flex items-start gap-2 text-slate/70"><Icon name="info" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />{t('mk.hub.noRank')}</p>
    </div>
  );
}
