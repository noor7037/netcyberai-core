'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { examTypeName, offeredExamTypes } from '@/lib/contracts/exam-types';
import type { ExamsScreen } from '@/lib/exams/exams';
import { examName, fillExam, MAX_PAPERS, paperKey } from '@/lib/exams/fill';
import { paperPayload } from './PaperForm';
import { PRIMARY, TAP } from './SchemeParts';
import { dayWords } from './exam-format';

// "Make an exam" in one go (C691): which exam, the first day and the marks; every class and its papers are filled in
// from the teachers' subjects and shown as chips, each taken out with a tap. The form for one paper at a time stays.

export type FilledExam = { name: string; term: string | null; examType: string; papers: ReturnType<typeof paperPayload>[] };

export function MakeExam({ data, parts, busy, onMake, onByHand, cancelHref }: { data: ExamsScreen; parts: { key: string; name: string }[]; busy: boolean; onMake: (exam: FilledExam) => void; onByHand: () => void; cancelHref: string }) {
  const { t, lang } = useT();
  const [type, setType] = useState('');
  const [firstDay, setFirstDay] = useState('');
  const [maxima, setMaxima] = useState<Record<string, string>>({});
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [name, setName] = useState<string | null>(null); // null: the name the type gives
  const [term, setTerm] = useState('');

  const filled = fillExam({ classes: data.classes, subjects: data.subjects, taught: data.taught, removed, firstDay, weekdays: data.calendar.weekdays, holidays: data.calendar.holidays });
  const given = type ? examName(examTypeName(data.examTypes, type, lang), data.exams.map((e) => e.name)) : '';
  const shownName = name ?? given;
  const marks = parts.some((p) => (maxima[p.key] ?? '').trim() !== '');
  const count = filled.papers.length;
  const ready = !!type && !!firstDay && marks && count > 0 && !!shownName.trim();
  // The Staff page is the principal's and the school admin's: an academic coordinator is not sent to it.
  const staffLink = data.role === 'principal' || data.role === 'school_admin' ? (
    <a href="/app/staff?tab=teaching" className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline">{t('c691.exam.openStaff')}</a>
  ) : null;
  const toggle = (key: string) => {
    const next = new Set(removed);
    if (!next.delete(key)) next.add(key);
    setRemoved(next);
  };
  const make = () =>
    onMake({ name: shownName, term: term || null, examType: type, papers: filled.papers.map((p) => paperPayload({ ...p, maxima })) });

  return (
    <div data-exam-fill className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Select id="make-type" label={t('c691.exam.which')} value={type} onChange={(e) => { setType(e.target.value); setName(null); }}>
          <option value="">{t('c691.exam.choose')}</option>
          {offeredExamTypes(data.examTypes).map((x) => (
            <option key={x.key} value={x.key}>{lang === 'hi' ? x.hi : x.en}</option>
          ))}
        </Select>
        <Input id="make-day" type="date" label={t('c691.exam.firstDay')} value={firstDay} onChange={(e) => setFirstDay(e.target.value)} />
        {parts.map((part) => (
          <Input key={part.key} id={`make-max-${part.key}`} inputMode="decimal" label={parts.length > 1 ? t('ex.make.max', { part: part.name }) : t('c691.exam.marks')} value={maxima[part.key] ?? ''} onChange={(e) => setMaxima({ ...maxima, [part.key]: e.target.value })} />
        ))}
      </div>

      {filled.classes.length === 0 ? (
        <p data-exam-fill-none className="rounded-md bg-off-white px-3 py-2">
          {t('c691.exam.noSubjects')} {staffLink}
        </p>
      ) : (
        <ul data-exam-fill-list className="flex flex-col divide-y divide-slate/10 rounded-md border border-slate/10">
          {filled.classes.map((c) => (
            <li key={c.classId} data-fill-class={c.classId} className="flex flex-col gap-1 p-2 sm:flex-row sm:items-start sm:gap-3">
              <h3 className="shrink-0 font-bold sm:w-16 sm:py-3">{c.name}</h3>
              <div className="flex flex-wrap gap-2">
                {c.subjects.map((s) => (
                  <button
                    key={s.subjectId}
                    type="button"
                    data-fill-chip={paperKey(c.classId, s.subjectId)}
                    aria-pressed={s.on}
                    onClick={() => toggle(paperKey(c.classId, s.subjectId))}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${s.on ? 'border-royal bg-royal/10 text-royal-deep' : 'border-dashed border-slate/30 bg-white text-slate/70 line-through'}`}
                  >
                    {s.name}
                    {s.date && <span className="font-normal">{dayWords(s.date, lang)}</span>}
                    {s.on && <span aria-hidden="true">×</span>}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {filled.without.length > 0 && filled.classes.length > 0 && (
        <p data-exam-fill-without className="text-slate/70">
          {t('c691.exam.without', { classes: filled.without.join(', ') })} {staffLink}
        </p>
      )}

      {type && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Input id="make-name" label={t('ex.make.name')} maxLength={120} value={shownName} onChange={(e) => setName(e.target.value)} />
          {(data.scheme?.terms.length ?? 0) > 0 && (
            <Select id="make-term" label={t('ex.make.term')} value={term} onChange={(e) => setTerm(e.target.value)}>
              <option value="">{t('ex.make.noTerm')}</option>
              {data.scheme!.terms.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </Select>
          )}
        </div>
      )}
      {count > MAX_PAPERS && <p data-exam-fill-limit className="rounded-md bg-off-white px-3 py-2">{t('c691.exam.limit', { max: MAX_PAPERS, total: count, rest: count - MAX_PAPERS })}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" data-exam-fill-save className={PRIMARY} disabled={busy || !ready} onClick={make}>
          {count ? t('c691.exam.make', { n: Math.min(count, MAX_PAPERS) }) : t('ex.make.save')}
        </button>
        <button type="button" data-exam-by-hand className={TAP} onClick={onByHand}>{t('c691.exam.byHand')}</button>
        <Link href={cancelHref} className={TAP}>{t('ex.cancel')}</Link>
      </div>
    </div>
  );
}
