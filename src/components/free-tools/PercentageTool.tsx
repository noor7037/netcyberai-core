'use client';

import { useMemo, useState } from 'react';
import { PERCENTAGE_EXAMPLE } from '@/demo-fixture/school-documents-example';
import { CBSE_SOURCES, NINE_POINT } from '@/lib/free-tools/cbse-grades';
import { EMPTY_PERCENT, percentageReport, type PercentInput, type PercentMode } from '@/lib/free-tools/percentage';
import { Choices, FieldInput } from './CertificateFields';
import { btnQuiet } from './ReportActions';
import { ReportTool } from './ReportTool';
import { MoreDetails, inputCls, panelCls } from './ToolFrame';

const MODES: Record<PercentMode, string> = { total: 'Total marks', subjects: 'Each subject', cgpa: 'CGPA to percentage', grades: 'Grades to CGPA' };
const SUBJECTS = ['English', 'Hindi', 'Mathematics', 'Science', 'Social Science'];
const MAX_SUBJECTS = 12;

// Marks to a percentage and a grade, and CBSE's own way from grades to a CGPA and its indicative percentage.
export function PercentageTool() {
  const [v, setV] = useState<PercentInput>(EMPTY_PERCENT);
  const set = (p: Partial<PercentInput>) => setV((o) => ({ ...o, ...p }));
  const row = (i: number, p: Partial<PercentInput['subjects'][number]>) => set({ subjects: v.subjects.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const blank = v.mode === 'total' ? !v.got && !v.outOf : v.mode === 'subjects' ? !v.subjects.some((s) => s.got.trim()) : v.mode === 'cgpa' ? !v.cgpa : !v.grades.some(Boolean);
  const out = useMemo(() => percentageReport(blank ? { ...PERCENTAGE_EXAMPLE, mode: v.mode, scale: v.scale } : v), [v, blank]);
  const fallback = useMemo(() => percentageReport({ ...PERCENTAGE_EXAMPLE, mode: v.mode }).report ?? undefined, [v.mode]);
  const marks = v.mode === 'total' || v.mode === 'subjects';

  return (
    <ReportTool
      key={v.mode}
      report={out.report}
      errors={blank && !v.scale ? [] : out.errors}
      example={blank}
      fallback={fallback}
      fileBase="percentage"
      rulesUpdated="1 January 2027"
      sourcePath="/free-tools/percentage-cgpa-calculator"
      privateReport
      below={
        <p className="text-sm text-slate/80">
          CBSE’s own papers:{' '}
          {CBSE_SOURCES.map((s, i) => (
            <span key={s.href}>
              {i > 0 && ', '}
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-royal-deep underline underline-offset-4">
                {s.label}
              </a>
            </span>
          ))}
          .
        </p>
      }
    >
      <div className={panelCls}>
        <Choices legend="I have" name="mode" options={Object.keys(MODES)} labels={MODES} value={v.mode} onChange={(m) => set({ mode: m as PercentMode })} />
        {v.mode === 'total' && (
          <div className="grid grid-cols-2 gap-4">
            <FieldInput f={{ id: 'got', label: 'Marks obtained', kind: 'number', max: 8 }} idPrefix="pc" value={v.got} hint={PERCENTAGE_EXAMPLE.got} onChange={(got) => set({ got })} />
            <FieldInput f={{ id: 'max', label: 'Maximum marks', kind: 'number', max: 8 }} idPrefix="pc" value={v.outOf} hint={PERCENTAGE_EXAMPLE.outOf} onChange={(outOf) => set({ outOf })} />
          </div>
        )}
        {v.mode === 'subjects' && (
          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-2 text-sm font-bold text-slate">Subject, marks, out of</legend>
            {v.subjects.map((s, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_5rem_5rem] gap-2">
                <input aria-label={`Subject ${i + 1}`} className={inputCls} maxLength={30} placeholder={SUBJECTS[i] ?? `Subject ${i + 1}`} value={s.name} onChange={(e) => row(i, { name: e.target.value })} />
                <input aria-label={`Marks in ${s.name || SUBJECTS[i] || `subject ${i + 1}`}`} className={`${inputCls} text-right`} inputMode="decimal" maxLength={7} placeholder={PERCENTAGE_EXAMPLE.subjects[i]?.got} value={s.got} onChange={(e) => row(i, { got: e.target.value })} />
                <input aria-label={`Maximum in ${s.name || SUBJECTS[i] || `subject ${i + 1}`}`} className={`${inputCls} text-right`} inputMode="decimal" maxLength={7} value={s.outOf} onChange={(e) => row(i, { outOf: e.target.value })} />
              </div>
            ))}
            <button type="button" className={`${btnQuiet} w-fit`} disabled={v.subjects.length >= MAX_SUBJECTS} onClick={() => set({ subjects: [...v.subjects, { name: '', got: '', outOf: '100' }] })}>
              Add a subject
            </button>
          </fieldset>
        )}
        {v.mode === 'cgpa' && <FieldInput f={{ id: 'cgpa', label: 'CGPA, out of 10', kind: 'number', max: 5 }} idPrefix="pc" value={v.cgpa} hint={PERCENTAGE_EXAMPLE.cgpa} onChange={(cgpa) => set({ cgpa })} />}
        {v.mode === 'grades' && (
          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-1 text-sm font-bold text-slate">The grades in five subjects</legend>
            <p className="text-sm text-slate/80">Leave out the additional sixth subject.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {v.grades.map((g, i) => (
                <label key={i} className="flex flex-col gap-1 text-sm font-medium text-slate">
                  {`Subject ${i + 1}`}
                  <select className={inputCls} value={g} onChange={(e) => set({ grades: v.grades.map((x, j) => (j === i ? e.target.value : x)) })}>
                    <option value="">Choose</option>
                    {NINE_POINT.map((b) => (
                      <option key={b.grade}>{b.grade}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {marks && (
          <MoreDetails label="Use your school’s own grades">
            <FieldInput f={{ id: 'scale', label: 'Grade and its lowest percentage', kind: 'text', max: 120, help: 'Like A:80, B:60, C:45, D:33, E:0. Blank uses CBSE’s nine point scale.' }} idPrefix="pc" value={v.scale} onChange={(scale) => set({ scale })} />
          </MoreDetails>
        )}
      </div>
    </ReportTool>
  );
}
