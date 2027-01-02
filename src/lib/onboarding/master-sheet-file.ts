import type { Workbook, Worksheet, CellValue, DataValidation } from 'exceljs';
import { INDIAN_STATES } from '@/lib/contracts/indian-states';
import { parseCsvChecked } from '@/lib/import/csv';
import { GUARDIAN_RELATIONS } from '@/lib/import/rules';
import { PROVISION_GRADES } from './provision-input';
import {
  LISTS_TAB_TITLE,
  MAX_SHEET_BYTES,
  MAX_SHEET_FILES,
  README_TAB_TITLE,
  SHEET_ROLE_CHOICES,
  SHEET_ROW_CAP,
  SHEET_SECTIONS,
  SHEET_TABS,
  SHEET_TAB_TITLE,
  sheetColumns,
  letterOf,
  tabFromName,
  type SheetBoard,
  type SheetList,
  type SheetProblem,
  type SheetScope,
  type SheetTab,
  type SheetTabs,
} from './master-sheet';

// The master sheet's files (Decision Log C568), server only: the .xlsx template written, and an upload (one .xlsx, or
// one CSV file a tab) read into rows of text for master-sheet.ts. exceljs is loaded only here, on the server, when a
// template or an upload is handled, so no page's JavaScript grows.
//
// What an upload may be, and what is refused before exceljs reads a byte:
//   - at most MAX_SHEET_BYTES in all, and at most MAX_SHEET_FILES files;
//   - an .xlsx is a ZIP: its own directory is read first, and a file of more than 400 parts, or one that unpacks to
//     more than 40 MB (a "ZIP bomb"), is refused; a workbook with macros (a vbaProject part, or .xlsm) is refused;
//   - the old .xls format is refused (it is not a ZIP), with the plain advice to save as .xlsx or CSV.
// Reading: a formula cell is read as the value Excel last worked out for it, never run; a date cell as YYYY-MM-DD; a
// number as written. Data validation, conditional formats and hyperlinks are not read at all (a range written to cover
// a whole sheet would otherwise be unpacked cell by cell). Only the first MAX_COLS columns and the tab's row cap (plus
// a margin, so a tab over its cap is said to be) are read.

const MAX_PARTS = 400;
const MAX_UNPACKED = 40_000_000;
const MAX_COLS = 30;

export type SheetUpload = { name: string; bytes: Buffer };
export type ReadSheet = { tabs: SheetTabs; problems: SheetProblem[] };

// The ZIP's central directory (APPNOTE 4.3.12), read from its end record: the parts' names and unpacked sizes. null when
// the bytes are not a ZIP this can read.
export function zipParts(bytes: Buffer): { name: string; size: number }[] | null {
  const min = Math.max(0, bytes.length - 65_557);
  let end = -1;
  for (let i = bytes.length - 22; i >= min; i--) {
    if (bytes.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) return null;
  const count = bytes.readUInt16LE(end + 10);
  let at = bytes.readUInt32LE(end + 16);
  const parts: { name: string; size: number }[] = [];
  for (let n = 0; n < count; n++) {
    if (at + 46 > bytes.length || bytes.readUInt32LE(at) !== 0x02014b50) return null;
    const size = bytes.readUInt32LE(at + 24);
    const nameLen = bytes.readUInt16LE(at + 28);
    const extraLen = bytes.readUInt16LE(at + 30);
    const commentLen = bytes.readUInt16LE(at + 32);
    parts.push({ name: bytes.toString('utf8', at + 46, at + 46 + nameLen), size });
    at += 46 + nameLen + extraLen + commentLen;
  }
  return parts;
}

// A cell as text: a formula's last worked-out value, a date as YYYY-MM-DD, rich text joined, an error as nothing.
export function cellText(v: CellValue): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    if ('result' in v) return cellText((v as { result?: CellValue }).result ?? null);
    if ('formula' in v || 'sharedFormula' in v) return '';
    if ('richText' in v) return (v as { richText: { text: string }[] }).richText.map((r) => r.text).join('');
    if ('text' in v) return String((v as { text: unknown }).text ?? '');
    if ('error' in v) return '';
  }
  return '';
}

export function gridOf(ws: Worksheet, cap: number): string[][] {
  const rows: string[][] = [];
  const last = Math.min(ws.actualRowCount > 0 ? ws.rowCount : 0, cap + 40);
  for (let r = 1; r <= last; r++) {
    const row = ws.getRow(r);
    const cells: string[] = [];
    for (let c = 1; c <= Math.min(ws.columnCount, MAX_COLS); c++) cells.push(cellText(row.getCell(c).value));
    rows.push(cells);
  }
  return rows;
}

export async function exceljs(): Promise<typeof import('exceljs')> {
  const mod = (await import('exceljs')) as unknown as { default?: typeof import('exceljs') };
  return mod.default ?? (mod as unknown as typeof import('exceljs'));
}

// An .xlsx opened, or why not (the checks above, before exceljs reads a byte). The school's syllabus sheet uses it too (C722).
export async function openWorkbook(f: SheetUpload): Promise<Workbook | 'macros' | 'file_type' | 'file_too_big' | 'unreadable'> {
  const lower = f.name.toLowerCase();
  const isZip = f.bytes.length > 4 && f.bytes.readUInt32LE(0) === 0x04034b50;
  if (lower.endsWith('.xlsm')) return 'macros';
  if (!isZip || !lower.endsWith('.xlsx')) return 'file_type';
  const parts = zipParts(f.bytes);
  if (!parts) return 'unreadable';
  if (parts.length > MAX_PARTS || parts.reduce((n, p) => n + p.size, 0) > MAX_UNPACKED) return 'file_too_big';
  if (parts.some((p) => /vbaProject|\.bin$/i.test(p.name) && !/printerSettings/i.test(p.name))) return 'macros';
  const ExcelJS = await exceljs();
  const wb: Workbook = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(f.bytes as unknown as ArrayBuffer, { ignoreNodes: ['dataValidations', 'conditionalFormatting', 'hyperlinks', 'drawing', 'picture'] } as never);
  } catch {
    return 'unreadable';
  }
  return wb;
}

// An upload read into tabs. Every file is read; a problem names the file it is in.
export async function readSheetUpload(files: SheetUpload[]): Promise<ReadSheet> {
  const problems: SheetProblem[] = [];
  const tabs: SheetTabs = {};
  if (files.length > MAX_SHEET_FILES) return { tabs, problems: [{ tab: null, code: 'too_many_files' }] };
  if (files.reduce((n, f) => n + f.bytes.length, 0) > MAX_SHEET_BYTES) return { tabs, problems: [{ tab: null, code: 'file_too_big' }] };
  for (const f of files) {
    const lower = f.name.toLowerCase();
    const isZip = f.bytes.length > 4 && f.bytes.readUInt32LE(0) === 0x04034b50;
    if (lower.endsWith('.csv') && !isZip) {
      const tab = tabFromName(f.name);
      if (!tab) {
        problems.push({ tab: null, code: 'unknown_tab', file: f.name });
        continue;
      }
      const parsed = parseCsvChecked(f.bytes.toString('utf8').replace(/^﻿/, ''));
      if (parsed.unclosedQuote) problems.push({ tab, code: 'unclosed_quote', file: f.name });
      else tabs[tab] = parsed.rows.slice(0, SHEET_ROW_CAP[tab] + 40).map((r) => r.slice(0, MAX_COLS));
      continue;
    }
    const wb = await openWorkbook(f);
    if (typeof wb === 'string') {
      problems.push({ tab: null, code: wb, file: f.name });
      continue;
    }
    let any = false;
    wb.eachSheet((ws) => {
      const tab = tabFromName(ws.name);
      if (!tab) return;
      any = true;
      tabs[tab] = gridOf(ws, SHEET_ROW_CAP[tab]);
    });
    if (!any) problems.push({ tab: null, code: 'unknown_tab', file: f.name });
  }
  return { tabs, problems };
}

const README: Record<SheetScope, string[]> = {
  control: [
    'SchoolingRoot master sheet: set up a whole school from this one workbook.',
    '',
    'How to fill it',
    '1. Fill each tab: School (one row), Classes (one row a section), Subjects, Teachers, Students.',
    '2. The grey row that starts with "e.g." is an example. It is skipped: leave it, or type over it.',
    '3. Pick from the drop-down where a cell has one (board, state, class, section, role, relation).',
    '4. Dates are YYYY-MM-DD, for example 2016-04-23. Phones are 10-digit mobile numbers.',
    '5. Never write an Aadhaar number anywhere: a sheet with one is refused.',
    '',
    'Upload it in Control → Onboarding → Provision a school → Upload master sheet. "Check" shows what will be made and',
    'every problem (tab, row and column) and keeps nothing. "Apply" makes it.',
    '',
    'Uploading again (after a correction, or with new rows) is safe: what is already there is left exactly as it is,',
    'only new classes, subjects, staff and students are added, and nothing is ever changed or deleted.',
    '',
    'Google Sheets: download each tab with File → Download → CSV and upload all the CSV files together.',
    'Teachers get an email invitation to sign in. The syllabus of each class comes from the board you choose.',
  ],
  school: [
    'SchoolingRoot master sheet: add classes, subjects, staff and students to your school from one workbook.',
    '',
    'How to fill it',
    '1. Fill the tabs you need: Classes (one row a section), Subjects, Teachers, Students. Leave the others empty.',
    '2. The grey row that starts with "e.g." is an example. It is skipped: leave it, or type over it.',
    '3. Pick from the drop-down where a cell has one (class, section, role, relation).',
    '4. Dates are YYYY-MM-DD, for example 2016-04-23. Phones are 10-digit mobile numbers.',
    '5. Never write an Aadhaar number anywhere: a sheet with one is refused.',
    '6. The School tab only renames your school, if you change the name. Your board and plan are not changed here.',
    '',
    'Upload it in Setup → Set up from one sheet. "Check" shows what will be added and every problem and keeps',
    'nothing. "Apply" adds it.',
    '',
    'Uploading again (after a correction, or with new rows) is safe: what is already there is left exactly as it is,',
    'only new classes, subjects, staff and students are added, and nothing is ever changed or deleted.',
    '',
    'Google Sheets: download each tab with File → Download → CSV and upload all the CSV files together.',
  ],
};

const listValues = (boards: readonly SheetBoard[]): Record<SheetList, string[]> => ({
  boards: boards.map((b) => b.name),
  states: INDIAN_STATES.map((s) => s.name),
  grades: [...PROVISION_GRADES],
  sections: SHEET_SECTIONS.slice(0, 8),
  roles: SHEET_ROLE_CHOICES,
  relations: [...GUARDIAN_RELATIONS],
});
const LIST_ORDER: SheetList[] = ['boards', 'states', 'grades', 'sections', 'roles', 'relations'];

// The template: Read me, the five tabs (bold header, frozen; one grey "e.g." example row; a drop-down where a column
// has a list) and a hidden Lists tab the drop-downs read. Nothing a person typed is ever written into it.
export async function buildMasterTemplate(opts: { scope: SheetScope; boards: readonly SheetBoard[] }): Promise<Buffer> {
  const ExcelJS = await exceljs();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SchoolingRoot';
  const readme = wb.addWorksheet(README_TAB_TITLE);
  readme.getColumn(1).width = 110;
  README[opts.scope].forEach((line, i) => {
    const cell = readme.getCell(i + 1, 1);
    cell.value = line;
    if (i === 0 || line === 'How to fill it') cell.font = { bold: true, size: i === 0 ? 14 : 12 };
  });

  const values = listValues(opts.boards);
  const ranges = new Map<SheetList, string>();
  const tabs = SHEET_TABS.map((tab) => wb.addWorksheet(SHEET_TAB_TITLE[tab], { views: [{ state: 'frozen', ySplit: 1 }] }));
  const lists = wb.addWorksheet(LISTS_TAB_TITLE, { state: 'veryHidden' });
  LIST_ORDER.forEach((name, i) => {
    const col = letterOf(i + 1);
    lists.getCell(`${col}1`).value = name;
    values[name].forEach((v, j) => (lists.getCell(`${col}${j + 2}`).value = v));
    ranges.set(name, `'${LISTS_TAB_TITLE}'!$${col}$2:$${col}$${Math.max(2, values[name].length + 1)}`);
  });

  SHEET_TABS.forEach((tab, t) => {
    const ws = tabs[t];
    const columns = sheetColumns(tab, opts.scope);
    const head = ws.getRow(1);
    const example = ws.getRow(2);
    columns.forEach((col, i) => {
      ws.getColumn(i + 1).width = Math.max(14, col.header.length + 4);
      head.getCell(i + 1).value = col.header;
      head.getCell(i + 1).font = { bold: true };
      example.getCell(i + 1).value = col.example;
      example.getCell(i + 1).font = { italic: true, color: { argb: 'FF6B7280' } };
      // Text cells, so Excel keeps a phone's or an admission number's digits and a class "5" as typed.
      ws.getColumn(i + 1).numFmt = '@';
      if (col.list && (opts.scope === 'control' || col.list !== 'boards')) {
        const validation: DataValidation = {
          type: 'list',
          allowBlank: true,
          formulae: [ranges.get(col.list)!],
          showErrorMessage: true,
          errorTitle: col.header,
          error: 'Pick a value from the list.',
        };
        const last = SHEET_ROW_CAP[tab] + 2;
        (ws as unknown as { dataValidations: { add(range: string, v: DataValidation): void } }).dataValidations.add(`${letterOf(i + 1)}3:${letterOf(i + 1)}${Math.max(3, last)}`, validation);
      }
    });
    head.commit();
    example.commit();
  });
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export type { SheetTab };
