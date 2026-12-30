'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { usePrint } from '@/components/free-tools/PrintPortal';
import { useToast } from '@/components/ui/Toast';
import { t as say } from '@/lib/i18n';
import type { GroupChild, GroupView, PaperQuestion, TestName } from '@/lib/improvement/groups';
import type { GroupWeek } from '@/lib/improvement/weeks';
import { Practice } from './Practice';
import { Weeks } from './Weeks';
import { CARD, PRIMARY, QUIET, Result, dayWords, subjectKey } from './ImprovementView';

// One improvement group (C668): print the open paper, tap in what each child marked, read the result.

const LETTERS = ['A', 'B', 'C', 'D'];
type Lang = 'en' | 'hi';

export function GroupPanel({ groupId, onBack }: { groupId: string; onBack: () => void }) {
  const { t, lang } = useT();
  const toast = useToast();
  const { print, portal } = usePrint();
  const [group, setGroup] = useState<GroupView | null>(null);
  const [weeks, setWeeks] = useState<GroupWeek[]>([]);
  const [failed, setFailed] = useState(false);
  const [entering, setEntering] = useState<GroupChild | null>(null);
  const [asking, setAsking] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/app/exams/improvement/${groupId}`, { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return setFailed(true);
    const got = (await res.json()) as { group: GroupView; weeks: GroupWeek[] };
    setGroup(got.group);
    setWeeks(got.weeks);
  }, [groupId]);
  useEffect(() => void load(), [load]);

  const back = <button type="button" className={`${QUIET} self-start`} onClick={onBack}>{t('imp.back')}</button>;
  if (failed) return <section lang={lang} className="flex flex-col gap-4">{back}<p role="alert" className={CARD}>{t('imp.failed')}</p></section>;
  if (!group) return <p role="status" lang={lang} className="text-sm text-slate/70">{t('imp.loading')}</p>;

  const paper = group.papers[group.open] ?? [];
  const name = `${group.className} · ${t(subjectKey(group.subject))}`;
  if (entering)
    return (
      <EnterAnswers
        key={entering.studentId}
        groupId={groupId}
        child={entering}
        test={group.open}
        paper={paper}
        onDone={(saved) => {
          setEntering(null);
          if (saved) toast.show(t('imp.saved'), 'success');
          void load();
        }}
      />
    );

  async function stop() {
    const res = await fetch(`/api/app/exams/improvement/${groupId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stop: true }) }).catch(() => null);
    setAsking(false);
    if (!res?.ok) return toast.show(t('imp.notSaved'), 'danger');
    void load();
  }
  const printIn = (l: Lang) => print(<Paper paper={paper} lang={l} test={group.open} title={`${group.className} · ${say(l, subjectKey(group.subject))}`} />);
  const score = (n: number | null) => (n === null ? t(group.final ? 'imp.missedOne' : 'imp.notYet') : `${n} / ${group.questions}`);

  return (
    <section lang={lang} data-imp-panel className="flex max-w-3xl flex-col gap-4">
      {portal}
      {back}
      <div className={CARD}>
        <h2 className="text-lg font-bold">{name}</h2>
        <p>{t(group.stopped ? 'imp.stopped' : 'imp.dates', { from: dayWords(group.startsOn, lang), to: dayWords(group.endsOn, lang) })}</p>
        <ul className="list-disc pl-5">{group.chapters.map((c) => <li key={c.key}>{`${c.number}. ${c.title[lang]}`}</li>)}</ul>
        <Result g={group} />
      </div>
      {!group.stopped && !group.final && (
        <div className={CARD}>
          <h3 className="text-base font-bold">{t(group.open === 'start' ? 'imp.paper.start' : 'imp.paper.end')}</h3>
          <p>{t(group.open === 'start' ? 'imp.paper.startHow' : 'imp.paper.endHow', { day: dayWords(group.open === 'start' ? group.endOpensOn : group.closesOn, lang) })}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" data-imp-print className={PRIMARY} onClick={() => printIn('en')}>{t('imp.print.en')}</button>
            <button type="button" className={QUIET} onClick={() => printIn('hi')}>{t('imp.print.hi')}</button>
          </div>
        </div>
      )}
      <div className={CARD}>
        <h3 className="text-base font-bold">{t('imp.children')}</h3>
        <ul className="divide-y divide-slate/10">
          {group.children.map((c) => (
            <li key={c.studentId} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className="min-w-[8rem] flex-1 text-base font-semibold">{c.name}{!c.here && <span className="block text-sm font-normal">{t('imp.left')}</span>}</span>
              <span>{t('imp.scores', { start: score(c.start), end: score(c.end) })}</span>
              {!group.stopped && !group.final && (
                <button type="button" data-imp-enter className={QUIET} aria-label={`${t('imp.enter')}: ${c.name}`} onClick={() => setEntering(c)}>
                  {t(c[group.open] === null ? 'imp.enter' : 'imp.change')}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
      {!group.stopped && <Practice group={group} />}
      <Weeks weeks={weeks} />
      {group.mayStop &&
        (asking ? (
          <div role="group" className={CARD}>
            <p className="font-semibold">{t('imp.stop.ask')}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={PRIMARY} onClick={() => void stop()}>{t('imp.stop.yes')}</button>
              <button type="button" className={QUIET} onClick={() => setAsking(false)}>{t('imp.stop.no')}</button>
            </div>
          </div>
        ) : (
          <button type="button" className={`${QUIET} self-start`} onClick={() => setAsking(true)}>{t('imp.stop')}</button>
        ))}
    </section>
  );
}

// One child's paper: a row of letters for each question. A question left alone is saved as blank.
function EnterAnswers({ groupId, child, test, paper, onDone }: { groupId: string; child: GroupChild; test: TestName; paper: PaperQuestion[]; onDone: (saved: boolean) => void }) {
  const { t, lang } = useT();
  const [answers, setAnswers] = useState<number[]>(() => (test === 'start' ? child.startAnswers : child.endAnswers) ?? paper.map(() => -1));
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(false);
  const blank = answers.filter((a) => a < 0).length;

  async function save() {
    setBusy(true);
    setBad(false);
    const res = await fetch(`/api/app/exams/improvement/${groupId}/answers`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId: child.studentId, test, answers }) }).catch(() => null);
    setBusy(false);
    if (res?.ok) onDone(true);
    else setBad(true);
  }
  return (
    <section lang={lang} data-imp-answers className="flex max-w-xl flex-col gap-4">
      <button type="button" className={`${QUIET} self-start`} onClick={() => onDone(false)}>{t('imp.back')}</button>
      <div className={CARD}>
        <h2 className="text-lg font-bold">{child.name}</h2>
        <p>{t('imp.answers.how')}</p>
        <ol className="flex flex-col gap-2">
          {paper.map((q, i) => (
            <li key={i} role="group" aria-label={t('imp.question', { n: i + 1 })} className="flex items-center gap-2">
              <span className="w-8 shrink-0 text-right font-semibold">{i + 1}</span>
              {q.options.map((_, o) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={answers[i] === o}
                  className={`h-12 w-12 rounded-md border text-base font-bold ${answers[i] === o ? 'border-sapphire bg-sapphire text-white' : 'border-slate/30 bg-white text-slate'}`}
                  onClick={() => setAnswers(answers.map((a, j) => (j === i ? (a === o ? -1 : o) : a)))}
                >
                  {LETTERS[o]}
                </button>
              ))}
            </li>
          ))}
        </ol>
        {blank > 0 && <p role="status">{t('imp.answers.blank', { n: blank })}</p>}
        {bad && <p role="alert" className="font-semibold">{t('imp.notSaved')}</p>}
        <button type="button" data-imp-save className={`${PRIMARY} self-start`} disabled={busy} onClick={() => void save()}>{t('imp.save')}</button>
      </div>
    </section>
  );
}

// The printed paper, in the language asked for. It carries no answers.
function Paper({ paper, lang, test, title }: { paper: PaperQuestion[]; lang: Lang; test: TestName; title: string }) {
  return (
    <div lang={lang} style={{ color: '#000', fontSize: '12pt', lineHeight: 1.45 }}>
      <p style={{ fontSize: '15pt', fontWeight: 700 }}>{title}</p>
      <p>{say(lang, test === 'start' ? 'imp.paper.start' : 'imp.paper.end')}</p>
      <p style={{ margin: '10pt 0' }}>{`${say(lang, 'imp.paper.name')} ______________________   ${say(lang, 'imp.paper.date')} ______________`}</p>
      <p style={{ marginBottom: '10pt' }}>{say(lang, 'imp.paper.rule')}</p>
      <ol>
        {paper.map((q, i) => (
          <li key={i} style={{ breakInside: 'avoid', marginBottom: '9pt' }}>
            <p style={{ fontWeight: 600 }}>{`${i + 1}. ${q.q[lang]}`}</p>
            {q.options.map((o, j) => <p key={j} style={{ paddingLeft: '16pt' }}>{`(${LETTERS[j]}) ${o[lang]}`}</p>)}
          </li>
        ))}
      </ol>
    </div>
  );
}
