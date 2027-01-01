import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { STUDENT_DATA_CHECK_EXAMPLE } from '@/demo-fixture/student-data-check-example';
import { importReadyCsv, checkList, fixListCsv, listReport } from '../student-list';
import { lettersFor } from '../student-data-check';
import { headingKey, readStudentList, spellMonth } from './columns';
import { fileToTable, tableToText, textToTable } from './table';
import { excelDate, readXlsx } from './xlsx';

const TODAY = '2026-10-14';
const check = (rows: string[][]) => checkList(readStudentList(rows), TODAY);

describe('headings by meaning', () => {
  it('reads the words Indian schools use, in English and Hindi', () => {
    const cases: [string, ReturnType<typeof headingKey>][] = [
      ['Name', 'name'], ['Student’s Name', 'name'], ['NAME OF THE STUDENT', 'name'], ['छात्र का नाम', 'name'], ['नाम', 'name'], ['name_in_school', 'name'],
      ['Adm. No.', 'admissionNo'], ['Admission Number', 'admissionNo'], ['admission_no', 'admissionNo'], ['Scholar No', 'admissionNo'], ['प्रवेश संख्या', 'admissionNo'],
      ['Class', 'className'], ['class_name', 'className'], ['Std.', 'className'], ['कक्षा', 'className'], ['Sec', 'section'], ['Roll No.', 'rollNo'], ['अनुक्रमांक', 'rollNo'],
      ['DOB', 'dob'], ['D.O.B.', 'dob'], ['Date of Birth', 'dob'], ['जन्म तिथि', 'dob'], ['जन्मतिथि', 'dob'], ['dob_in_school', 'dob'], ['Gender', 'gender'], ['लिंग', 'gender'],
      ['Father Name', 'father'], ['Father’s Name', 'father'], ['पिता का नाम', 'father'], ['माता का नाम', 'mother'], ['माँ का नाम', 'mother'], ['Guardian', 'parent'],
      ['Mobile No', 'phone'], ['Father Mobile', 'phone'], ['मोबाइल नंबर', 'phone'], ['Blood Group', 'bloodGroup'], ['Address', 'address'], ['पता', 'address'],
      ['Amount Due', 'amount'], ['Balance', 'amount'], ['बकाया राशि', 'amount'], ['Due Date', 'dueDate'], ['अंतिम तिथि', 'dueDate'],
      ['Name on Aadhaar', 'aadhaarName'], ['name_in_aadhaar', 'aadhaarName'], ['आधार में नाम', 'aadhaarName'], ['DOB as per Aadhar', 'aadhaarDob'], ['Aadhaar gender', 'aadhaarGender'],
      ['Aadhaar No', 'aadhaar-number'], ['Aadhar', 'aadhaar-number'], ['आधार संख्या', 'aadhaar-number'],
      ['S.No.', null], ['Sr. No.', null], ['क्र.सं.', null], ['Date of admission', null], ['Place of birth', null], ['Class teacher', null], ['guardian_relation', null], ['', null],
    ];
    for (const [h, key] of cases) expect(headingKey(h), h).toBe(key);
  });
  it('steps over a title line, and lists the columns it does not use', () => {
    const l = readStudentList([['Class 5 A, 2026-27', '', ''], ['S.No.', 'Name', 'Hobby'], ['1', 'Aarav', 'Chess'], ['', '', '']]);
    expect(l.rows).toEqual([{ row: 1, v: { name: 'Aarav' } }]);
    expect(l.unused).toEqual(['S.No.', 'Hobby']);
  });
  it('never keeps an Aadhaar number, whatever its column is called', () => {
    for (const heading of ['Aadhaar No', 'Adm No', 'Notes']) {
      const l = readStudentList([['Name', heading], ['Aarav', '2345 6789 0124'], ['Riya', '']]);
      expect(l.dropped).toEqual([heading]);
      expect(JSON.stringify(l)).not.toContain('2345');
    }
  });
});

describe('ways into a tool', () => {
  it('reads cells copied from Excel, two lines in a cell included, and a CSV', () => {
    expect(textToTable('Name\tClass\r\n"Aarav\nMehta"\t5\r\n\r\n')).toEqual([['Name', 'Class'], ['Aarav\nMehta', '5']]);
    expect(textToTable('\ufeffName,Class\n"Mehta, Aarav",5\n')).toEqual([['Name', 'Class'], ['Mehta, Aarav', '5']]);
    const t = [['a\tb', 'c'], ['x"y', '']];
    expect(textToTable(tableToText(t))).toEqual(t);
  });
  it('reads an Excel file: text, numbers, Hindi, dates and an empty first sheet', async () => {
    const wb = new ExcelJS.Workbook();
    wb.addWorksheet('Empty');
    const ws = wb.addWorksheet('Students');
    ws.addRow(['Name', 'नाम', 'DOB', 'Fee', 'Phone', 'Left']);
    ws.addRow(['Aarav & <co>', 'आरव', new Date(Date.UTC(2015, 3, 23)), 33.3, 9800000101, '']);
    ws.getCell('C2').numFmt = 'dd-mmm-yyyy';
    ws.addRow([]);
    ws.getCell('F4').value = { richText: [{ text: 'two ' }, { text: 'runs' }] };
    const bytes = new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer);
    expect(await readXlsx(bytes)).toEqual([['Name', 'नाम', 'DOB', 'Fee', 'Phone', 'Left'], ['Aarav & <co>', 'आरव', '23/04/2015', '33.3', '9800000101', ''], ['', '', '', '', '', 'two runs']]);
    expect((await fileToTable(new File([bytes], 'list.xlsx')))[1][1]).toBe('आरव');
  });
  it('says what to do with a file it cannot read', async () => {
    const say = (b: number[]) => fileToTable(new File([new Uint8Array(b)], 'x')).catch((e: Error) => e.message);
    expect(await say([0x50, 0x4b, 3, 4, 0])).toContain('paste them here');
    expect(await say([0xd0, 0xcf, 1])).toContain('.xls');
    expect(await say([0x25, 0x50, 1])).toContain('PDF');
  });
  it('reads Excel’s day count and a month in letters', () => {
    expect([excelDate(1 + 42116), excelDate(367)]).toEqual(['23/04/2015', '01/01/1901']);
    expect([spellMonth('23-Apr-2015'), spellMonth('3 April 2015'), spellMonth('23/04/2015'), spellMonth('3 Abc 2015')]).toEqual(['23-04-2015', '03-04-2015', '23/04/2015', '3 Abc 2015']);
  });
});

describe('the student list check', () => {
  it('finds wrong dates, doubles, empty boxes and phone numbers in an ordinary list', () => {
    const c = check([
      ['Name', 'Adm No', 'Class', 'Roll', 'DOB', 'Mobile'],
      ['Aarav', 'A1', '5', '1', '23/04/2015', '9800000101'],
      ['', 'A2', '5', '2', '13/13/2015', ''],
      ['Riya', 'a-1', '5', '1', '23/04/15', '12345'],
      ['AARAV', 'A4', '', '', '2015-04-23', ''],
      ['Kabir', 'A5', '6', '1', '01/01/2027', ''],
    ]);
    const of = (row: number) => c.issues.filter((i) => i.row === row).map((i) => i.text);
    expect(of(1)).toEqual(['Same admission number as row 3', 'Same name and date of birth as row 4', 'Same class and roll number as row 3']);
    expect(of(2)).toEqual(['Name is empty', '“13/13/2015” is not a date. Write it as DD/MM/YYYY']);
    expect(of(3)).toContain('“23/04/15”: write the year in four figures');
    expect(of(3)).toContain('“12345” is not a 10-digit mobile number');
    expect(of(4)).toContain('Class is empty');
    expect(of(5)).toEqual(['“01/01/2027” is after today']);
    expect(c.compared).toEqual([]);
    expect(JSON.stringify(listReport(c))).not.toContain('UIDAI');
    expect(fixListCsv(c).split('\r\n')).toHaveLength(c.issues.length + 1);
  });
  it('says nothing about a column the list does not have', () => {
    const c = check([['Name'], ['Aarav'], ['Riya']]);
    expect(c.issues).toEqual([]);
    expect(JSON.stringify(listReport(c))).toContain('Every row passed.');
  });
  it('shows every kind of finding in the example, and writes a letter for each family', () => {
    const c = check(STUDENT_DATA_CHECK_EXAMPLE);
    expect(new Set(c.issues.map((i) => i.kind))).toEqual(new Set(['date', 'double', 'empty']));
    const findings = new Set(c.checked.flatMap((s) => s.fields.map((f) => f.finding)));
    for (const f of ['exact', 'format', 'order', 'spelling', 'swapped', 'missing', 'unreadable', 'different']) expect(findings.has(f as never), f).toBe(true);
    expect(lettersFor(c.checked)[0].salutation).toMatch(/^Dear .+,$/);
  });
  it('gives the list back with one set of headings and dates an import reads', () => {
    const csv = importReadyCsv(readStudentList([['Roll', 'Student Name', 'Class', 'Sec', 'DOB'], ['1', 'Mehta, Aarav', '5', 'A', '23-Apr-2015']]));
    expect(csv).toBe('name,admission_no,class_name,roll_no,dob\r\n"Mehta, Aarav",,5 A,1,2015-04-23');
  });
  it('carries a parent only with a mobile number the import can use', () => {
    const csv = importReadyCsv(readStudentList([['Name', 'Class', 'Father’s name', 'Mobile'], ['Diya Nair', '5', 'Suresh Nair', '+91 98111 22233'], ['Kabir Singh', '5', 'Arjun Singh', '12345']]));
    expect(csv.split('\r\n')).toEqual(['name,admission_no,class_name,roll_no,dob,guardian_name,guardian_relation,guardian_phone', 'Diya Nair,,5,,,Suresh Nair,father,9811122233', 'Kabir Singh,,5,,,,,']);
  });
});
