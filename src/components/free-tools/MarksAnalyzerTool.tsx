'use client';

import { useEffect, useMemo, useRef, useState, type ClipboardEvent } from 'react';
import { Icon } from '@/components/visual/Icons';
import { parseCsv } from '@/lib/import/csv';
import { UI, type Lang } from '@/lib/free-tools/engine';
import { analyseMarks, renameSubject, type MarksInput, type StudentMarks, type Subject } from '@/lib/free-tools/marks';
import { LangToggle } from './ToolShell';
import { btnQuiet } from './ReportActions';
import { ReportTool } from './ReportTool';
import { MoreDetails, inputCls, panelCls } from './ToolFrame';

const RULES_UPDATED = '27 September 2026';
const KEY = 'nca-free-tool:exam-marks-analyzer';

const BLANK: MarksInput = {
  exam: '',
  subjects: ['English', 'Hindi', 'Mathematics', 'Science', 'Social Science'].map((name) => ({ name, max: '100', pass: '33' })),
  students: Array.from({ length: 5 }, () => ({ name: '', roll: '', marks: {}, previous: '' })),
  grades: 'A1:91, A2:81, B1:71, B2:61, C1:51, C2:41, D:33, E:0',
  atRiskBelow: '40',
};

const T = {
  exam: { en: 'Exam name', hi: 'Exam ka naam' },
  subjects: { en: 'Subjects', hi: 'Subjects' },
  subject: { en: 'Subject', hi: 'Subject' },
  max: { en: 'Maximum marks', hi: 'Maximum marks' },
  pass: { en: 'Pass marks', hi: 'Pass marks' },
  addSubject: { en: 'Add subject', hi: 'Subject jodein' },
  students: { en: 'Marks', hi: 'Marks' },
  student: { en: 'Student', hi: 'Student' },
  roll: { en: 'Roll', hi: 'Roll' },
  previous: { en: 'Previous %', hi: 'Pichhla %' },
  addStudent: { en: 'Add student', hi: 'Student jodein' },
  grades: { en: 'Grade scale (grade:lowest percentage)', hi: 'Grade scale (grade:sabse kam percentage)' },
  gradesHelp: {
    en: 'Change this to your board’s or school’s scale. Example shown is the common eight-band scale.',
    hi: 'Apne board ya school ka scale likhein. Dikhaya gaya aam aath-band scale hai.',
  },
  taken: {
    en: 'Another subject already has that name, so the old name is back. No marks were changed.',
    hi: 'Ye naam doosre subject ka hai, isliye purana naam wapas aa gaya. Koi marks nahi badle.',
  },
  risk: { en: 'At-risk below (overall %)', hi: 'At-risk seema (kul %)' },
  csvHelp: {
    en: 'Paste from Excel into any box, or open a CSV: Student, Roll, one column per subject, Previous %. Write AB for absent.',
    hi: 'Excel se kisi bhi box mein paste karein, ya CSV kholein: Student, Roll, har subject ka ek column, Previous %. Absent ke liye AB likhein.',
  },
};

// The name is saved when the box loses focus or Enter is pressed, never letter by letter: a half-typed name can
// match another subject, and the marks are stored under the name.
function SubjectName({ label, placeholder, value, onCommit }: { label: string; placeholder: string; value: string; onCommit: (name: string) => boolean }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => setDraft(onCommit(draft) ? draft.trim() : value);
  return (
    <input
      aria-label={label}
      placeholder={placeholder}
      className={inputCls}
      maxLength={30}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  );
}

export function MarksAnalyzerTool({ example }: { example: MarksInput }) {
  const [lang, setLang] = useState<Lang>('en');
  const [data, setData] = useState<MarksInput>(BLANK);
  // The boxes are the teacher's own from the start; the example stays beside them until there is a mark to report.
  const isExample = !data.students.some((s) => s.name.trim() || Object.values(s.marks).some((m) => m.trim()));
  const [msg, setMsg] = useState('');
  const [taken, setTaken] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const L = (k: keyof typeof T) => T[k][lang];

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        setData({ ...BLANK, ...(JSON.parse(raw) as MarksInput) });
      }
    } catch {
      /* nothing saved */
    }
  }, []);

  const update = (next: MarksInput) => {
    setData(next);
  };
  const setSubject = (i: number, patch: Partial<Omit<Subject, 'name'>>) => update({ ...data, subjects: data.subjects.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  // False when another subject already has the name, so the box goes back to the old one.
  const rename = (i: number, name: string): boolean => {
    const next = renameSubject(data, i, name);
    if (next && next !== data) update(next);
    setTaken(next === null);
    return next !== null;
  };
  const setStudent = (i: number, patch: Partial<StudentMarks>) => update({ ...data, students: data.students.map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  // Empty lines are for typing in, not students.
  const filled = useMemo(() => ({ ...data, students: data.students.filter((s) => s.name.trim() || s.roll.trim() || Object.values(s.marks).some((m) => m.trim())) }), [data]);
  const result = useMemo(() => analyseMarks(filled, lang), [filled, lang]);
  const fallback = useMemo(() => analyseMarks(example, lang).report, [example, lang]);
  const names = data.subjects.map((s) => s.name).filter(Boolean);

  async function importCsv(file: File) {
    if (file.size > 2_000_000) return setMsg(lang === 'en' ? 'That file is over 2 MB.' : 'File 2 MB se badi hai.');
    importTable(parseCsv(await file.text()));
  }

  // Cells copied from Excel: a whole list with its headings replaces the boxes, and a block of marks lands where it is
  // pasted, across the subjects and down the class.
  function pasteMarks(e: ClipboardEvent<HTMLInputElement>, si: number, col: number) {
    const text = e.clipboardData.getData('text/plain');
    if (!/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    const cells = text
      .replace(/\r/g, '')
      .replace(/\n$/, '')
      .split('\n')
      .map((l) => l.split('\t').map((c) => c.trim()));
    if (cells.length > 1 && cells[0].some((c) => /^(student|name|student name)$/i.test(c))) return importTable(cells);
    const order = ['roll', 'name', ...names, 'previous'];
    const students = data.students.map((s) => ({ ...s, marks: { ...s.marks } }));
    cells.slice(0, 300 - si).forEach((line, i) => {
      const s = (students[si + i] ??= { name: '', roll: '', marks: {}, previous: '' });
      line.forEach((v, j) => {
        const key = order[col + j];
        if (key === undefined) return;
        if (key === 'roll' || key === 'name' || key === 'previous') s[key] = v;
        else s.marks[key] = v;
      });
    });
    update({ ...data, students });
    setMsg(lang === 'en' ? `Pasted ${cells.length} rows.` : `${cells.length} rows paste hui.`);
  }

  function importTable(table: string[][]) {
    if (table.length < 2) return setMsg(lang === 'en' ? 'The file has no data rows.' : 'File mein data rows nahi.');
    const head = table[0].map((h) => h.trim());
    const find = (...keys: string[]) => head.findIndex((h) => keys.includes(h.toLowerCase()));
    const iName = find('student', 'name', 'student name');
    const iRoll = find('roll', 'roll no', 'roll number');
    const iPrev = find('previous %', 'previous', 'previous percentage');
    const subjectCols = head.map((h, i) => ({ h, i })).filter(({ i }) => ![iName, iRoll, iPrev].includes(i) && head[i]);
    if (iName < 0 || subjectCols.length === 0)
      return setMsg(lang === 'en' ? 'Need a Student column and at least one subject column.' : 'Student column aur kam se kam ek subject column chahiye.');
    const existing = new Map(data.subjects.map((s) => [s.name.toLowerCase(), s]));
    const subjects = subjectCols.map(({ h }) => existing.get(h.toLowerCase()) ?? { name: h, max: '100', pass: '33' });
    const students = table.slice(1, 301).map((r) => ({
      name: (r[iName] ?? '').trim(),
      roll: iRoll >= 0 ? (r[iRoll] ?? '').trim() : '',
      previous: iPrev >= 0 ? (r[iPrev] ?? '').trim() : '',
      marks: Object.fromEntries(subjectCols.map(({ h, i }) => [h, (r[i] ?? '').trim()])),
    }));
    update({ ...data, subjects, students });
    setMsg(
      lang === 'en'
        ? `Imported ${students.length} students and ${subjects.length} subjects. Check maximum and pass marks.`
        : `${students.length} students aur ${subjects.length} subjects import hue. Maximum aur pass marks jaanchein.`,
    );
  }

  function exportTemplate() {
    const head = ['Student', 'Roll', ...names, 'Previous %'];
    const lines = [head, ...data.students.map((s) => [s.name, s.roll, ...names.map((n) => s.marks[n] ?? ''), s.previous])];
    const csv = lines.map((l) => l.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'marks.csv';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <LangToggle lang={lang} setLang={setLang} />
      <button type="button" className={btnQuiet} onClick={() => (setData(BLANK), setMsg(''))}>
        {UI.clear[lang]}
      </button>
      {!isExample && (
        <button
          type="button"
          className={btnQuiet}
          onClick={() => {
            try {
              window.localStorage.setItem(KEY, JSON.stringify(data));
              setMsg(UI.saved[lang]);
            } catch {
              setMsg(lang === 'en' ? 'This browser does not allow saving.' : 'Ye browser save nahi karne deta.');
            }
          }}
        >
          {UI.save[lang]}
        </button>
      )}
      <button
        type="button"
        className={btnQuiet}
        onClick={() => {
          try {
            window.localStorage.removeItem(KEY);
          } catch {
            /* nothing saved */
          }
          setMsg('');
        }}
      >
        {UI.clearSaved[lang]}
      </button>
    </div>
  );

  return (
    <ReportTool
      report={isExample ? null : result.report}
      errors={isExample ? undefined : result.errors}
      example={isExample}
      fallback={fallback}
      lang={lang}
      fileBase={`Marks analysis ${data.exam}`}
      rulesUpdated={RULES_UPDATED}
      sourcePath="/free-tools/exam-marks-analyzer"
      wide
    >
      <form className={panelCls} onSubmit={(e) => e.preventDefault()} noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="mk-exam" className="text-sm font-medium text-slate">
            {L('exam')}
          </label>
          <input id="mk-exam" className={inputCls} maxLength={60} value={data.exam} onChange={(e) => update({ ...data, exam: e.target.value })} />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-base font-extrabold text-sapphire">{L('students')}</legend>
          <p className="text-sm text-slate/70">{L('csvHelp')}</p>
          <div className="nca-scroll relative overflow-x-auto" role="region" aria-label={L('students')} tabIndex={0}>
            <table className="w-full min-w-[34rem] border-collapse text-sm">
              <thead>
                <tr>
                  <th scope="col" className="px-1 text-left text-xs font-bold text-slate">
                    {L('roll')}
                  </th>
                  <th scope="col" className="px-1 text-left text-xs font-bold text-slate">
                    {L('student')}
                  </th>
                  {names.map((nm) => (
                    <th key={nm} scope="col" className="px-1 text-left text-xs font-bold text-slate">
                      {nm}
                    </th>
                  ))}
                  <th scope="col" className="px-1 text-left text-xs font-bold text-slate">
                    {L('previous')}
                  </th>
                  <th scope="col">
                    <span className="sr-only">{UI.remove[lang]}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((s, i) => (
                  <tr key={i}>
                    <td className="p-1">
                      <input
                        aria-label={`${L('roll')}, row ${i + 1}`}
                        className={`${inputCls} w-16`}
                        maxLength={10}
                        value={s.roll}
                        onPaste={(e) => pasteMarks(e, i, 0)}
                        onChange={(e) => setStudent(i, { roll: e.target.value })}
                      />
                    </td>
                    <td className="p-1">
                      <input
                        aria-label={`${L('student')}, row ${i + 1}`}
                        className={`${inputCls} min-w-[9rem]`}
                        maxLength={60}
                        value={s.name}
                        onPaste={(e) => pasteMarks(e, i, 1)}
                        onChange={(e) => setStudent(i, { name: e.target.value })}
                      />
                    </td>
                    {names.map((nm, ni) => (
                      <td key={nm} className="p-1">
                        <input
                          onPaste={(e) => pasteMarks(e, i, ni + 2)}
                          aria-label={`${nm}, ${s.name || `row ${i + 1}`}`}
                          className={`${inputCls} w-16 !px-2 text-right tabular-nums`}
                          inputMode="decimal"
                          maxLength={6}
                          value={s.marks[nm] ?? ''}
                          onChange={(e) => setStudent(i, { marks: { ...s.marks, [nm]: e.target.value } })}
                        />
                      </td>
                    ))}
                    <td className="p-1">
                      <input
                        aria-label={`${L('previous')}, ${s.name || `row ${i + 1}`}`}
                        className={`${inputCls} w-20`}
                        inputMode="decimal"
                        maxLength={6}
                        value={s.previous}
                        onChange={(e) => setStudent(i, { previous: e.target.value })}
                      />
                    </td>
                    <td className="p-1">
                      <button
                        type="button"
                        aria-label={`${UI.remove[lang]} ${s.name || `row ${i + 1}`}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
                        onClick={() => update({ ...data, students: data.students.filter((_, j) => j !== i) })}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={btnQuiet}
              disabled={data.students.length >= 300}
              onClick={() => update({ ...data, students: [...data.students, { name: '', roll: '', marks: {}, previous: '' }] })}
            >
              + {L('addStudent')}
            </button>
            <button type="button" className={btnQuiet} onClick={() => fileRef.current?.click()}>
              <Icon name="download" className="h-4 w-4 rotate-180" /> {UI.importCsv[lang]}
            </button>
            <button type="button" className={btnQuiet} onClick={exportTemplate}>
              <Icon name="download" className="h-4 w-4" /> CSV
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importCsv(f);
                e.target.value = '';
              }}
            />
            <span role="status" className="text-sm font-semibold text-emerald-text">
              {msg}
            </span>
          </div>
        </fieldset>
        <MoreDetails label={`${L('subjects')}, ${L('grades').split(' (')[0].toLowerCase()}`} count={data.subjects.length + 2}>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-base font-extrabold text-sapphire">{L('subjects')}</legend>
            {data.subjects.map((s, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem_44px] items-end gap-2">
                <SubjectName label={`${L('subject')} ${i + 1}`} placeholder={L('subject')} value={s.name} onCommit={(name) => rename(i, name)} />
                <input
                  aria-label={`${L('max')}, ${s.name || i + 1}`}
                  title={L('max')}
                  type="number"
                  inputMode="decimal"
                  min={1}
                  className={inputCls}
                  value={s.max}
                  onChange={(e) => setSubject(i, { max: e.target.value })}
                />
                <input
                  aria-label={`${L('pass')}, ${s.name || i + 1}`}
                  title={L('pass')}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  className={inputCls}
                  value={s.pass}
                  onChange={(e) => setSubject(i, { pass: e.target.value })}
                />
                <button
                  type="button"
                  aria-label={`${UI.remove[lang]} ${s.name || i + 1}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
                  onClick={() => update({ ...data, subjects: data.subjects.filter((_, j) => j !== i) })}
                >
                  ✕
                </button>
              </div>
            ))}
            <p className="text-xs text-slate/70">
              {L('subject')} · {L('max')} · {L('pass')}
            </p>
            <p role="status" className={taken ? 'text-sm font-semibold text-red-800' : 'sr-only'}>
              {taken ? L('taken') : ''}
            </p>
            <button
              type="button"
              className={`${btnQuiet} w-fit`}
              disabled={data.subjects.length >= 15}
              onClick={() => update({ ...data, subjects: [...data.subjects, { name: '', max: '100', pass: '33' }] })}
            >
              + {L('addSubject')}
            </button>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="mk-grades" className="text-sm font-medium text-slate">
              {L('grades')}
            </label>
            <input id="mk-grades" aria-describedby="mk-grades-help" className={inputCls} value={data.grades} onChange={(e) => update({ ...data, grades: e.target.value })} />
            <p id="mk-grades-help" className="text-xs text-slate/70">
              {L('gradesHelp')}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="mk-risk" className="text-sm font-medium text-slate">
              {L('risk')}
            </label>
            <input
              id="mk-risk"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              className={inputCls}
              value={data.atRiskBelow}
              onChange={(e) => update({ ...data, atRiskBelow: e.target.value })}
            />
          </div>
        </MoreDetails>
      </form>
      {toolbar}
    </ReportTool>
  );
}
