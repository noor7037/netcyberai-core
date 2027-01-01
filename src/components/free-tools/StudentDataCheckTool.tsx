'use client';

import { useMemo, useState } from 'react';
import { Icon } from '@/components/visual/Icons';
import { STUDENT_DATA_CHECK_EXAMPLE } from '@/demo-fixture/student-data-check-example';
import { LIST_LABEL, readStudentList } from '@/lib/free-tools/list/columns';
import { withSchool } from '@/lib/free-tools/report';
import { hasProfile } from '@/lib/free-tools/school-profile';
import { lettersFor, mismatchClasses, mismatchesCsv, studentsWithMismatch, type CorrectionLetter } from '@/lib/free-tools/student-data-check';
import { checkList, fixListCsv, importReadyCsv, listReport } from '@/lib/free-tools/student-list';
import { sheetsToPdf } from '@/lib/certificates/sheet/browser';
import { canDrawLetters, letterSheets } from '@/lib/pdf/school-papers';
import { downloadBlob, safeFilename } from '@/lib/pdf/browser';
import { indiaDate } from '@/lib/time/india';
import { ListInput } from './ListInput';
import { usePrint } from './PrintPortal';
import { btnQuiet, btnSolid, useToday } from './ReportActions';
import { ReportTool } from './ReportTool';
import { StudentDataCheckLetter } from './StudentDataCheckLetter';
import { ExampleNote, MoreDetails, inputCls, panelCls } from './ToolFrame';
import { useSchoolProfile } from './useSchoolProfile';

const RULES_UPDATED = '1 January 2027';
const SOURCE = '/free-tools/student-data-check';
// A letters PDF is one picture page per letter; past this, one class at a time.
const MAX_PDF_LETTERS = 100;
const MAX_LETTER_ROWS = 500;
// A fixed day, so the example reads the same on the server and in every browser.
const EXAMPLE_DAY = '2026-10-14';

const csvBlob = (csv: string) => new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });

// The one check of a student list (student-list.ts): the list's own mistakes and, when it has the Aadhaar details, where
// the two records differ. The list stays in this tab; nothing is saved or sent, and the Aadhaar number is never read.
export function StudentDataCheckTool() {
  const [table, setTable] = useState<string[][] | null>(null);
  const [letterClass, setLetterClass] = useState('');
  const [letterMsg, setLetterMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const today = useToday();
  const { profile } = useSchoolProfile();
  const { print, portal } = usePrint();

  const list = useMemo(() => (table ? readStudentList(table) : null), [table]);
  const named = Boolean(list && list.rows.length && (list.has.has('name') || list.has.has('aadhaarName')));
  const isExample = !list || !named;
  // Until a list is pasted, the page beside the box is the finished check of an example class.
  const check = useMemo(() => (list && named ? checkList(list, indiaDate()) : checkList(readStudentList(STUDENT_DATA_CHECK_EXAMPLE), EXAMPLE_DAY)), [list, named]);
  const checked = check.checked;
  const plain = useMemo(() => listReport(check), [check]);
  const school = useMemo(() => withSchool(plain, profile).school, [plain, profile]);
  const mismatched = useMemo(() => studentsWithMismatch(checked), [checked]);
  const classes = useMemo(() => mismatchClasses(checked), [checked]);
  const letters = useMemo(() => lettersFor(checked, letterClass), [checked, letterClass]);
  const dateLine = [profile.place.trim(), today].filter(Boolean).join(', ');
  const signOff = useMemo(() => {
    const l = [profile.signName.trim(), profile.signTitle.trim()].filter(Boolean);
    return l.length ? l : [hasProfile(profile) ? `For ${profile.schoolName.trim()}` : 'For the school'];
  }, [profile]);

  function take(t: string[][] | null) {
    setTable(t);
    setLetterClass('');
    setLetterMsg('');
  }

  const letterNode = (l: CorrectionLetter, i: number) => <StudentDataCheckLetter key={l.row} letter={l} school={school} dateLine={dateLine} signOff={signOff} newPage={i > 0} />;

  async function lettersPdf() {
    if (letters.length > MAX_PDF_LETTERS) {
      setLetterMsg(`A PDF holds up to ${MAX_PDF_LETTERS} letters at a time. Choose one class above, or print the letters instead.`);
      return;
    }
    setBusy(true);
    setLetterMsg('');
    try {
      const meta = { school, dateLine, signOff };
      // Real text on vector pages; a name in a script the print fonts lack is drawn by this device instead.
      const blob = canDrawLetters(letters, meta) ? await sheetsToPdf(letterSheets(letters, meta), 'Correction letters') : await (await import('@/lib/pdf/letter-canvas')).lettersPdf(letters, meta);
      downloadBlob(blob, safeFilename(`Correction letters ${letterClass}`, 'pdf'));
    } catch (e) {
      setLetterMsg((e as Error).message || 'The PDF could not be made in this browser. Print the letters instead.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ReportTool
      report={isExample ? null : plain}
      example={isExample}
      fallback={plain}
      fileBase="Student data check"
      rulesUpdated={RULES_UPDATED}
      sourcePath={SOURCE}
      privacy="Read in your browser only. Nothing is sent to SchoolingRoot, and closing the tab clears the list."
      below={
        check.compared.length > 0 && <div className="flex flex-col gap-4 pt-4">
          <section aria-labelledby="sdc-letters" className="flex flex-col gap-4 rounded-xl border border-slate/10 bg-white p-4 sm:p-5">
            <h2 id="sdc-letters" className="text-xl font-extrabold text-sapphire">
              Correction letters
            </h2>
            <p className="text-slate/70">One letter for each student with a difference. It shows both versions side by side, asks the family which is right, and leaves space to sign.</p>
            {!school && (
              <p className="rounded-xl bg-gold/15 p-3 text-sm text-slate">Add your school’s details at the top of this page to print your name, address, codes and logo on every letter.</p>
            )}
            {isExample ? (
              letters[0] && (
                <>
                  <ExampleNote>A letter ready to sign, from the example class.</ExampleNote>
                  <div className="overflow-hidden rounded-sm border border-slate/20">{letterNode(letters[0], 0)}</div>
                </>
              )
            ) : mismatched.length === 0 ? (
              <p className="font-semibold text-emerald-text">No letters are needed: every student’s details match.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                    <label htmlFor="sdc-class" className="text-sm font-medium text-slate">
                      Letters for
                    </label>
                    <select id="sdc-class" className={inputCls} value={letterClass} onChange={(e) => (setLetterClass(e.target.value), setLetterMsg(''))}>
                      <option value="">{`Every class (${mismatched.length})`}</option>
                      {classes.map((c) => (
                        <option key={c} value={c}>{`Class ${c}`}</option>
                      ))}
                    </select>
                  </div>
                  <button type="button" className={btnSolid} disabled={!letters.length} onClick={() => print(<div>{letters.map(letterNode)}</div>)}>
                    <Icon name="reports" className="h-4 w-4" /> Print all letters
                  </button>
                  <button type="button" className={btnQuiet} disabled={busy || !letters.length} onClick={lettersPdf}>
                    <Icon name="download" className="h-4 w-4" /> {busy ? 'Preparing PDF…' : 'Download letters PDF'}
                  </button>
                </div>
                <p role="status" className="text-sm font-semibold text-red-800 empty:hidden">
                  {letterMsg}
                </p>
                <div className="nca-scroll relative overflow-x-auto" role="region" aria-label="Correction letters" tabIndex={0}>
                  <table className="w-full min-w-[34rem] border-collapse text-sm">
                    <thead>
                      <tr className="bg-off-white">
                        <th scope="col" className="border-b border-slate/20 px-3 py-2 text-left font-bold text-slate">
                          Student
                        </th>
                        <th scope="col" className="border-b border-slate/20 px-3 py-2 text-left font-bold text-slate">
                          Class
                        </th>
                        <th scope="col" className="border-b border-slate/20 px-3 py-2 text-left font-bold text-slate">
                          What differs
                        </th>
                        <th scope="col" className="border-b border-slate/20 px-3 py-2 text-left font-bold text-slate">
                          <span className="sr-only">Letter</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {letters.slice(0, MAX_LETTER_ROWS).map((l) => (
                        <tr key={l.row} className="border-b border-slate/10 text-slate">
                          <td className="px-3 py-2">{l.student}</td>
                          <td className="px-3 py-2">{l.className || '—'}</td>
                          <td className="px-3 py-2">{l.fields.map((f) => `${f.label}: ${f.finding.toLowerCase()}`).join('; ')}</td>
                          <td className="px-3 py-1 text-right">
                            <button type="button" className={btnQuiet} aria-label={`Print letter for ${l.student}`} onClick={() => print(letterNode(l, 0))}>
                              Print letter
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {letters.length > MAX_LETTER_ROWS && (
                  <p className="text-sm text-slate/70">{`The first ${MAX_LETTER_ROWS} of ${letters.length} letters are listed here. Print all letters includes every one.`}</p>
                )}
                {letters[0] && (
                  <details className="flex flex-col gap-3">
                    <summary className={`${btnQuiet} w-fit cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>See the first letter</summary>
                    <div className="mt-3 overflow-hidden rounded-2xl border border-slate/20">{letterNode(letters[0], 0)}</div>
                  </details>
                )}
              </>
            )}
          </section>
        </div>
      }
    >
      <div className={panelCls}>
        <ListInput
          label="Paste your student list from Excel"
          hint="Copy the rows with their headings. Your own headings are fine, in English or Hindi."
          example={'Adm No\tStudent Name\tClass\tDOB\tGender\n117\tAarav Mehta\t5 A\t23/04/2015\tM'}
          onTable={take}
        />
        {list && !named && (
          <p role="alert" className="text-sm font-semibold text-red-800">
            No column with the student’s name was found. Name it Student name, or नाम, in the first row.
          </p>
        )}
        {list && named && (
          <p role="status" className="text-sm text-slate/80">
            Read as: {[...list.has].map((k) => LIST_LABEL[k].toLowerCase()).join(', ')}.{list.unused.length > 0 && ` Not used: ${list.unused.join(', ')}.`}
            {list.truncated && ' Only the first 5,000 students are checked.'}
          </p>
        )}
        {list && list.dropped.length > 0 && (
          <p role="alert" className="text-sm font-semibold text-amber-text">
            Aadhaar numbers are not needed, so this column was left out: {list.dropped.join(', ')}. Remove it before you share the file.
          </p>
        )}
        <MoreDetails label="Checking names for APAAR or UDISE+?">
          <p className="text-sm text-slate">
            Add three more columns, with the details as printed on Aadhaar: <b>Name on Aadhaar</b>, <b>DOB on Aadhaar</b> and <b>Gender on Aadhaar</b>. The check then lists every difference and writes a letter for each family to sign.
          </p>
          <p className="text-sm font-semibold text-slate">Never add the Aadhaar number. It is not needed, and it is never read.</p>
        </MoreDetails>
      </div>

      {!isExample && (
        <div className="flex flex-wrap gap-2">
          {check.issues.length > 0 && (
            <button type="button" className={btnQuiet} onClick={() => downloadBlob(csvBlob(fixListCsv(check)), 'student-list-to-fix.csv')}>
              <Icon name="download" className="h-4 w-4" /> Fix list for Excel
            </button>
          )}
          {mismatched.length > 0 && (
            <button type="button" className={btnQuiet} onClick={() => downloadBlob(csvBlob(mismatchesCsv(checked)), 'aadhaar-differences.csv')}>
              <Icon name="download" className="h-4 w-4" /> Aadhaar differences
            </button>
          )}
          <button type="button" className={btnQuiet} onClick={() => downloadBlob(csvBlob(importReadyCsv(check.list)), 'student-list-clean-headings.csv')}>
            <Icon name="download" className="h-4 w-4" /> List ready to import
          </button>
        </div>
      )}
      {portal}
    </ReportTool>
  );
}
