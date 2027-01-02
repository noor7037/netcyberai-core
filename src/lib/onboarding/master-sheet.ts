import { readGrade, readSection } from '@/lib/classes/class-csv';
import { classKey } from '@/lib/classes/standard-classes';
import { INDIAN_STATES } from '@/lib/contracts/indian-states';
import { checkPhone } from '@/lib/errors/catalogue';
import { GUARDIAN_RELATIONS, isRealIsoDate } from '@/lib/import/rules';
import { hasAadhaarNumber } from '@/lib/privacy/aadhaar';
import { teacherClass } from './provision';
import { MAX_TEACHERS, PROVISION_GRADES, defaultSession, type ProvisionRequest, type SheetInviteRole } from './provision-input';

// The master sheet (Decision Log C568): one workbook, a tab for each part of a school (School, Classes, Subjects,
// Teachers, Students), read into the ProvisionRequest that Control's one-screen provisioning already takes
// (provision.ts), so a whole school is set up from one upload through the same paths. The same tabs may come as one
// CSV file each (Google Sheets: File → Download → CSV, one tab at a time). This file is the part that needs no file
// format and no database: the tabs' columns, and the rows read and checked, every problem said with its tab, its row
// as the spreadsheet numbers it, and its column's header. The file formats are master-sheet-file.ts (server only).
//
// Rules:
//   - A row whose first cell starts with "e.g." is the template's example and is skipped.
//   - A cell that holds an Aadhaar number refuses the sheet, at that cell; the number is never kept (C520).
//   - Each tab has a row cap; the School tab has one school.
//   - A school's own sheet (scope 'school') reads only the school's name from the School tab: its board, plan, state
//     and principal are never changed from a sheet.

export const SHEET_TABS = ['school', 'classes', 'subjects', 'teachers', 'students'] as const;
export type SheetTab = (typeof SHEET_TABS)[number];
export const SHEET_TAB_TITLE: Record<SheetTab, string> = { school: 'School', classes: 'Classes', subjects: 'Subjects', teachers: 'Teachers', students: 'Students' };
export const README_TAB_TITLE = 'Read me';
export const LISTS_TAB_TITLE = 'Lists';

// The caps: the upload, and the rows a tab may have (the header row not counted).
export const MAX_SHEET_BYTES = 4_000_000;
export const MAX_SHEET_FILES = 6;
export const MAX_CELL_CHARS = 300;
export const SHEET_ROW_CAP: Record<SheetTab, number> = { school: 1, classes: 300, subjects: 100, teachers: MAX_TEACHERS, students: 5000 };

// The lists a column is checked against, which the template offers as a drop-down.
export type SheetList = 'boards' | 'states' | 'grades' | 'sections' | 'roles' | 'relations';
export type SheetColumn = { key: string; header: string; required?: boolean; list?: SheetList; example: string; aliases?: string[] };

// The roles a sheet may invite, as a person writes them, and the role each means.
export const SHEET_ROLE_WORDS: Record<string, SheetInviteRole> = {
  teacher: 'teacher',
  'office admin': 'school_admin',
  'school admin': 'school_admin',
  school_admin: 'school_admin',
  accountant: 'accountant',
  'academic coordinator': 'academic_coordinator',
  academic_coordinator: 'academic_coordinator',
};
export const SHEET_ROLE_CHOICES = ['teacher', 'office admin', 'accountant', 'academic coordinator'];
export const SHEET_SECTIONS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const SHEET_COLUMNS: Record<SheetTab, SheetColumn[]> = {
  school: [
    { key: 'school_name', header: 'School name', required: true, example: 'e.g. Sunrise Public School' },
    { key: 'board', header: 'Board', required: true, list: 'boards', example: 'Central Board of Secondary Education (CBSE)' },
    { key: 'state', header: 'State', required: true, list: 'states', example: 'Karnataka' },
    { key: 'city', header: 'City', required: true, example: 'Mysuru' },
    { key: 'session', header: 'Session', example: '2026-27' },
    { key: 'session_start', header: 'Session start', example: '2026-04-01' },
    { key: 'session_end', header: 'Session end', example: '2027-03-31' },
    { key: 'principal_name', header: 'Principal name', required: true, example: 'Meera Iyer' },
    { key: 'principal_email', header: 'Principal email', required: true, example: 'meera@school.example' },
  ],
  classes: [
    { key: 'class', header: 'Class', required: true, list: 'grades', example: 'e.g. 5', aliases: ['grade'] },
    { key: 'section', header: 'Section', required: true, list: 'sections', example: 'A' },
  ],
  subjects: [{ key: 'subject', header: 'Subject', required: true, example: 'e.g. Mathematics', aliases: ['name', 'subject_name'] }],
  teachers: [
    { key: 'name', header: 'Name', required: true, example: 'e.g. Ravi Kumar', aliases: ['teacher_name'] },
    { key: 'email', header: 'Email', required: true, example: 'ravi@school.example' },
    { key: 'role', header: 'Role', list: 'roles', example: 'teacher' },
    { key: 'class_teacher_of', header: 'Class teacher of', example: '5-A', aliases: ['class'] },
  ],
  students: [
    { key: 'name', header: 'Name', required: true, example: 'e.g. Asha Verma', aliases: ['student_name'] },
    { key: 'class', header: 'Class', required: true, list: 'grades', example: '5', aliases: ['grade'] },
    { key: 'section', header: 'Section', required: true, list: 'sections', example: 'A' },
    { key: 'admission_no', header: 'Admission no', example: 'A-1021', aliases: ['admission_number'] },
    { key: 'roll_no', header: 'Roll no', example: '1', aliases: ['roll_number'] },
    { key: 'dob', header: 'Date of birth', example: '2016-04-23', aliases: ['date_of_birth'] },
    { key: 'guardian_name', header: 'Guardian name', example: 'Rakesh Verma', aliases: ['parent_name'] },
    { key: 'guardian_relation', header: 'Guardian relation', list: 'relations', example: 'father', aliases: ['relation'] },
    { key: 'guardian_phone', header: 'Guardian phone', example: '9800000101', aliases: ['parent_phone', 'phone'] },
    { key: 'guardian_email', header: 'Guardian email', example: 'rakesh@example.com', aliases: ['parent_email'] },
  ],
};

// A school's own sheet: the School tab carries only the school's name (C568).
export const SCHOOL_SCOPE_SCHOOL_COLUMNS: SheetColumn[] = [SHEET_COLUMNS.school[0]];
export const sheetColumns = (tab: SheetTab, scope: SheetScope): SheetColumn[] => (tab === 'school' && scope === 'school' ? SCHOOL_SCOPE_SCHOOL_COLUMNS : SHEET_COLUMNS[tab]);

export type SheetScope = 'control' | 'school';
export type SheetProblemCode =
  | 'file_type'
  | 'file_too_big'
  | 'too_many_files'
  | 'macros'
  | 'unreadable'
  | 'unclosed_quote'
  | 'unknown_tab'
  | 'no_school'
  | 'header'
  | 'too_many_rows'
  | 'required'
  | 'too_long'
  | 'aadhaar'
  | 'board'
  | 'state'
  | 'date'
  | 'session'
  | 'grade'
  | 'section'
  | 'class_twice'
  | 'subject_twice'
  | 'name'
  | 'email'
  | 'email_twice'
  | 'role'
  | 'role_not_allowed'
  | 'class'
  | 'class_which'
  | 'phone'
  | 'relation'
  | 'import';
// `row`: the spreadsheet's own row number (the header is row 1). `column`: the header as the template writes it.
// `detail`: the student importer's own words for a row it refused (code 'import'); `options`: the classes meant.
export type SheetProblem = { tab: SheetTab | null; row?: number; column?: string; code: SheetProblemCode; options?: string[]; detail?: string; file?: string };

// A tab as rows of cells, each cell already text (the reader turns numbers, dates and formulas' values into text).
export type SheetTabs = Partial<Record<SheetTab, string[][]>>;
export type SheetBoard = { boardId: string; name: string };

export type ParsedSheet = {
  request: ProvisionRequest;
  problems: SheetProblem[];
  counts: Record<SheetTab, number>;
  // The spreadsheet row of each teacher and each student, in the order the request lists them, to say where a
  // problem found later (by provisioning or the importer) is.
  rows: { teachers: number[]; students: number[]; classes: number[]; subjects: number[]; school: number | null };
};

const normal = (h: string) =>
  h
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
const isExample = (cells: string[]) => /^e\.g\./i.test((cells[0] ?? '').trim());
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// A column's letter as the spreadsheet shows it (1 → A, 27 → AA), for a column with no header.
export const letterOf = (n: number): string => {
  let s = '';
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s;
  return s;
};
// A value in the students list handed to provisioning (never a file anyone opens): quoted when it holds a comma, a
// quote or a line break, and otherwise as it is, so a name or a "+91" phone reaches the importer unchanged.
// A date column's cell: a date Excel keeps as its day number (a date typed into a text column, or saved by another
// program) is read as YYYY-MM-DD; anything else is left for the date check.
const DATE_KEYS = new Set(['dob', 'session_start', 'session_end']);
const excelDate = (v: string) => (/^\d{5}$/.test(v) ? new Date(Date.UTC(1899, 11, 30) + Number(v) * 86_400_000).toISOString().slice(0, 10) : v);
const quoted = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

// The tab a name means: a workbook's tab name, or a CSV file's name as Google Sheets writes it ("School setup - Teachers.csv").
export function tabFromName(name: string): SheetTab | null {
  const base = name.replace(/\.csv$/i, '').split(/ - /).pop() ?? '';
  const key = normal(base);
  return SHEET_TABS.find((t) => normal(SHEET_TAB_TITLE[t]) === key || t === key) ?? null;
}

// One tab's rows as records by column key, each with its spreadsheet row number; blank rows and the example skipped.
function readTab(tab: SheetTab, grid: string[][] | undefined, scope: SheetScope, problems: SheetProblem[]): { row: number; cells: Record<string, string> }[] {
  if (!grid) return [];
  const headerAt = grid.findIndex((cells) => cells.some((c) => c.trim() !== ''));
  if (headerAt < 0) return [];
  const columns = sheetColumns(tab, scope);
  const header = grid[headerAt].map(normal);
  const at = new Map<string, number>();
  for (const col of columns) {
    const i = header.findIndex((h) => h === col.key || h === normal(col.header) || (col.aliases ?? []).includes(h));
    if (i >= 0) at.set(col.key, i);
    else if (col.required) problems.push({ tab, row: headerAt + 1, column: col.header, code: 'header' });
  }
  if (columns.some((c) => c.required && !at.has(c.key))) return [];
  const out: { row: number; cells: Record<string, string> }[] = [];
  grid.slice(headerAt + 1).forEach((raw, i) => {
    const row = headerAt + 2 + i;
    if (!raw.some((c) => c.trim() !== '') || isExample(raw)) return;
    // Every cell of the row is checked for an Aadhaar number, in a column the sheet reads or not.
    raw.forEach((cell, j) => {
      if (cell && hasAadhaarNumber(cell)) problems.push({ tab, row, column: columns.find((c) => at.get(c.key) === j)?.header ?? (grid[headerAt][j] || letterOf(j + 1)), code: 'aadhaar' });
    });
    const cells: Record<string, string> = {};
    for (const col of columns) {
      const v = (raw[at.get(col.key) ?? -1] ?? '').trim().replace(/\s+/g, ' ');
      if (v.length > MAX_CELL_CHARS) problems.push({ tab, row, column: col.header, code: 'too_long' });
      cells[col.key] = hasAadhaarNumber(v) ? '' : DATE_KEYS.has(col.key) ? excelDate(v) : v.slice(0, MAX_CELL_CHARS);
    }
    // A row with something only in columns the sheet does not read (a note at the side) is not a row.
    if (Object.values(cells).some((v) => v !== '')) out.push({ row, cells });
  });
  if (out.length > SHEET_ROW_CAP[tab]) {
    problems.push({ tab, code: tab === 'school' ? 'no_school' : 'too_many_rows', row: out[SHEET_ROW_CAP[tab]].row });
    return out.slice(0, SHEET_ROW_CAP[tab]);
  }
  return out;
}

const header = (tab: SheetTab, key: string) => SHEET_COLUMNS[tab].find((c) => c.key === key)!.header;

// A session as the sheet gives it: a label ("2026-27") and its dates, either left empty for India's April to March.
function readSession(cells: Record<string, string>, today: string, row: number, problems: SheetProblem[]): ProvisionRequest['session'] {
  const fallback = defaultSession(today);
  const label = cells.session || fallback.label;
  const m = /^(\d{4})\s*-\s*(\d{2}|\d{4})$/.exec(label);
  if (!m && cells.session) problems.push({ tab: 'school', row, column: header('school', 'session'), code: 'session' });
  const start = cells.session_start || (m ? `${m[1]}-04-01` : fallback.startDate);
  const end = cells.session_end || (m ? `${Number(m[1]) + 1}-03-31` : fallback.endDate);
  if (!isRealIsoDate(start)) problems.push({ tab: 'school', row, column: header('school', 'session_start'), code: 'date' });
  if (!isRealIsoDate(end)) problems.push({ tab: 'school', row, column: header('school', 'session_end'), code: 'date' });
  return { label: m ? `${m[1]}-${m[2].slice(-2)}` : label, startDate: start, endDate: end };
}

// The tabs, read and checked, as the request provisioning takes. `knownClasses`: a school's own classes, which its
// teachers and students may name (scope 'school'). `allowedRoles`: the roles the person uploading may invite.
export function parseMasterSheet(
  tabs: SheetTabs,
  opts: { scope: SheetScope; today: string; boards?: readonly SheetBoard[]; knownClasses?: readonly string[]; allowedRoles?: readonly SheetInviteRole[] }
): ParsedSheet {
  const problems: SheetProblem[] = [];
  const scope = opts.scope;
  const school = readTab('school', tabs.school, scope, problems);
  const classRows = readTab('classes', tabs.classes, scope, problems);
  const subjectRows = readTab('subjects', tabs.subjects, scope, problems);
  const teacherRows = readTab('teachers', tabs.teachers, scope, problems);
  const studentRows = readTab('students', tabs.students, scope, problems);
  if (scope === 'control' && school.length === 0 && !problems.some((p) => p.tab === 'school')) problems.push({ tab: 'school', code: 'no_school' });

  // School.
  const s = school[0];
  const sRow = s?.row ?? 2;
  const need = (key: string) => {
    if (s && !s.cells[key]) problems.push({ tab: 'school', row: sRow, column: header('school', key), code: 'required' });
    return s?.cells[key] ?? '';
  };
  const schoolName = s?.cells.school_name ?? '';
  if (s && schoolName.length < 2) problems.push({ tab: 'school', row: sRow, column: header('school', 'school_name'), code: 'required' });
  let boardId = '';
  let stateCode = '';
  let city = '';
  let principal = { name: '', email: '' };
  let session = defaultSession(opts.today);
  if (scope === 'control' && s) {
    const board = need('board').toLowerCase();
    const found = (opts.boards ?? []).find((b) => b.boardId.toLowerCase() === board || b.name.toLowerCase() === board);
    if (board && !found) problems.push({ tab: 'school', row: sRow, column: header('school', 'board'), code: 'board', options: (opts.boards ?? []).map((b) => b.name) });
    boardId = found?.boardId ?? '';
    const state = need('state').toLowerCase();
    const st = INDIAN_STATES.find((x) => x.code.toLowerCase() === state || x.name.toLowerCase() === state);
    if (state && !st) problems.push({ tab: 'school', row: sRow, column: header('school', 'state'), code: 'state' });
    stateCode = st?.code ?? '';
    city = need('city');
    session = readSession(s.cells, opts.today, sRow, problems);
    const pName = need('principal_name');
    const pEmail = need('principal_email').toLowerCase();
    if (pEmail && !EMAIL.test(pEmail)) problems.push({ tab: 'school', row: sRow, column: header('school', 'principal_email'), code: 'email' });
    principal = { name: pName, email: pEmail };
  }

  // Classes.
  const classes: string[] = [];
  const classRowOf: number[] = [];
  for (const { row, cells } of classRows) {
    const grade = readGrade(cells.class);
    const section = readSection(cells.section);
    if (!grade) problems.push({ tab: 'classes', row, column: header('classes', 'class'), code: cells.class ? 'grade' : 'required' });
    if (!section) problems.push({ tab: 'classes', row, column: header('classes', 'section'), code: cells.section ? 'section' : 'required' });
    if (!grade || !section) continue;
    const name = `${grade}-${section}`;
    if (classes.some((c) => classKey(c) === classKey(name))) problems.push({ tab: 'classes', row, column: header('classes', 'section'), code: 'class_twice' });
    else {
      classes.push(name);
      classRowOf.push(row);
    }
  }
  const allClasses = [...classes, ...(opts.knownClasses ?? []).filter((k) => !classes.some((c) => classKey(c) === classKey(k)))];
  const classOf = (typed: string) => teacherClass(typed, allClasses);

  // Subjects.
  const subjects: string[] = [];
  const subjectRowOf: number[] = [];
  for (const { row, cells } of subjectRows) {
    if (cells.subject.length < 2) problems.push({ tab: 'subjects', row, column: header('subjects', 'subject'), code: 'required' });
    else if (subjects.some((x) => x.toLowerCase() === cells.subject.toLowerCase())) problems.push({ tab: 'subjects', row, column: header('subjects', 'subject'), code: 'subject_twice' });
    else {
      subjects.push(cells.subject.slice(0, 60));
      subjectRowOf.push(row);
    }
  }

  // Teachers.
  const seen = new Set<string>(principal.email ? [principal.email] : []);
  const teachers: ProvisionRequest['teachers'] = [];
  const teacherRowOf: number[] = [];
  for (const { row, cells } of teacherRows) {
    const col = (k: string) => header('teachers', k);
    if (cells.name.length < 2) problems.push({ tab: 'teachers', row, column: col('name'), code: cells.name ? 'name' : 'required' });
    const email = cells.email.toLowerCase();
    if (!EMAIL.test(email)) problems.push({ tab: 'teachers', row, column: col('email'), code: email ? 'email' : 'required' });
    else if (seen.has(email)) problems.push({ tab: 'teachers', row, column: col('email'), code: 'email_twice' });
    seen.add(email);
    const role = cells.role ? SHEET_ROLE_WORDS[cells.role.toLowerCase().replace(/\s+/g, ' ')] : 'teacher';
    if (!role) problems.push({ tab: 'teachers', row, column: col('role'), code: 'role', options: SHEET_ROLE_CHOICES });
    else if (opts.allowedRoles && !opts.allowedRoles.includes(role)) problems.push({ tab: 'teachers', row, column: col('role'), code: 'role_not_allowed' });
    let className = '';
    if (cells.class_teacher_of) {
      const c = classOf(cells.class_teacher_of);
      if (c.ok) className = c.name;
      else problems.push({ tab: 'teachers', row, column: col('class_teacher_of'), code: c.code, options: c.options });
    }
    teachers.push({ name: cells.name, email, className, role: role ?? 'teacher' });
    teacherRowOf.push(row);
  }

  // Students: checked here so each problem has its cell; then written as the students list provisioning imports
  // (readStudents and importStudentRecords), never imported a second way.
  const STUDENT_KEYS = ['name', 'class', 'section', 'admission_no', 'roll_no', 'dob', 'guardian_name', 'guardian_relation', 'guardian_phone', 'guardian_email'] as const;
  const lines: string[] = [STUDENT_KEYS.join(',')];
  const studentRowOf: number[] = [];
  for (const { row, cells } of studentRows) {
    const col = (k: string) => header('students', k);
    if (!cells.name) problems.push({ tab: 'students', row, column: col('name'), code: 'required' });
    const grade = readGrade(cells.class);
    const section = readSection(cells.section);
    if (!grade) problems.push({ tab: 'students', row, column: col('class'), code: cells.class ? 'grade' : 'required' });
    if (!section) problems.push({ tab: 'students', row, column: col('section'), code: cells.section ? 'section' : 'required' });
    if (grade && section && !allClasses.some((c) => classKey(c) === classKey(`${grade}-${section}`))) {
      problems.push({ tab: 'students', row, column: col('section'), code: 'class', options: allClasses.slice(0, 12) });
    }
    if (cells.dob && !isRealIsoDate(cells.dob)) problems.push({ tab: 'students', row, column: col('dob'), code: 'date' });
    if (cells.guardian_phone && !checkPhone(cells.guardian_phone).ok) problems.push({ tab: 'students', row, column: col('guardian_phone'), code: 'phone' });
    if (cells.guardian_relation && !(GUARDIAN_RELATIONS as readonly string[]).includes(cells.guardian_relation.toLowerCase())) {
      problems.push({ tab: 'students', row, column: col('guardian_relation'), code: 'relation', options: [...GUARDIAN_RELATIONS] });
    }
    if (cells.guardian_email && !EMAIL.test(cells.guardian_email)) problems.push({ tab: 'students', row, column: col('guardian_email'), code: 'email' });
    if ((cells.guardian_name || cells.guardian_relation) && !cells.guardian_phone) problems.push({ tab: 'students', row, column: col('guardian_phone'), code: 'required' });
    lines.push(STUDENT_KEYS.map((k) => quoted(k === 'guardian_relation' ? cells[k].toLowerCase() : cells[k])).join(','));
    studentRowOf.push(row);
  }

  const request: ProvisionRequest = {
    schoolName,
    boardId,
    stateCode,
    city,
    grades: PROVISION_GRADES.filter((g) => classes.some((c) => c.startsWith(`${g}-`))),
    sections: 1,
    classes,
    subjects,
    session,
    principal,
    teachers,
    studentsCsv: studentRows.length > 0 ? lines.join('\n') : '',
  };
  return {
    request,
    problems,
    counts: { school: school.length, classes: classes.length, subjects: subjects.length, teachers: teachers.length, students: studentRows.length },
    rows: { teachers: teacherRowOf, students: studentRowOf, classes: classRowOf, subjects: subjectRowOf, school: s?.row ?? null },
  };
}
