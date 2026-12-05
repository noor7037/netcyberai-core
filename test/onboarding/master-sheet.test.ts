import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { deflateRawSync } from 'node:zlib';
import { parseMasterSheet, tabFromName, SHEET_COLUMNS, type SheetTabs } from '@/lib/onboarding/master-sheet';
import { buildMasterTemplate, readSheetUpload, zipParts } from '@/lib/onboarding/master-sheet-file';
import { parseProvisionInput } from '@/lib/onboarding/provision';

// The master sheet (Decision Log C568): the template written and read back, the same tabs as CSV files, each tab's
// problems at their tab, row and column, and the limits (Aadhaar, macros, a ZIP bomb, formulas). No database. Every
// name, email and number is made up.

const TODAY = '2026-12-05';
const BOARDS = [
  { boardId: 'cbse', name: 'CBSE' },
  { boardId: 'cisce', name: 'CISCE' },
];

// The rows a person types under the template's example, tab by tab (header order as the template writes it).
const FILLED: Record<string, string[][]> = {
  School: [['Sunrise Public School', 'CBSE', 'Karnataka', 'Mysuru', '2026-27', '', '', 'Meera Iyer', 'Meera.Iyer@sunrise.example']],
  Classes: [
    ['5', 'A'],
    ['5', 'B'],
    ['UKG', 'A'],
  ],
  Subjects: [['Mathematics'], ['Kannada']],
  Teachers: [
    ['Ravi Kumar', 'ravi@sunrise.example', 'teacher', '5a'],
    ['Lata Rao', 'lata@sunrise.example', 'office admin', ''],
  ],
  Students: [
    ['Asha Verma', '5', 'A', 'A-1', '1', '2016-04-23', 'Rakesh Verma', 'Father', '9800000101', ''],
    ['Bilal Khan, Jr', '5', 'b', '', '', '', '', '', '98000 00102', ''],
  ],
};

const EXPECTED = {
  schoolName: 'Sunrise Public School',
  boardId: 'cbse',
  stateCode: 'IN-KA',
  city: 'Mysuru',
  grades: ['UKG', '5'],
  sections: 1,
  classes: ['5-A', '5-B', 'UKG-A'],
  subjects: ['Mathematics', 'Kannada'],
  session: { label: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31' },
  principal: { name: 'Meera Iyer', email: 'meera.iyer@sunrise.example' },
  teachers: [
    { name: 'Ravi Kumar', email: 'ravi@sunrise.example', className: '5-A', role: 'teacher' },
    { name: 'Lata Rao', email: 'lata@sunrise.example', className: '', role: 'school_admin' },
  ],
  studentsCsv: [
    'name,class,section,admission_no,roll_no,dob,guardian_name,guardian_relation,guardian_phone,guardian_email',
    'Asha Verma,5,A,A-1,1,2016-04-23,Rakesh Verma,father,9800000101,',
    '"Bilal Khan, Jr",5,b,,,,,,98000 00102,',
  ].join('\n'),
};

async function filledWorkbook(rows = FILLED, scope: 'control' | 'school' = 'control'): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load((await buildMasterTemplate({ scope, boards: BOARDS })) as unknown as ArrayBuffer);
  for (const [tab, list] of Object.entries(rows)) {
    const ws = wb.getWorksheet(tab)!;
    list.forEach((cells, i) => ws.getRow(3 + i).values = cells);
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

const csvOf = (header: string[], rows: string[][]) => [header, ...rows].map((r) => r.map((c) => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n');
const parse = (tabs: SheetTabs, scope: 'control' | 'school' = 'control', knownClasses?: string[]) => parseMasterSheet(tabs, { scope, today: TODAY, boards: BOARDS, knownClasses });
const tabsWith = (over: Partial<Record<keyof typeof SHEET_COLUMNS, string[][]>>): SheetTabs => {
  const base: SheetTabs = {};
  for (const [t, cols] of Object.entries(SHEET_COLUMNS)) base[t as keyof typeof SHEET_COLUMNS] = [cols.map((c) => c.header)];
  base.school = [SHEET_COLUMNS.school.map((c) => c.header), FILLED.School[0]];
  base.classes = [SHEET_COLUMNS.classes.map((c) => c.header), ...FILLED.Classes];
  for (const [t, rows] of Object.entries(over)) base[t as keyof typeof SHEET_COLUMNS] = [SHEET_COLUMNS[t as keyof typeof SHEET_COLUMNS].map((c) => c.header), ...rows];
  return base;
};

describe('the template, written and read back', () => {
  it('has a Read me, the five tabs with headers and one example row each, and a hidden list tab for the drop-downs', async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await buildMasterTemplate({ scope: 'control', boards: BOARDS })) as unknown as ArrayBuffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Read me', 'School', 'Classes', 'Subjects', 'Teachers', 'Students', 'Lists']);
    expect(wb.getWorksheet('Lists')!.state).toBe('veryHidden');
    const students = wb.getWorksheet('Students')!;
    expect((students.getRow(1).values as unknown[]).slice(1)).toEqual(SHEET_COLUMNS.students.map((c) => c.header));
    expect(String(students.getCell('A2').value)).toMatch(/^e\.g\. /);
    // The drop-downs: the class of a student, the relation, a teacher's role.
    expect(students.getCell('B3').dataValidation?.type).toBe('list');
    expect(students.getCell('H40').dataValidation?.formulae?.[0]).toContain('Lists');
    expect(wb.getWorksheet('Teachers')!.getCell('C3').dataValidation?.type).toBe('list');
  });

  it('a blank template reads as no school (its examples are skipped)', async () => {
    const read = await readSheetUpload([{ name: 'master.xlsx', bytes: await buildMasterTemplate({ scope: 'control', boards: BOARDS }) }]);
    expect(read.problems).toEqual([]);
    const parsed = parse(read.tabs);
    expect(parsed.problems).toEqual([{ tab: 'school', code: 'no_school' }]);
    expect(parsed.counts).toEqual({ school: 0, classes: 0, subjects: 0, teachers: 0, students: 0 });
  });

  it('filled in, it reads as exactly the request provisioning takes, which provisioning accepts', async () => {
    const read = await readSheetUpload([{ name: 'Master sheet.xlsx', bytes: await filledWorkbook() }]);
    expect(read.problems).toEqual([]);
    const parsed = parse(read.tabs);
    expect(parsed.problems).toEqual([]);
    expect(parsed.request).toEqual(EXPECTED);
    expect(parsed.counts).toEqual({ school: 1, classes: 3, subjects: 2, teachers: 2, students: 2 });
    expect(parsed.rows.students).toEqual([3, 4]);
    const input = parseProvisionInput(parsed.request);
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    expect(input.value.classNames).toEqual(['UKG-A', '5-A', '5-B']);
    expect(input.value.students!.records[0]).toMatchObject({ name: 'Asha Verma', class_name: '5-A', guardian_phone: '9800000101', guardian_relation: 'father' });
    expect(input.value.students!.records[1]).toMatchObject({ name: 'Bilal Khan, Jr', class_name: '5-B', guardian_phone: '9800000102' });
  });

  it('the same tabs as CSV files (Google Sheets: one download a tab) read the same', async () => {
    const files = Object.entries(FILLED).map(([tab, rows]) => {
      const key = tab.toLowerCase() as keyof typeof SHEET_COLUMNS;
      return { name: `Sunrise setup - ${tab}.csv`, bytes: Buffer.from(`﻿${csvOf(SHEET_COLUMNS[key].map((c) => c.header), rows)}`) };
    });
    const read = await readSheetUpload(files);
    expect(read.problems).toEqual([]);
    expect(parse(read.tabs).request).toEqual(EXPECTED);
  });

  it('a formula cell is read as its value, never run; a date cell as YYYY-MM-DD', async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await filledWorkbook()) as unknown as ArrayBuffer);
    wb.getWorksheet('Subjects')!.getCell('A5').value = { formula: 'UPPER("science")', result: 'SCIENCE' };
    wb.getWorksheet('Students')!.getCell('F3').value = new Date(Date.UTC(2016, 3, 23));
    const read = await readSheetUpload([{ name: 'm.xlsx', bytes: Buffer.from(await wb.xlsx.writeBuffer()) }]);
    const parsed = parse(read.tabs);
    expect(parsed.request.subjects).toEqual(['Mathematics', 'Kannada', 'SCIENCE']);
    expect(parsed.request.studentsCsv.split('\n')[1]).toContain(',2016-04-23,');
  });

  it('a school’s own template has a School tab with the name only, and no board list', async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await buildMasterTemplate({ scope: 'school', boards: [] })) as unknown as ArrayBuffer);
    expect((wb.getWorksheet('School')!.getRow(1).values as unknown[]).slice(1)).toEqual(['School name']);
    expect(String(wb.getWorksheet('Read me')!.getCell('A1').value)).toContain('your school');
  });
});

describe('each tab’s problems, at their tab, row and column', () => {
  it('School: board, state, a missing principal email, a session that does not read', () => {
    const p = parse(tabsWith({ school: [['Sunrise', 'ICSE board', 'Atlantis', 'Mysuru', '26-27', '', '', 'Meera', '']] })).problems;
    expect(p).toEqual(
      expect.arrayContaining([
        { tab: 'school', row: 2, column: 'Board', code: 'board', options: ['cbse', 'cisce'] },
        { tab: 'school', row: 2, column: 'State', code: 'state' },
        { tab: 'school', row: 2, column: 'Principal email', code: 'required' },
        { tab: 'school', row: 2, column: 'Session', code: 'session' },
      ])
    );
  });

  it('School: one school only; a column the sheet needs is missing', () => {
    expect(parse(tabsWith({ school: [FILLED.School[0], FILLED.School[0]] })).problems).toContainEqual({ tab: 'school', code: 'no_school', row: 3 });
    expect(parse({ school: [['School name', 'Board'], ['Sunrise', 'cbse']] }).problems).toContainEqual({ tab: 'school', row: 1, column: 'State', code: 'header' });
  });

  it('Classes: a grade, a section, a class twice', () => {
    const p = parse(tabsWith({ classes: [['13', 'A'], ['5', 'AB'], ['5', 'A'], ['5', 'a']] })).problems;
    expect(p).toEqual([
      { tab: 'classes', row: 2, column: 'Class', code: 'grade' },
      { tab: 'classes', row: 3, column: 'Section', code: 'section' },
      { tab: 'classes', row: 5, column: 'Section', code: 'class_twice' },
    ]);
  });

  it('Subjects: one letter, and twice', () => {
    expect(parse(tabsWith({ subjects: [['M'], ['Maths'], ['maths']] })).problems).toEqual([
      { tab: 'subjects', row: 2, column: 'Subject', code: 'required' },
      { tab: 'subjects', row: 4, column: 'Subject', code: 'subject_twice' },
    ]);
  });

  it('Teachers: an email, the principal’s email again, a role, a class not on the sheet, a grade with two sections', () => {
    const p = parse(
      tabsWith({
        teachers: [
          ['Ravi Kumar', 'not-an-email', '', ''],
          ['Meera Again', 'meera.iyer@sunrise.example', '', ''],
          ['Sana Ali', 'sana@sunrise.example', 'driver', '9-A'],
          ['Tara Das', 'tara@sunrise.example', '', '5'],
        ],
      })
    ).problems;
    expect(p).toEqual([
      { tab: 'teachers', row: 2, column: 'Email', code: 'email' },
      { tab: 'teachers', row: 3, column: 'Email', code: 'email_twice' },
      { tab: 'teachers', row: 4, column: 'Role', code: 'role', options: ['teacher', 'office admin', 'accountant', 'academic coordinator'] },
      { tab: 'teachers', row: 4, column: 'Class teacher of', code: 'class', options: ['5-A', '5-B', 'UKG-A'] },
      { tab: 'teachers', row: 5, column: 'Class teacher of', code: 'class_which', options: ['5-A', '5-B'] },
    ]);
  });

  it('Teachers: a role the person uploading may not invite', () => {
    const p = parseMasterSheet(tabsWith({ teachers: [['Lata Rao', 'lata@sunrise.example', 'office admin', '']] }), { scope: 'control', today: TODAY, boards: BOARDS, allowedRoles: ['teacher'] }).problems;
    expect(p).toEqual([{ tab: 'teachers', row: 2, column: 'Role', code: 'role_not_allowed' }]);
  });

  it('Students: a name, a class the school does not have, a date, a phone, a relation, a guardian with no phone', () => {
    const p = parse(
      tabsWith({
        students: [
          ['', '5', 'A', '', '', '', '', '', '', ''],
          ['Asha', '7', 'A', '', '', '2016-02-30', '', '', '12345', ''],
          ['Bilal', '5', 'A', '', '', '', 'Rakesh', 'uncle', '', ''],
        ],
      })
    ).problems;
    expect(p).toEqual([
      { tab: 'students', row: 2, column: 'Name', code: 'required' },
      { tab: 'students', row: 3, column: 'Section', code: 'class', options: ['5-A', '5-B', 'UKG-A'] },
      { tab: 'students', row: 3, column: 'Date of birth', code: 'date' },
      { tab: 'students', row: 3, column: 'Guardian phone', code: 'phone' },
      { tab: 'students', row: 4, column: 'Guardian relation', code: 'relation', options: ['mother', 'father', 'guardian', 'other'] },
      { tab: 'students', row: 4, column: 'Guardian phone', code: 'required' },
    ]);
  });

  it('a school’s own sheet: no School tab needed, its classes may be named, and board or principal columns are not read', () => {
    const tabs: SheetTabs = { students: [SHEET_COLUMNS.students.map((c) => c.header), ['Asha', '9', 'C', '', '', '', '', '', '', '']] };
    const parsed = parse(tabs, 'school', ['9-C']);
    expect(parsed.problems).toEqual([]);
    expect(parsed.request.boardId).toBe('');
    expect(parsed.request.principal).toEqual({ name: '', email: '' });
    expect(parseProvisionInput(parsed.request, { scope: 'school', knownClasses: ['9-C'] }).ok).toBe(true);
  });
});

describe('the limits', () => {
  it('an Aadhaar number in any cell refuses the sheet at that cell, and the number is not kept', () => {
    const parsed = parse(tabsWith({ students: [['Asha', '5', 'A', '2345 6789 0124', '', '', '', '', '', '', 'note: 234567890124']] }));
    expect(parsed.problems).toEqual([
      { tab: 'students', row: 2, column: 'Admission no', code: 'aadhaar' },
      { tab: 'students', row: 2, column: 'K', code: 'aadhaar' },
    ]);
    expect(parsed.request.studentsCsv).not.toContain('2345');
  });

  it('a tab over its row cap is said to be', () => {
    const rows = Array.from({ length: 301 }, (_, i) => [`Subject ${i}`]);
    expect(parse(tabsWith({ subjects: rows })).problems).toContainEqual({ tab: 'subjects', code: 'too_many_rows', row: 102 });
  });

  it('a macro workbook, an old .xls, a file of another kind and a CSV for no tab are refused before reading', async () => {
    const read = await readSheetUpload([
      { name: 'm.xlsm', bytes: Buffer.from('PK\u0003\u0004') },
      { name: 'old.xls', bytes: Buffer.from([0xd0, 0xcf, 0x11, 0xe0]) },
      { name: 'photo.png', bytes: Buffer.from([0x89, 0x50]) },
      { name: 'Fees.csv', bytes: Buffer.from('a,b\n1,2') },
    ]);
    expect(read.problems.map((p) => p.code)).toEqual(['macros', 'file_type', 'file_type', 'unknown_tab']);
  });

  it('an .xlsx with a vbaProject part is refused as macros', async () => {
    expect((await readSheetUpload([{ name: 'm.xlsx', bytes: zipOf([['xl/vbaProject.bin', Buffer.from('x')]]) }])).problems).toEqual([{ tab: null, code: 'macros', file: 'm.xlsx' }]);
  });

  it('a ZIP that unpacks to more than the cap is refused before it is unpacked', async () => {
    const big = Buffer.alloc(45_000_000, 0x20);
    const bytes = zipOf([['xl/worksheets/sheet1.xml', big]]);
    expect(bytes.length).toBeLessThan(200_000);
    expect(zipParts(bytes)![0].size).toBe(45_000_000);
    expect((await readSheetUpload([{ name: 'bomb.xlsx', bytes }])).problems).toEqual([{ tab: null, code: 'file_too_big', file: 'bomb.xlsx' }]);
  });

  it('too many files, or too many bytes, are refused', async () => {
    expect((await readSheetUpload(Array.from({ length: 7 }, (_, i) => ({ name: `${i}.csv`, bytes: Buffer.from('') })))).problems[0].code).toBe('too_many_files');
    expect((await readSheetUpload([{ name: 'a.csv', bytes: Buffer.alloc(4_000_001) }])).problems[0].code).toBe('file_too_big');
  });

  it('a CSV file is matched to its tab by its name', () => {
    expect(tabFromName('School setup - Teachers.csv')).toBe('teachers');
    expect(tabFromName('students.csv')).toBe('students');
    expect(tabFromName('Read me.csv')).toBe(null);
  });
});

// A small ZIP of the parts given (deflated), for the guards above.
function zipOf(parts: [string, Buffer][]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, data] of parts) {
    const packed = deflateRawSync(data);
    const n = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, n, packed);
    centrals.push(central, n);
    offset += 30 + n.length + packed.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(parts.length, 8);
  end.writeUInt16LE(parts.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}
