'use client';

import { useT } from '@/components/app-shell/LangContext';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { ExamsScreen } from '@/lib/exams/exams';
import { TAP } from './SchemeParts';

// The form for one paper of an exam (a class, a subject, its date and each part's maximum), used when an exam is made
// and when a paper is added to it (docs/27 row 9b, C214).

export type PaperForm = { classId: string; subjectId: string; date: string; maxima: Record<string, string> };
export const emptyPaper = (): PaperForm => ({ classId: '', subjectId: '', date: '', maxima: {} });
const toNumber = (text: string): number | null => (text.trim() === '' ? null : Number(text.trim().replace(',', '.')));
export const paperPayload = (p: PaperForm) => ({
  classId: p.classId,
  subjectId: p.subjectId,
  date: p.date || null,
  unitIds: [],
  maxima: Object.fromEntries(Object.entries(p.maxima).map(([k, v]) => [k, toNumber(v)]).filter(([, v]) => v !== null)),
});

export function PaperRow({ index, idPrefix, paper, parts, data, onChange, onRemove }: { index: number; idPrefix: string; paper: PaperForm; parts: { key: string; name: string }[]; data: ExamsScreen; onChange: (p: PaperForm) => void; onRemove?: () => void }) {
  const { t } = useT();
  const id = (what: string) => `${idPrefix}-${index}-${what}`;
  return (
    <fieldset data-paper-row={index} className="flex flex-col gap-3 rounded-md border border-slate/10 p-3">
      <legend className="px-1 font-semibold">{t('ex.make.paperN', { n: index + 1 })}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        <Select id={id('class')} label={t('ex.make.class')} value={paper.classId} onChange={(e) => onChange({ ...paper, classId: e.target.value })}>
          <option value="">—</option>
          {data.classes.map((c) => (
            <option key={c.classId} value={c.classId}>{c.name}</option>
          ))}
        </Select>
        <Select id={id('subject')} label={t('ex.make.subject')} value={paper.subjectId} onChange={(e) => onChange({ ...paper, subjectId: e.target.value })}>
          <option value="">—</option>
          {data.subjects.map((s) => (
            <option key={s.subjectId} value={s.subjectId}>{s.name}</option>
          ))}
        </Select>
        <Input id={id('date')} type="date" label={t('ex.make.date')} value={paper.date} onChange={(e) => onChange({ ...paper, date: e.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {parts.map((part) => (
          <Input key={part.key} id={id(`max-${part.key}`)} inputMode="decimal" label={t('ex.make.max', { part: part.name })} value={paper.maxima[part.key] ?? ''} onChange={(e) => onChange({ ...paper, maxima: { ...paper.maxima, [part.key]: e.target.value } })} />
        ))}
      </div>
      {onRemove && (
        <button type="button" className={`${TAP} self-start`} onClick={onRemove}>{t('ex.make.removePaper')}</button>
      )}
    </fieldset>
  );
}
