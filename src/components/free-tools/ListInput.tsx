'use client';

import { useEffect, useId, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import { LIST_FILES, fileToTable, tableToText, textToTable } from '@/lib/free-tools/list/table';
import { btnQuiet } from './ReportActions';
import { inputCls } from './ToolFrame';

// One box for a whole list: paste the rows from Excel, or open the Excel or CSV file. Read on this device, as soon as
// it lands; nothing to press.
export function ListInput({ label, hint, example, onTable, clear = 0 }: { label: string; hint?: string; example: string; onTable: (table: string[][] | null) => void; clear?: number }) {
  const id = useId();
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [name, setName] = useState('');
  useEffect(() => {
    if (!clear) return;
    setText('');
    setProblem('');
    setName('');
  }, [clear]);

  function take(t: string) {
    setText(t);
    setName('');
    const table = textToTable(t);
    setProblem(t.trim() && table.length < 2 ? 'Copy the heading row too: one row of headings, then a row for each student.' : '');
    onTable(table.length > 1 ? table : null);
  }
  async function open(f: File | undefined) {
    if (!f) return;
    try {
      const table = await fileToTable(f);
      setText(tableToText(table.slice(0, 5001)));
      setName(f.name);
      setProblem(table.length > 1 ? '' : 'That file has no rows under its headings.');
      onTable(table.length > 1 ? table : null);
    } catch (e) {
      setProblem((e as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-bold text-slate">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-slate/70">
          {hint}
        </p>
      )}
      <textarea
        id={id}
        rows={6}
        wrap="off"
        spellCheck={false}
        value={text}
        placeholder={example}
        aria-describedby={`${hint ? `${id}-hint ` : ''}${id}-problem`}
        aria-invalid={Boolean(problem) || undefined}
        onChange={(e) => take(e.target.value)}
        className={`${inputCls} py-2 text-sm`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <label className={`${btnQuiet} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-royal`}>
          <input
            type="file"
            accept={LIST_FILES}
            className="sr-only"
            onChange={(e) => {
              void open(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <Icon name="download" className="h-4 w-4 rotate-180" /> Open an Excel or CSV file
        </label>
        {text && (
          <button type="button" className={btnQuiet} onClick={() => take('')}>
            Clear
          </button>
        )}
        {name && <span className="min-w-0 truncate text-sm text-slate/70">{name}</span>}
      </div>
      <p id={`${id}-problem`} role="alert" className="text-sm font-semibold text-red-800 empty:hidden">
        {problem}
      </p>
    </div>
  );
}
