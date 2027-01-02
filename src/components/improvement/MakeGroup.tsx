'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import type { MessageKey } from '@/lib/i18n';
import type { ClassChoice, Options } from '@/lib/improvement/groups';
import { CARD, PRIMARY, QUIET, subjectKey } from './ImprovementView';

// The form that makes an improvement group (C668): class, subject, chapters, children, first day and the agreed points.

const FIELD = 'min-h-[48px] w-full rounded-md border border-slate/30 bg-white px-3 text-base text-slate';
const MAX_CHAPTERS = 6;
// The pilot's agreed shape (C680): 20 children, 10 points, and three in four (15 of 20) must sit both tests.
const LOWEST = 20;
const POINTS = '10';
const minimumFor = (children: number) => Math.ceil(children * 0.75);
const REASONS = ['chapters', 'children', 'date', 'target', 'minimum', 'too_few_questions'];

export function MakeGroup({ classes, today, onBack, onMade }: { classes: ClassChoice[]; today: string; onBack: () => void; onMade: (groupId: string) => void }) {
  const { t, lang } = useT();
  const [classId, setClassId] = useState('');
  const [options, setOptions] = useState<Options | null>(null);
  const [subject, setSubject] = useState('');
  const [chapters, setChapters] = useState<string[]>([]);
  const [children, setChildren] = useState<string[]>([]);
  const [startsOn, setStartsOn] = useState(today);
  const [points, setPoints] = useState(POINTS);
  const [ownMinimum, setOwnMinimum] = useState<string | null>(null); // null: three in four of the children chosen
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<MessageKey | null>(null);

  useEffect(() => {
    setOptions(null);
    setSubject('');
    setChapters([]);
    setChildren([]);
    setProblem(null);
    if (!classId) return;
    let live = true;
    fetch(`/api/app/exams/improvement/options?classId=${encodeURIComponent(classId)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('not loaded'))))
      .then((o: Options) => live && setOptions(o))
      .catch(() => live && setProblem('imp.failed'));
    return () => {
      live = false;
    };
  }, [classId]);

  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const book = options?.subjects.find((s) => s.subject === subject);
  const marked = options?.children.filter((c) => c.percent !== null) ?? [];

  const minimum = ownMinimum ?? String(minimumFor(children.length));

  async function make() {
    setBusy(true);
    setProblem(null);
    const res = await fetch('/api/app/exams/improvement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ classId, subject, chapterKeys: chapters, studentIds: children, startsOn, targetPoints: Number(points), minChildren: Number(minimum) }),
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setBusy(false);
    if (res?.ok) return onMade(body.groupId as string);
    setProblem(REASONS.includes(body?.code) ? (`imp.bad.${body.code}` as MessageKey) : 'imp.notSaved');
  }

  const tick = (key: string, on: boolean, label: string, note: string | null, change: () => void, off = false) => (
    <li key={key}>
      <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-md px-2 py-1 hover:bg-off-white">
        <input type="checkbox" className="h-5 w-5 shrink-0 accent-sapphire" checked={on} disabled={off} onChange={change} />
        <span className="flex-1">{label}</span>
        {note && <span className="shrink-0 text-slate/80">{note}</span>}
      </label>
    </li>
  );

  return (
    <section lang={lang} className="flex max-w-3xl flex-col gap-4">
      <button type="button" className={`${QUIET} self-start`} onClick={onBack}>{t('imp.back')}</button>
      <div className={CARD}>
        <label className="flex flex-col gap-1 font-semibold">
          {t('imp.form.class')}
          <select data-imp-class className={FIELD} value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">{t('imp.form.choose')}</option>
            {classes.map((c) => <option key={c.classId} value={c.classId}>{c.name}</option>)}
          </select>
        </label>
        {options && options.subjects.length === 0 && <p role="status">{t('imp.form.noBook')}</p>}
        {options && options.subjects.length > 0 && (
          <label className="flex flex-col gap-1 font-semibold">
            {t('imp.form.subject')}
            <select data-imp-subject className={FIELD} value={subject} onChange={(e) => { setSubject(e.target.value); setChapters([]); }}>
              <option value="">{t('imp.form.choose')}</option>
              {options.subjects.map((s) => <option key={s.subject} value={s.subject}>{t(subjectKey(s.subject))}</option>)}
            </select>
          </label>
        )}
      </div>
      {book && options && (
        <>
          <fieldset className={CARD}>
            <legend className="float-left text-base font-bold">{t('imp.form.chapters')}</legend>
            <p>{t('imp.form.chaptersHow', { max: MAX_CHAPTERS })}</p>
            {book.ncert && <p data-imp-ncert>{t('imp.form.ncert')}</p>}
            <ul data-imp-chapters>
              {book.chapters.map((c) => tick(c.key, chapters.includes(c.key), `${c.number}. ${c.title[lang]}`, null, () => setChapters(flip(chapters, c.key)), !chapters.includes(c.key) && chapters.length >= MAX_CHAPTERS))}
            </ul>
          </fieldset>
          <fieldset className={CARD}>
            <legend className="float-left text-base font-bold">{t('imp.form.children', { n: children.length })}</legend>
            <p>{t(marked.length ? 'imp.form.childrenHow' : 'imp.form.noMarks')}</p>
            {marked.length > 0 && (
              <button type="button" className={`${QUIET} self-start`} onClick={() => setChildren(marked.slice(0, LOWEST).map((c) => c.studentId))}>
                {t('imp.form.lowest', { n: Math.min(LOWEST, marked.length) })}
              </button>
            )}
            <ul data-imp-children>
              {options.children.map((c) => tick(c.studentId, children.includes(c.studentId), c.name, c.percent === null ? t('imp.form.noMark') : `${c.percent}%`, () => setChildren(flip(children, c.studentId))))}
            </ul>
          </fieldset>
          <div className={CARD}>
            <label className="flex flex-col gap-1 font-semibold">
              {t('imp.form.start')}
              <input type="date" className={FIELD} min={today} value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 font-semibold">
              {t('imp.form.points')}
              <input type="number" inputMode="numeric" min={1} max={60} className={FIELD} value={points} onChange={(e) => setPoints(e.target.value)} />
              <span className="font-normal">{t('imp.form.pointsHow')}</span>
            </label>
            <label className="flex flex-col gap-1 font-semibold">
              {t('imp.form.minimum')}
              <input data-imp-min type="number" inputMode="numeric" min={1} max={children.length || 1} className={FIELD} value={minimum} onChange={(e) => setOwnMinimum(e.target.value)} />
              <span className="font-normal">{t('imp.form.minimumHow')}</span>
            </label>
            <p>{t('imp.form.fixed')}</p>
            <button type="button" data-imp-make className={`${PRIMARY} self-start`} disabled={busy || !chapters.length || !children.length || !startsOn} onClick={() => void make()}>
              {t(busy ? 'imp.form.making' : 'imp.form.make')}
            </button>
          </div>
        </>
      )}
      {problem && <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm font-semibold text-slate">{t(problem)}</p>}
    </section>
  );
}
