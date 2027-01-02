import type { DataValidation } from 'exceljs';
import { parseCsvChecked } from '@/lib/import/csv';
import { MAX_SHEET_BYTES } from '@/lib/onboarding/master-sheet';
import { exceljs, gridOf, openWorkbook, type SheetUpload } from '@/lib/onboarding/master-sheet-file';
import { SHEET_ROWS_MAX, type SheetTab, type UploadGroup } from './syllabus-upload';

// The syllabus sheet's files (C722), server only: the blank sheet with the school's own classes and subjects to pick
// from, and an upload (.xlsx or .csv) read into rows of text. The checks on a file are the master sheet's.

export type SheetFileProblem = 'macros' | 'file_type' | 'file_too_big' | 'unreadable';

export async function readSyllabusFile(f: SheetUpload): Promise<{ ok: true; tabs: SheetTab[] } | { ok: false; reason: SheetFileProblem }> {
  if (f.bytes.length > MAX_SHEET_BYTES) return { ok: false, reason: 'file_too_big' };
  if (f.name.toLowerCase().endsWith('.csv')) {
    const csv = parseCsvChecked(f.bytes.toString('utf8'));
    return csv.unclosedQuote ? { ok: false, reason: 'unreadable' } : { ok: true, tabs: [{ name: f.name, rows: csv.rows }] };
  }
  const wb = await openWorkbook(f);
  if (typeof wb === 'string') return { ok: false, reason: wb };
  const tabs: SheetTab[] = [];
  wb.eachSheet((ws) => {
    if (ws.state === 'visible') tabs.push({ name: ws.name, rows: gridOf(ws, SHEET_ROWS_MAX) });
  });
  return { ok: true, tabs };
}

const NOTES = [
  'Your school’s syllabus, every class in one sheet',
  '',
  'One row for each topic: the class, the subject, the chapter and the topic.',
  'Leave the topic empty for a chapter you do not divide into topics.',
  'Leave the class, subject or chapter empty to mean the same as the row above.',
  'Write 6 for every section of Class 6, or 6-A for that section only.',
  'The rows that start with “e.g.” are examples and are skipped.',
];

export async function buildSyllabusTemplate(groups: readonly UploadGroup[]): Promise<Buffer> {
  const ExcelJS = await exceljs();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SchoolingRoot';
  const ws = wb.addWorksheet('Syllabus', { views: [{ state: 'frozen', ySplit: 1 }] });
  const notes = wb.addWorksheet('How to fill it');
  const lists = wb.addWorksheet('Lists', { state: 'veryHidden' });
  notes.getColumn(1).width = 90;
  NOTES.forEach((line, i) => (notes.getCell(i + 1, 1).value = line));
  notes.getCell(1, 1).font = { bold: true, size: 14 };

  [14, 24, 44, 44].forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
    ws.getColumn(i + 1).numFmt = '@'; // text, so a class "6" stays as typed
  });
  ws.getRow(1).values = ['Class', 'Subject', 'Chapter', 'Topic'];
  ws.getRow(1).font = { bold: true };
  ws.getRow(2).values = ['e.g. 6', 'Science', 'Motion', 'Distance and displacement'];
  ws.getRow(3).values = ['e.g. 6', 'Science', 'Motion', 'Speed and velocity'];
  for (const r of [2, 3]) ws.getRow(r).font = { italic: true, color: { argb: 'FF6B7280' } };

  const levels = [...new Set(groups.map((g) => g.level))];
  const classes = [...new Set([...levels, ...groups.flatMap((g) => g.classes.map((c) => c.name))])];
  const subjects = [...new Set(groups.map((g) => g.subjectName))].sort((a, b) => a.localeCompare(b));
  for (const [i, values] of [classes, subjects].entries()) {
    if (values.length === 0) continue;
    const letter = 'AB'[i];
    values.forEach((v, j) => (lists.getCell(`${letter}${j + 1}`).value = v));
    const pick: DataValidation = { type: 'list', allowBlank: true, formulae: [`'Lists'!$${letter}$1:$${letter}$${values.length}`], showErrorMessage: true, errorTitle: 'Syllabus', error: 'Pick a value from the list.' };
    (ws as unknown as { dataValidations: { add(range: string, v: DataValidation): void } }).dataValidations.add(`${letter}4:${letter}${SHEET_ROWS_MAX}`, pick);
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}
