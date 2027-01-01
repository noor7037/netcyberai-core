'use client';

import { useEffect, useMemo, useState } from 'react';
import { CERT_SCHOOL_EXAMPLE } from '@/demo-fixture/certificate-examples';
import { FEE_STRUCTURE_EXAMPLE } from '@/demo-fixture/school-documents-example';
import type { SheetLang } from '@/lib/certificates/sheet';
import { sheetToPng } from '@/lib/certificates/sheet/canvas';
import { academicYear } from '@/lib/certificates/sheet/data';
import { feeCardSheet } from '@/lib/certificates/sheet/fee-card';
import { profileLogo, profileSignature, schoolValues } from '@/lib/certificates/studio-settings';
import { PLANS, feeSheet, type FeeTable, type Plan } from '@/lib/free-tools/fee-structure';
import { textToTable } from '@/lib/free-tools/list/table';
import { hasProfile } from '@/lib/free-tools/school-profile';
import { indiaDate } from '@/lib/time/india';
import { Choices, FieldInput } from './CertificateFields';
import { btnQuiet } from './ReportActions';
import { ColourPicker } from './SchoolProfilePanel';
import { SheetTool } from './SheetTool';
import { MoreDetails, inputCls, panelCls } from './ToolFrame';
import { useSchoolProfile } from './useSchoolProfile';

const MAX_COLS = 6;
const MAX_ROWS = 20;
const START: FeeTable = { columns: ['Class', 'Admission fee, once', 'Annual charges', 'Tuition fee a month'], rows: Array.from({ length: 4 }, () => ['', '', '', '']) };

// The school's fee table as one clean sheet for parents: an A4 page to hand over, or a picture for WhatsApp.
export function FeeStructureTool() {
  const { profile, save } = useSchoolProfile();
  const [table, setTable] = useState<FeeTable>(FEE_STRUCTURE_EXAMPLE);
  const [example, setExample] = useState(true);
  const [session, setSession] = useState('2027-28');
  const [plan, setPlan] = useState<Plan>('Quarterly');
  const [day, setDay] = useState('10');
  const [notes, setNotes] = useState('Pay at the school office or by UPI. Always take a receipt.');
  const [total, setTotal] = useState(true);
  const [paper, setPaper] = useState('a4');
  const [lang, setLang] = useState<SheetLang>('en');
  const [askSchool, setAskSchool] = useState(0);
  useEffect(() => {
    const t = indiaDate();
    // From January the office is writing next year's fees.
    setSession(academicYear(t.slice(5, 7) < '04' ? `${t.slice(0, 4)}-04-01` : t));
  }, []);

  const own = hasProfile(profile);
  const fees = useMemo(() => feeSheet(table, total), [table, total]);
  const due = Math.min(28, Math.max(1, Math.round(Number(day)) || 10));
  const draw = (layout: string) =>
    feeCardSheet({
      values: own ? schoolValues(profile) : example ? CERT_SCHOOL_EXAMPLE : {},
      images: { logo: profileLogo(profile), signature: profileSignature(profile) },
      sheet: { layout, lang, accent: profile.colour, example },
      session: session.trim(),
      fees,
      plan,
      dueDay: due,
      notes: notes.split('\n').slice(0, 5),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- draw reads exactly these
  const pages = useMemo(() => [draw(paper)], [own, profile, example, paper, lang, session, fees, plan, due, notes]);

  function edit(next: FeeTable) {
    setExample(false);
    setTable(next);
  }
  function cell(r: number, c: number, v: string) {
    edit({ ...table, rows: table.rows.map((row, i) => (i === r ? table.columns.map((_, j) => (j === c ? v : (row[j] ?? ''))) : row)) });
  }
  // A table copied from Excel fills the whole grid, headings and all.
  function paste(e: React.ClipboardEvent) {
    const t = e.clipboardData.getData('text/plain');
    if (!/[\t\n]/.test(t.trim())) return;
    const rows = textToTable(t);
    if (rows.length < 2 || rows[0].length < 2) return;
    e.preventDefault();
    const width = Math.min(MAX_COLS, Math.max(...rows.map((r) => r.length)));
    const fill = (r: string[]) => Array.from({ length: width }, (_, i) => (r[i] ?? '').trim());
    edit({ columns: fill(rows[0]), rows: rows.slice(1, MAX_ROWS + 1).map(fill) });
  }
  function ready() {
    if (example || own) return true;
    setAskSchool((x) => x + 1);
    return false;
  }

  return (
    <SheetTool
      wide
      pages={pages}
      title={`Fee structure ${session}`.trim()}
      example={example}
      exampleNote="Example fees. Change them to your own."
      ready={ready}
      askSchool={askSchool}
      picture={() => sheetToPng(draw('phone'), 1080)}
    >
      <section aria-label="Fees" className={panelCls}>
        <fieldset className="flex min-w-0 flex-col gap-2" onPaste={paste}>
          <legend className="mb-1 text-sm font-bold text-slate">Fees by class</legend>
          <p className="text-sm text-slate/80">Type over the boxes, or copy the table from Excel and paste it into any box. Write “a month” or “quarterly” in a heading, and the year’s total is worked out from it.</p>
          <div className="nca-scroll relative overflow-x-auto" role="region" aria-label="Fees by class" tabIndex={0}>
            <table className="w-full border-collapse text-sm" style={{ minWidth: `${table.columns.length * 7 + 3}rem` }}>
              <thead>
                <tr>
                  {table.columns.map((h, c) => (
                    <th key={c} scope="col" className="p-1 align-bottom">
                      <input aria-label={`Heading ${c + 1}`} className={`${inputCls} !px-2 text-sm font-bold`} maxLength={40} value={h} onChange={(e) => edit({ ...table, columns: table.columns.map((x, i) => (i === c ? e.target.value : x)) })} />
                    </th>
                  ))}
                  <th scope="col">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, r) => (
                  <tr key={r}>
                    {table.columns.map((h, c) => (
                      <td key={c} className="p-1">
                        <input aria-label={`${h || `Column ${c + 1}`}, row ${r + 1}`} className={`${inputCls} !px-2 ${c ? 'text-right tabular-nums' : ''}`} inputMode={c ? 'decimal' : undefined} maxLength={40} autoComplete="off" value={row[c] ?? ''} onChange={(e) => cell(r, c, e.target.value)} />
                      </td>
                    ))}
                    <td className="p-1">
                      <button type="button" aria-label={`Remove row ${r + 1}`} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal" onClick={() => edit({ ...table, rows: table.rows.filter((_, i) => i !== r) })}>
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnQuiet} disabled={table.rows.length >= MAX_ROWS} onClick={() => edit({ ...table, rows: [...table.rows, table.columns.map(() => '')] })}>
              Add a class
            </button>
            <button type="button" className={btnQuiet} disabled={table.columns.length >= MAX_COLS} onClick={() => edit({ columns: [...table.columns, ''], rows: table.rows.map((r) => [...r, '']) })}>
              Add a fee
            </button>
            {table.columns.length > 2 && (
              <button type="button" className={btnQuiet} onClick={() => edit({ columns: table.columns.slice(0, -1), rows: table.rows.map((r) => r.slice(0, table.columns.length - 1)) })}>
                Remove the last fee
              </button>
            )}
            <button type="button" className={btnQuiet} onClick={() => edit(START)}>
              Clear the boxes
            </button>
          </div>
          {fees.problems.length > 0 && (
            <ul role="alert" className="text-sm font-semibold text-red-800">
              {fees.problems.slice(0, 4).map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </fieldset>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FieldInput f={{ id: 'session', label: 'Session', kind: 'text', max: 10 }} idPrefix="fs" value={session} onChange={setSession} />
          {plan && <FieldInput f={{ id: 'day', label: 'Due day of the month', kind: 'number', max: 2 }} idPrefix="fs" value={day} onChange={setDay} />}
        </div>
        <Choices legend="Parents pay" name="plan" options={Object.keys(PLANS)} labels={{ '': 'Leave it out' }} value={plan} onChange={(p) => setPlan(p as Plan)} />
        <MoreDetails count={2}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fs-notes" className="text-sm font-medium text-slate">
              Notes for parents, one on each line
            </label>
            <textarea id="fs-notes" rows={3} maxLength={500} className={`${inputCls} py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-slate">
            <input type="checkbox" className="h-5 w-5 accent-royal" checked={total} onChange={(e) => setTotal(e.target.checked)} /> Show the total for the year
          </label>
        </MoreDetails>
      </section>
      <section aria-label="Paper and look" className={panelCls}>
        <Choices legend="Look at" name="paper" options={['a4', 'phone']} labels={{ a4: 'A4 page', phone: 'Picture for WhatsApp' }} value={paper} onChange={setPaper} />
        <Choices legend="Headings" name="lang" options={['en', 'both']} labels={{ en: 'English', both: 'Hindi and English' }} value={lang} onChange={(l) => setLang(l as SheetLang)} />
        <ColourPicker value={profile.colour} onChange={(colour) => save({ ...profile, colour })} />
      </section>
    </SheetTool>
  );
}
