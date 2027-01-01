'use client';

import { useMemo, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import { STUDENT_IMPORT_EXAMPLE_CSV } from '@/demo-fixture/student-import-example';
import { IMPORT_COLUMNS } from '@/lib/import/rules';
import { IMPORT_TEMPLATE_CSV, checkImportCsv, importReport } from '@/lib/free-tools/import-check';
import { downloadBlob } from '@/lib/pdf/browser';
import { btnQuiet, btnSolid } from './ReportActions';
import { ReportTool } from './ReportTool';
import { MoreDetails, panelCls } from './ToolFrame';

const MAX_BYTES = 5 * 1024 * 1024;
// A fixed day, so the example reads the same on the server and in every browser.
const EXAMPLE_DAY = '2026-10-14';

export function ImportCheckerTool() {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState<string | null>(null);
  const [error, setError] = useState('');
  const fallback = useMemo(() => importReport(checkImportCsv(STUDENT_IMPORT_EXAMPLE_CSV, EXAMPLE_DAY)), []);
  const report = useMemo(() => (checked === null ? null : importReport(checkImportCsv(checked))), [checked]);

  function run(csv: string) {
    setError('');
    // Cells copied from Excel arrive separated by tabs.
    const list = csv.includes('\t') ? csv.split(/\r?\n/).map((l) => l.split('\t').map((c) => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n') : csv;
    if (!list.trim()) {
      setChecked(null);
      return setError('Paste your list or open a file first.');
    }
    if (checkImportCsv(list).rowCount === 0) {
      setChecked(null);
      return setError('No students found. The list needs a heading row and at least one student under it.');
    }
    setChecked(list);
  }

  function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BYTES) return setError('That file is over 5 MB. Split it into smaller files and check each one.');
    file
      .text()
      .then((t) => {
        setText(t);
        run(t);
      })
      .catch(() => setError('That file could not be read. Save it as CSV and try again, or paste the rows.'));
  }

  return (
    <ReportTool
      report={report}
      example={report === null}
      fallback={fallback}
      fileBase="Student list check"
      rulesUpdated="14 October 2026"
      sourcePath="/free-tools/student-import-checker"
      privacy="Read in your browser only. Nothing is sent to SchoolingRoot, and closing the tab clears the list."
    >
      <div className={panelCls}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="import-paste" className="text-sm font-medium text-slate">
            Paste your student list, with its heading row
          </label>
          <textarea
            id="import-paste"
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={IMPORT_TEMPLATE_CSV}
            spellCheck={false}
            aria-describedby="import-error"
            className="w-full rounded-md border border-slate/25 bg-white px-3 py-2 font-mono text-sm text-slate placeholder:text-slate/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapphire"
          />
          <p id="import-error" role="alert" className="text-sm font-semibold text-red-800 empty:hidden">
            {error}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnSolid} onClick={() => run(text)}>
            <Icon name="check" className="h-4 w-4" /> Check my list
          </button>
          <label className={`${btnQuiet} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-royal`}>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            Open a CSV file
          </label>
        </div>
        <MoreDetails label="Columns the check understands">
          <ul className="flex flex-col gap-2">
            {IMPORT_COLUMNS.map((c) => (
              <li key={c.key} className="text-sm text-slate">
                <code className="rounded bg-white px-1.5 py-0.5 font-semibold">{c.key}</code>
                <span className={c.required ? 'ml-1 font-semibold' : 'ml-1 text-slate/70'}>{c.required ? 'needed' : 'optional'}</span>
                <span className="block text-slate/70">{c.hint}</span>
              </li>
            ))}
          </ul>
          <button type="button" className={`${btnQuiet} w-fit`} onClick={() => downloadBlob(new Blob([IMPORT_TEMPLATE_CSV], { type: 'text/csv' }), 'student-list-template.csv')}>
            <Icon name="download" className="h-4 w-4" /> Download the list template
          </button>
        </MoreDetails>
      </div>
    </ReportTool>
  );
}
