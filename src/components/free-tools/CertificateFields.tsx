'use client';

import { useEffect, useState } from 'react';
import { toIsoDate } from '@/lib/certificates/bulk';
import type { CertField, CertRows, CertTable, CertType } from '@/lib/certificates/definitions';
import { SUGGEST } from '@/lib/certificates/studio-form';
import { formatDate } from '@/lib/certificates/words';
import { btnQuiet } from './ReportActions';
import { inputCls } from './ToolFrame';

// The boxes of one document. An error sits beside its own box; a date is typed straight through as DD/MM/YYYY.

const chip =
  'inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-royal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';
const chipOn = 'border-sapphire bg-sapphire text-white';
const chipOff = 'border-slate/25 bg-white text-slate hover:bg-off-white';

export function FieldError({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} className="text-sm font-semibold text-red-800">
      {text}
    </p>
  ) : null;
}

// One choice out of a few, each a full-size target.
export function Choices({ legend, name, options, value, onChange, labels }: { legend: string; name: string; options: readonly string[]; value: string; onChange: (v: string) => void; labels?: Record<string, string> }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className={`${chip} ${value === o ? chipOn : chipOff}`}>
            <input type="radio" className="sr-only" name={name} value={o} checked={value === o} onChange={() => onChange(o)} />
            {labels?.[o] ?? o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// Keeps what is typed until it is a real date; the document then holds the date itself.
function DateInput({ id, value, onChange, invalid, describedBy, hint }: { id: string; value: string; onChange: (v: string) => void; invalid: boolean; describedBy?: string; hint?: string }) {
  const shown = (v: string) => (toIsoDate(v) ? formatDate(toIsoDate(v) as string) : v);
  const [text, setText] = useState(shown(value));
  useEffect(() => setText((t) => ((toIsoDate(t) ?? t) === value ? t : shown(value))), [value]);
  return (
    <input
      id={id}
      className={inputCls}
      inputMode="numeric"
      autoComplete="off"
      placeholder={hint ?? 'DD/MM/YYYY'}
      maxLength={10}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      value={text}
      onChange={(e) => {
        let t = e.target.value.replace(/[^\d/.-]/g, '');
        // Slashes come by themselves while typing forward.
        if (t.length > text.length && /^(\d{2}|\d{2}\/\d{2})$/.test(t)) t += '/';
        setText(t);
        onChange(toIsoDate(t) ?? t);
      }}
    />
  );
}

export function FieldInput({ f, value, onChange, idPrefix, error, hint }: { f: CertField; value: string; onChange: (v: string) => void; idPrefix: string; error?: string; hint?: string }) {
  const id = `${idPrefix}-${f.id}`;
  const errId = `${id}-error`;
  const helpId = f.help ? `${id}-help` : undefined;
  const described = [error ? errId : '', helpId ?? ''].filter(Boolean).join(' ') || undefined;
  const options = (f.options ?? []).filter(Boolean);
  if (f.kind === 'select' && options.length <= 7) {
    return (
      <div className="flex flex-col gap-1.5" id={id} tabIndex={-1}>
        <Choices legend={f.label} name={id} options={options} value={value} onChange={onChange} />
        {f.help && <p className="text-xs text-slate/70">{f.help}</p>}
        <FieldError id={errId} text={error} />
      </div>
    );
  }
  const suggest = SUGGEST[f.id];
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate">
        {f.label}
      </label>
      {f.kind === 'select' ? (
        <select id={id} className={inputCls} value={value} aria-invalid={Boolean(error) || undefined} aria-describedby={described} onChange={(e) => onChange(e.target.value)}>
          {(f.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o || 'Choose'}
            </option>
          ))}
        </select>
      ) : f.kind === 'date' ? (
        <DateInput id={id} value={value} onChange={onChange} invalid={Boolean(error)} describedBy={described} />
      ) : (
        <input
          id={id}
          className={inputCls}
          inputMode={f.kind === 'number' ? 'decimal' : undefined}
          maxLength={f.max}
          autoComplete="off"
          placeholder={hint}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={described}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {suggest && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={`Ready answers for ${f.label.toLowerCase()}`}>
          {suggest.map((s) => (
            <button key={s} type="button" aria-pressed={value === s} className={`${chip} ${value === s ? chipOn : chipOff}`} onClick={() => onChange(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {f.help && (
        <p id={helpId} className="text-xs text-slate/70">
          {f.help}
        </p>
      )}
      <FieldError id={errId} text={error} />
    </div>
  );
}

const remove =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal';

// Subjects and marks, or fee heads: one short line each, wide enough to read on a phone.
export function RowsInput({ type, table, rows, onChange, split, error }: { type: CertType; table: CertTable; rows: CertRows[string]; onChange: (rows: CertRows[string]) => void; split: boolean; error?: string }) {
  const marks = type === 'marksheet';
  const cols = marks
    ? [{ id: 'subject', label: 'Subject' }, { id: 'theory', label: split ? 'Theory' : 'Marks' }, ...(split ? [{ id: 'practical', label: 'Practical' }] : []), { id: 'max', label: 'Out of' }]
    : table.columns;
  const one = ({ 'fee-receipt': 'a fee head', salary: table.id === 'earnings' ? 'an earning' : 'a deduction' } as Partial<Record<CertType, string>>)[type] ?? 'a line';
  const nameOf = (r: CertRows[string][number]) => r[cols[0].id] ?? '';
  const grid = marks ? (split ? 'grid-cols-[minmax(0,1fr)_3.25rem_3.25rem_3.25rem_2.75rem]' : 'grid-cols-[minmax(0,1fr)_4rem_4rem_2.75rem]') : 'grid-cols-[minmax(0,1fr)_7.5rem_2.75rem]';
  const blank = () => Object.fromEntries(table.columns.map((c) => [c.id, c.id === 'max' ? '100' : '']));
  return (
    <fieldset id={table.optional ? undefined : 'cert-rows'} tabIndex={-1} className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-bold text-slate">{table.label}</legend>
      <div aria-hidden="true" className={`grid ${grid} gap-1.5 text-xs font-semibold text-slate/70`}>
        {cols.map((c) => (
          <span key={c.id}>{c.label}</span>
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={i} className={`grid ${grid} items-center gap-1.5`}>
          {cols.map((c, ci) => (
            <input
              key={c.id}
              aria-label={`${c.label}, line ${i + 1}${ci && nameOf(r) ? `, ${nameOf(r)}` : ''}`}
              className={`${inputCls} !px-2 ${ci ? 'text-right tabular-nums' : ''}`}
              inputMode={ci ? (marks && c.id !== 'max' ? 'text' : 'decimal') : undefined}
              maxLength={ci ? 12 : 60}
              autoComplete="off"
              value={r[c.id] ?? ''}
              onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, [c.id]: e.target.value } : x)))}
            />
          ))}
          <button type="button" aria-label={`Remove ${nameOf(r) || `line ${i + 1}`}`} className={remove} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <FieldError id={`cert-rows-error-${table.id}`} text={error} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={btnQuiet} disabled={rows.length >= table.maxRows} onClick={() => onChange([...rows, blank()])}>
          {marks ? 'Add a subject' : `Add ${one}`}
        </button>
        {marks && <span className="text-xs text-slate/70">Write AB for absent.</span>}
      </div>
    </fieldset>
  );
}
