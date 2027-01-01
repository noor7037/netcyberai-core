'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { examTypeName, offeredExamTypes, OTHER_EXAM_TYPE } from '@/lib/contracts/exam-types';
import type { ExamsScreen, ExamSummary } from '@/lib/exams/exams';
import { EXAM_SHOWS, examJourney, isPublishedExam, STEP_IDS, type ExamShow, type StepId } from '@/lib/exams/journey';
import type { PaperExtras } from '@/lib/exams/paper-extras';
import type { MessageKey } from '@/lib/i18n';
import { ExamDetail } from './ExamDetail';
import { ExamJourneyBar } from './ExamJourneyBar';
import { MakeExam, type FilledExam } from './MakeExam';
import { MAX_PAPERS } from '@/lib/exams/fill';
import { emptyPaper, PaperRow, paperPayload, type PaperForm } from './PaperForm';
import { PRIMARY, SECTION, TAP } from './SchemeParts';
import { dayWords } from './exam-format';

// Exams (docs/27 row 9b, C214; one journey, C578). The list of the session's exams comes first, each with its step bar
// (Plan, Papers, Check copies, Review, Publish, Report cards) and how far it has come; an exam opens on its own steps
// (?exam=<id>&step=<step>). Making an exam is a button (?make=1), not a form above the list. The papers that wait for
// this person's marks sit beside the list on a laptop. The server and the database decide who may do what.

const ERRORS = ['name', 'name_taken', 'session', 'term', 'exam_type', 'papers', 'class', 'subject', 'date', 'maxima', 'units', 'paper_twice', 'has_marks', 'published'];
const STEP_KEY: Record<StepId, MessageKey> = { plan: 'ex2.step.plan', papers: 'ex2.step.papers', check: 'ex2.step.check', review: 'ex2.step.review', publish: 'ex2.step.publish', reports: 'ex2.step.reports' };

export function ExamsView({ examId, step, making = false, show = 'all', sessionParam, extras = {} }: { examId?: string; step?: StepId; making?: boolean; show?: ExamShow; sessionParam?: string; extras?: Record<string, PaperExtras> }) {
  const { t, lang } = useT();
  const router = useRouter();
  const [data, setData] = useState<ExamsScreen | null>(null);
  const [failed, setFailed] = useState(false);
  const [denied, setDenied] = useState(false);
  const [name, setName] = useState('');
  const [term, setTerm] = useState('');
  const [examType, setExamType] = useState(OTHER_EXAM_TYPE);
  const [papers, setPapers] = useState<PaperForm[]>([emptyPaper()]);
  const [adding, setAdding] = useState<{ examId: string; paper: PaperForm } | null>(null);
  const [busy, setBusy] = useState(false);
  const [byHand, setByHand] = useState(false);
  // Papers beyond what one request takes (C691): kept here until the second press has added them.
  const [rest, setRest] = useState<{ examId: string; name: string; papers: FilledExam['papers'] } | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async (asked: string | undefined) => {
    const res = await fetch(`/api/app/exams${asked ? `?session=${encodeURIComponent(asked)}` : ''}`, { cache: 'no-store' }).catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as ExamsScreen | null) : null;
    setDenied(res?.status === 403);
    setFailed(!got);
    if (got) setData(got);
  }, []);
  useEffect(() => {
    void load(sessionParam);
  }, [load, sessionParam]);

  const post = async (url: string, payload: unknown): Promise<{ ok: boolean; body: Record<string, unknown> | null }> => {
    setBusy(true);
    setNote(null);
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => null);
    const body = res ? ((await res.json().catch(() => null)) as Record<string, unknown> | null) : null;
    setBusy(false);
    return { ok: !!res?.ok, body };
  };
  const errorWords = (body: Record<string, unknown> | null) => {
    const code = typeof body?.code === 'string' ? body.code : '';
    const at = typeof body?.at === 'number' ? body.at + 1 : 1;
    return ERRORS.includes(code) ? t(`ex.err.${code}` as MessageKey, { n: at }) : t('ex.err.other');
  };
  const listHref = (extra = '') => `/app/exams${sessionParam ? `?session=${encodeURIComponent(sessionParam)}${extra}` : extra ? `?${extra.slice(1)}` : ''}`;

  const make = async () => {
    if (!data) return;
    const r = await post('/api/app/exams', { name, sessionId: data.session, term: term || null, examType, papers: papers.map(paperPayload) });
    if (!r.ok) return setNote({ ok: false, text: errorWords(r.body) });
    setNote({ ok: true, text: t('ex.make.done', { name: name.trim() }) });
    setName('');
    setTerm('');
    setExamType(OTHER_EXAM_TYPE);
    setPapers([emptyPaper()]);
    setByHand(false);
    await load(sessionParam);
    router.replace(listHref());
  };
  const makeAll = async (exam: FilledExam) => {
    if (!data) return;
    const r = await post('/api/app/exams', { ...exam, sessionId: data.session, papers: exam.papers.slice(0, MAX_PAPERS) });
    if (!r.ok) return setNote({ ok: false, text: errorWords(r.body) });
    const name = exam.name.trim();
    const left = exam.papers.slice(MAX_PAPERS);
    setRest(left.length ? { examId: String(r.body?.examId ?? ''), name, papers: left } : null);
    setNote({ ok: true, text: t('ex.make.done', { name }) });
    await load(sessionParam);
    router.replace(listHref());
  };
  // The second press: each remaining paper through the exam's own "add a paper". One that fails stays, with the rest.
  const addRest = async () => {
    if (!rest) return;
    let left = rest.papers;
    while (left.length) {
      const r = await post(`/api/app/exams/${rest.examId}`, { action: 'add_paper', paper: left[0] });
      setBusy(true);
      if (!r.ok && r.body?.code !== 'paper_twice') {
        setNote({ ok: false, text: errorWords(r.body) });
        break;
      }
      left = left.slice(1);
      setRest({ ...rest, papers: left });
    }
    setBusy(false);
    if (!left.length) {
      setRest(null);
      setNote({ ok: true, text: t('ex.make.done', { name: rest.name }) });
    }
    await load(sessionParam);
  };
  const change = async (id: string, payload: Record<string, unknown>, done: MessageKey) => {
    const r = await post(`/api/app/exams/${id}`, payload);
    if (!r.ok) return setNote({ ok: false, text: errorWords(r.body) });
    setNote({ ok: true, text: t(done) });
    setAdding(null);
    await load(sessionParam);
    if (payload.action === 'remove') router.replace(listHref());
  };

  if (denied) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('ex.denied')}</p>;
  if (failed) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('ex.failed')}</p>;
  if (!data) return null;
  const parts = data.scheme?.parts ?? [{ key: 'marks', name: t('ex.part.marks'), share: null }];
  const sessionLabel = data.sessions.find((s) => s.sessionId === data.session)?.label ?? null;
  const labels = Object.fromEntries(STEP_IDS.map((id) => [id, t(STEP_KEY[id])])) as Record<StepId, string>;
  const states = { done: t('ex2.stepState.done'), current: t('ex2.stepState.current'), todo: t('ex2.stepState.todo') };
  const noteBox = note && (
    <p role="status" data-exams-note={note.ok ? 'ok' : 'error'} className={`rounded-md px-3 py-2 font-semibold ${note.ok ? 'bg-off-white text-slate' : 'border border-red-800/30 text-red-800'}`}>
      {note.text}
    </p>
  );

  // While papers wait, no second exam is started: making one would forget them.
  const restBox = rest && (
    <div data-exam-rest className="flex flex-col items-start gap-2 rounded-md border border-slate/20 bg-off-white px-3 py-2">
      <p className="font-semibold">{t('c691.exam.rest', { name: rest.name, n: rest.papers.length })}</p>
      <button type="button" data-exam-add-rest className={PRIMARY} disabled={busy} onClick={() => void addRest()}>{t('c691.exam.addRest', { n: rest.papers.length })}</button>
    </div>
  );

  const open = data.exams.find((e) => e.examId === examId);
  if (examId && open) {
    return (
      <div lang={lang} data-exams className="flex flex-col gap-4 text-sm text-slate">
        {noteBox}
        <Link href={listHref()} data-exams-back className={`${TAP} self-start`}>{t('ex2.back')}</Link>
        <ExamDetail
          exam={open}
          data={data}
          parts={parts}
          step={step && STEP_IDS.includes(step) ? step : examJourney(open.papers).current}
          labels={labels}
          states={states}
          extras={extras}
          busy={busy}
          adding={adding?.examId === open.examId ? adding.paper : null}
          baseHref={`/app/exams?${sessionParam ? `session=${encodeURIComponent(sessionParam)}&` : ''}exam=${open.examId}`}
          onAdding={(paper) => setAdding(paper ? { examId: open.examId, paper } : null)}
          onAdd={(paper) => void change(open.examId, { action: 'add_paper', paper: paperPayload(paper) }, 'ex.exam.paperAdded')}
          onRemovePaper={(paperId) => void change(open.examId, { action: 'remove_paper', paperId }, 'ex.exam.paperRemoved')}
          onRemove={() => void change(open.examId, { action: 'remove' }, 'ex.exam.removed')}
          onType={(type) => void change(open.examId, { action: 'type', examType: type }, 'ex.exam.typeChanged')}
        />
      </div>
    );
  }

  const journeys = new Map(data.exams.map((e) => [e.examId, examJourney(e.papers)]));
  const published = data.exams.filter((e) => isPublishedExam(e.papers));
  const inProgress = data.exams.filter((e) => !isPublishedExam(e.papers));
  const shown = show === 'open' ? inProgress : show === 'published' ? published : data.exams;
  const allPapers = data.exams.flatMap((e) => e.papers);
  const checkedPapers = allPapers.filter((p) => p.roll > 0 && p.entered >= p.roll).length;
  const tile = 'flex min-h-[44px] min-w-0 flex-col gap-0.5 rounded-2xl border border-slate/10 bg-white p-3 shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';

  return (
    <div lang={lang} data-exams className="flex flex-col gap-4 text-sm text-slate">
      {noteBox}
      {restBox}

      <details data-exams-how className="rounded-lg border border-slate/10 bg-white p-4">
        <summary className="min-h-[44px] cursor-pointer py-2 text-base font-bold">{t('ex2.how.title')}</summary>
        <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5">
          {(['1', '2', '3', '4', '5'] as const).map((n) => (
            <li key={n}>{t(`ex2.how.${n}` as MessageKey)}</li>
          ))}
        </ol>
      </details>

      <div data-exams-strip className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link href={listHref('&show=open')} className={tile}>
          <span data-strip="open" className="text-2xl font-extrabold tabular-nums">{inProgress.length}</span>
          <span className="font-medium text-slate/70">{t('ex2.sum.open')}</span>
        </Link>
        <a href="#exams-waiting" className={tile}>
          <span data-strip="waiting" className="text-2xl font-extrabold tabular-nums">{data.toEnter.length}</span>
          <span className="font-medium text-slate/70">{t('ex.toEnter.title')}</span>
        </a>
        <Link href={listHref('&show=all')} className={tile}>
          <span data-strip="checked" className="text-2xl font-extrabold tabular-nums">{allPapers.length ? `${checkedPapers}/${allPapers.length}` : t('ex2.sum.none')}</span>
          <span className="font-medium text-slate/70">{t('ex2.sum.checked')}</span>
        </Link>
        <Link href={listHref('&show=published')} className={tile}>
          <span data-strip="published" className="text-2xl font-extrabold tabular-nums">{published.length}</span>
          <span className="font-medium text-slate/70">{t('ex2.sum.published')}</span>
        </Link>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-3">
          {making && data.mayRun && !rest && (
            <section data-exam-make className={SECTION}>
              <div className="flex flex-wrap items-center gap-x-1">
                <h2 className="text-base font-bold">{t('ex.make.title')}</h2>
                <InfoTip>
                  <p>{t(byHand ? 'ex.make.how' : 'c691.exam.how')}</p>
                  {sessionLabel && <p className="mt-2">{t('ex.make.inSession', { session: sessionLabel })}</p>}
                </InfoTip>
              </div>
              {!data.scheme && (
                <div data-exam-no-scheme className="flex flex-col items-start gap-2 rounded-md bg-off-white px-3 py-2">
                  <p>{t('ex.make.noScheme')}</p>
                  <a href="/app/exams/scheme" className={TAP}>{t('ex.make.openScheme')}</a>
                </div>
              )}
              {!byHand && <MakeExam key={data.session ?? 'none'} data={data} parts={parts} busy={busy} onMake={(exam) => void makeAll(exam)} onByHand={() => setByHand(true)} cancelHref={listHref()} />}
              {byHand && (
              <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <Input id="exam-name" label={t('ex.make.name')} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
                <Select id="exam-term" label={t('ex.make.term')} value={term} onChange={(e) => setTerm(e.target.value)}>
                  <option value="">{t('ex.make.noTerm')}</option>
                  {(data.scheme?.terms ?? []).map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </Select>
                <Select id="exam-type" label={t('ex.make.type')} value={examType} onChange={(e) => setExamType(e.target.value)}>
                  {offeredExamTypes(data.examTypes).map((x) => (
                    <option key={x.key} value={x.key}>{lang === 'hi' ? x.hi : x.en}</option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-wrap items-center gap-x-1">
                <h3 className="font-bold">{t('ex.make.papers')}</h3>
                <InfoTip>{t('ex.make.maxHow')}</InfoTip>
              </div>
              {papers.map((p, i) => (
                <PaperRow key={i} index={i} idPrefix="exam-paper" paper={p} parts={parts} data={data} onChange={(v) => setPapers(papers.map((x, j) => (j === i ? v : x)))} onRemove={papers.length > 1 ? () => setPapers(papers.filter((_, j) => j !== i)) : undefined} />
              ))}
              <div className="flex flex-wrap gap-2">
                <button type="button" data-exam-add-paper className={TAP} onClick={() => setPapers([...papers, { ...emptyPaper(), date: papers[papers.length - 1]?.date ?? '', maxima: { ...(papers[papers.length - 1]?.maxima ?? {}) } }])}>
                  {t('ex.make.addPaper')}
                </button>
                <button type="button" data-exam-make-save className={PRIMARY} disabled={busy || !name.trim()} onClick={() => void make()}>
                  {t('ex.make.save')}
                </button>
                <Link href={listHref()} className={TAP}>{t('ex.cancel')}</Link>
              </div>
              </>
              )}
            </section>
          )}

          <section data-exams-list id="exams-list" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">{sessionLabel ? t('ex.list.title', { session: sessionLabel }) : t('ex.list.titleNoSession')}</h2>
              {data.sessions.length > 1 && (
                <div className="w-full max-w-[14rem]">
                  <Select id="exams-session" label={t('ex.session')} value={data.session ?? 'none'} onChange={(e) => router.replace(`/app/exams?session=${encodeURIComponent(e.target.value)}`)}>
                    {data.sessions.map((s) => (
                      <option key={s.sessionId} value={s.sessionId}>{s.label}</option>
                    ))}
                  </Select>
                </div>
              )}
            </div>
            <nav aria-label={t('ex2.filter.label')} className="flex gap-2 overflow-x-auto pb-1">
              {EXAM_SHOWS.map((s) => (
                <Link
                  key={s}
                  href={listHref(`&show=${s}`)}
                  aria-current={show === s ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${show === s ? 'border-royal bg-royal/10 text-royal-deep' : 'border-slate/20 bg-white text-slate hover:bg-slate/5'}`}
                >
                  {t(`ex2.filter.${s}` as MessageKey)}
                </Link>
              ))}
            </nav>
            {!data.exams.length && (
              <div className="rounded-lg border border-slate/10 bg-white">
                <EmptyState title={t('ex.list.empty')} description={t(data.mayRun ? 'ex2.list.emptyOffice' : 'ex.list.emptyHowTeacher')} />
                {data.mayRun && (
                  <p className="pb-4 text-center">
                    <Link href={listHref('&make=1')} className={PRIMARY}>{t('ex2.make.button')}</Link>
                  </p>
                )}
              </div>
            )}
            {data.exams.length > 0 && !shown.length && <p data-exams-none-shown className="rounded-md bg-off-white px-3 py-2">{t('ex2.list.noneShown')}</p>}
            <div className="flex flex-col gap-3">
              {shown.map((exam) => (
                <ExamListCard key={exam.examId} exam={exam} data={data} journey={journeys.get(exam.examId)!} labels={labels} states={states} extras={extras} href={`/app/exams?${sessionParam ? `session=${encodeURIComponent(sessionParam)}&` : ''}exam=${exam.examId}`} />
              ))}
            </div>
          </section>
        </div>

        <aside id="exams-waiting" data-exams-to-enter className={`${SECTION} ${data.toEnter.length && !(making && data.mayRun) ? 'order-first lg:order-none' : ''} lg:sticky lg:top-4`}>
          <div className="flex flex-wrap items-center gap-x-1">
            <h2 className="text-base font-bold">{t('ex.toEnter.title')}</h2>
            <InfoTip>{t('ex.toEnter.how')}</InfoTip>
          </div>
          {data.toEnter.length ? (
            <ul className="flex flex-col gap-2">
              {data.toEnter.map((p) => (
                <li key={p.paperId} data-to-enter={p.paperId} className="flex flex-col gap-2 rounded-md border border-slate/10 p-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{p.className} · {p.subjectName}</p>
                    <p className="text-slate/70">
                      {p.examName} · {p.date ? dayWords(p.date, lang) : t('ex.paper.noDate')} · {t('ex.progress', { entered: p.entered, roll: p.roll })}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a href={`/app/exams/papers/${p.paperId}`} data-enter-marks className={PRIMARY}>{t('ex2.check.hand')}</a>
                    <a href={`/app/exams/papers/${p.paperId}/marking`} data-mark-with-ai className={TAP}>{t('ex2.check.scan')}</a>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p data-exams-none-waiting className="text-slate/70">{t('ex.toEnter.none')}</p>
          )}
        </aside>
      </div>
    </div>
  );
}

function ExamListCard({ exam, data, journey, labels, states, extras, href }: { exam: ExamSummary; data: ExamsScreen; journey: ReturnType<typeof examJourney>; labels: Record<StepId, string>; states: { done: string; current: string; todo: string }; extras: Record<string, PaperExtras>; href: string }) {
  const { t, lang } = useT();
  const published = isPublishedExam(exam.papers);
  const online = exam.papers.some((p) => extras[p.paperId]?.online);
  return (
    <article data-exam={exam.examId} data-exam-card className="flex min-w-0 flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words text-base font-bold">{exam.name}</h3>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate/70">
            <span data-exam-type={exam.examType}>{examTypeName(data.examTypes, exam.examType, lang)}</span>
            {online && <Badge variant="neutral" data-exam-online>{t('ex2.type.online')}</Badge>}
            <span>{exam.term ? t('ex.exam.term', { term: exam.term }) : t('ex.exam.noTerm')}</span>
          </p>
        </div>
        <Badge variant={published ? 'success' : 'neutral'}>{t(published ? 'ex.exam.published' : 'ex.exam.open')}</Badge>
      </div>
      <ExamJourneyBar journey={journey} labels={labels} states={states} />
      <p data-exam-summary className="text-slate/80">
        {journey.papers
          ? t('ex2.card.summary', { done: journey.papersComplete, papers: journey.papers, entered: journey.entered, roll: journey.roll })
          : t('ex2.card.noPapers')}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <a href={`${href}&step=${journey.current}`} data-exam-open className={PRIMARY}>{t('ex2.card.next', { step: labels[journey.current] })}</a>
        <a href={href} className={TAP}>{t('ex2.card.open')}</a>
      </div>
    </article>
  );
}
