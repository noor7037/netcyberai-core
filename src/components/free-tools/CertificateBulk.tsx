'use client';

import { useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import { CERT_EXAMPLES } from '@/demo-fixture/certificate-examples';
import { BATCH_TABLES, BULK_LIMIT, BULK_MAX_BYTES, buildBatch, issuedFrom, nextNumber, numbersInSequence, readCsv, registerRows, templateCsv, type Issued } from '@/lib/certificates/bulk';
import { drawSheet, type Sheet, type SheetDoc } from '@/lib/certificates/sheet';
import { sheetsToPdf } from '@/lib/certificates/sheet/browser';
import { readCells } from '@/lib/certificates/studio-form';
import { formatDate } from '@/lib/certificates/words';
import { toCsv } from '@/lib/free-tools/report';
import { downloadBlob, safeFilename, shareFile } from '@/lib/pdf/browser';
import { btnQuiet, btnSolid } from './ReportActions';
import { inputCls } from './ToolFrame';

// A whole class at once: paste rows from Excel or open one CSV, and get one PDF with a page for each student.

const BOM = String.fromCharCode(0xfeff); // so Excel opens the CSV as UTF-8
export const downloadCsv = (rows: string[][], filename: string) => downloadBlob(new Blob([BOM + toCsv(rows)], { type: 'text/csv;charset=utf-8' }), filename);
const rest = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

export function CertificateBulk({
  doc,
  coarse,
  issued,
  pasted,
  onIssued,
  onSchool,
}: {
  doc: SheetDoc; // the form as it stands: its school, layout, pictures and shared boxes go on every page
  coarse: boolean;
  issued: Issued[];
  pasted: string[][] | null; // rows pasted into the box above the form
  onIssued: (list: Issued[], next: string) => void;
  onSchool: () => void;
}) {
  const { def } = doc;
  const [file, setFile] = useState<{ name: string; table: string[][] } | null>(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [out, setOut] = useState<{ blob: Blob; filename: string; title: string; list: Issued[] } | null>(null);
  const stop = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const limit = coarse ? BULK_LIMIT.phone : BULK_LIMIT.desktop;
  const source = file ?? (pasted ? { name: 'Pasted rows', table: pasted } : null);
  const batch = useMemo(() => (source ? buildBatch(source.table, doc, limit, issued.map((i) => i.no)) : null), [source, doc, limit, issued]);
  const sequence = numbersInSequence(def);
  const bad = batch ? batch.rows.filter((r) => r.problems.length) : [];
  const nos = batch && sequence ? batch.ready.map((r) => r.doc.values[def.numberField]).filter(Boolean) : [];
  const can = Boolean(batch && !batch.error && !batch.batchProblems.length && batch.ready.length && !progress);
  const noSchool = !(doc.values.schoolName ?? '').trim();

  async function open(f: File) {
    setOut(null);
    setFile(null);
    if (f.size > BULK_MAX_BYTES) return setMsg('That file is over 1 MB. Split it into smaller files and open each in turn.');
    try {
      setFile({ name: f.name, table: readCsv(await f.text()) });
      setMsg('');
    } catch {
      setMsg('That file could not be read. Save it from Excel as CSV and open it again, or paste the rows.');
    }
  }

  async function make() {
    if (!batch || !can) return;
    const ready = batch.ready;
    stop.current = false;
    setOut(null);
    setMsg('');
    try {
      const pages: Sheet[] = [];
      for (let i = 0; i < ready.length; i++) {
        if (stop.current) return setMsg('Stopped. No PDF was made and no numbers were used.');
        pages.push(drawSheet({ ...doc, ...ready[i].doc, sheet: doc.sheet } as SheetDoc));
        if (i % 4 === 0) {
          setProgress({ done: i + 1, total: ready.length });
          await rest();
        }
      }
      const title = `${def.docTitle}s`;
      const blob = await sheetsToPdf(pages, title);
      const list = ready.map((r) => issuedFrom(r.doc));
      const last = list[list.length - 1].no;
      setOut({ blob, filename: safeFilename(`${title} ${list.length}`, 'pdf'), title, list });
      setFile(null);
      setText('');
      onIssued(list, sequence && last ? nextNumber(last) : '');
    } catch (e) {
      setMsg((e as Error).message || 'The PDF could not be made in this browser. Try a shorter list.');
    } finally {
      setProgress(null);
    }
  }

  async function save() {
    if (!out) return;
    const shared = coarse && (await shareFile(out.blob, out.filename, out.title));
    if (!shared) downloadBlob(out.blob, out.filename);
  }

  const shown = (id: string) => {
    const v = (doc.values[id] ?? '').trim();
    return def.fields.find((x) => x.id === id)?.kind === 'date' ? formatDate(v) || v : v;
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate">
        Up to {limit} students in one PDF, a page for each{sequence ? ', numbered in order' : ''}. Your school details and the layout above go on every page.
      </p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="bulk-paste" className="text-sm font-medium text-slate">
          Paste rows from Excel, with the heading row
        </label>
        <textarea
          id="bulk-paste"
          rows={4}
          className={`${inputCls} py-2 font-mono text-sm`}
          spellCheck={false}
          value={text}
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            setOut(null);
            const cells = readCells(t) ?? (t.trim() ? readCsv(t) : null);
            setFile(cells && cells.length > 1 ? { name: 'Pasted rows', table: cells } : null);
          }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnQuiet} disabled={Boolean(progress)} onClick={() => fileRef.current?.click()}>
          <Icon name="download" className="h-4 w-4 rotate-180" /> Open a CSV file
        </button>
        <button type="button" className={btnQuiet} onClick={() => downloadCsv(templateCsv(def, CERT_EXAMPLES[def.type]), safeFilename(`${def.docTitle} list template`, 'csv'))}>
          <Icon name="download" className="h-4 w-4" /> Download the list template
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
            if (f) void open(f);
            e.target.value = '';
          }}
        />
      </div>
      <p className="text-xs text-slate/70">
        Dates as DD/MM/YYYY. Columns you leave out stay blank, except those shared by the whole class, which come from the boxes above.
        {(def.tables ?? []).filter((t) => !t.optional).map((t) => ` ${t.label} go in numbered columns (${t.columns.map((c) => `${c.id}_1`).join(', ')}, then _2, up to ${t.maxRows}).${BATCH_TABLES.has(t.id) ? ' Leave them out to use the ones above for everyone.' : ''}`)}
      </p>

      {batch?.error && (
        <p role="alert" className="rounded-xl border border-red-600 bg-white p-3 text-sm font-semibold text-red-800">
          {batch.error}
        </p>
      )}
      {batch && !batch.error && (
        <>
          <p role="status" className="break-words text-sm text-slate">
            <strong>{source?.name}</strong>: {batch.total} {batch.total === 1 ? 'row' : 'rows'} read, {batch.ready.length} ready
            {bad.length > 0 && `, ${bad.length} to fix`}.{nos.length > 0 && ` Numbers ${nos[0]} to ${nos[nos.length - 1]}.`}
          </p>
          {batch.fromForm.length > 0 && (
            <p className="text-sm text-slate/80">Taken from the boxes above for everyone: {batch.fromForm.map((id) => `${def.fields.find((f) => f.id === id)?.label.toLowerCase()} (${shown(id)})`).join(', ')}.</p>
          )}
          {batch.unknown.length > 0 && <p className="text-sm text-slate/80">Columns not used: {batch.unknown.join(', ')}. Check their names against the template.</p>}
          {batch.batchProblems.length > 0 && (
            <div role="alert" className="flex flex-col items-start gap-2 rounded-xl border border-red-600 bg-white p-3 text-sm text-red-800">
              {batch.batchProblems.map((p) => (
                <span key={p}>{p}</span>
              ))}
              {noSchool && (
                <button type="button" className={btnQuiet} onClick={onSchool}>
                  Add your school
                </button>
              )}
            </div>
          )}
          {bad.length > 0 && (
            <ul className="nca-scroll flex max-h-60 flex-col gap-1 overflow-y-auto rounded-xl border border-slate/15 bg-white p-3 text-sm" tabIndex={0} aria-label="Rows to fix">
              {bad.map((r) => (
                <li key={r.line} className="text-slate">
                  <b>
                    Row {r.line}
                    {r.person && `, ${r.person}`}:
                  </b>{' '}
                  <span className="text-red-800">{r.problems.join('; ')}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnSolid} disabled={!can} onClick={() => void make()}>
              {progress ? `Making ${progress.done} of ${progress.total}…` : `Make ${batch.ready.length} ${batch.ready.length === 1 ? 'page' : 'pages'}`}
            </button>
            {progress && (
              <button type="button" className={btnQuiet} onClick={() => (stop.current = true)}>
                Stop
              </button>
            )}
          </div>
        </>
      )}
      <p role="status" className="text-sm font-semibold text-slate empty:hidden">
        {msg}
      </p>
      {out && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald bg-white p-4">
          <p className="text-sm font-bold text-slate">
            {out.list.length} {out.list.length === 1 ? 'page' : 'pages'} ready in one PDF. Check them against school records before signing.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnSolid} onClick={() => void save()}>
              <Icon name="download" className="h-4 w-4" /> Download PDF
            </button>
            <button type="button" className={btnQuiet} onClick={() => downloadCsv(registerRows(out.list), 'issue-register.csv')}>
              <Icon name="download" className="h-4 w-4" /> Issue register (CSV)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
