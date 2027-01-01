import { checkPhone } from '@/lib/errors/catalogue';
import { classOf, spellMonth, type ListRow, type StudentList } from './list/columns';
import { csvCell, toCsv, type ReportSection, type ToolReport } from './report';
import { ALL_FIELDS, FINDING_LABEL, FINDING_TONE, FIELD_LABEL, checkStudents, countChecks, emptyStudent, isoDate, mismatchRows, readDate, type CheckedStudent, type FieldId } from './student-data-check';
import { waNumber } from './whatsapp-draft';

// The one check of a school's student list: wrong dates, doubles, boxes left empty and, when the list also holds the
// details printed on Aadhaar, where the two records differ (what stops an APAAR ID). Pure: it runs in the browser,
// keeps nothing, and never sees an Aadhaar number (list/columns.ts drops such a column).

export type IssueKind = 'empty' | 'date' | 'double' | 'phone';
export interface Issue {
  row: number;
  kind: IssueKind;
  text: string;
}
export interface ListCheck {
  list: StudentList;
  issues: Issue[];
  compared: FieldId[]; // the details both records are in the list for
  checked: CheckedStudent[]; // empty when nothing is compared
}

const MUST: ['admissionNo' | 'className' | 'dob' | 'gender', string][] = [
  ['admissionNo', 'Admission number is empty'],
  ['className', 'Class is empty'],
  ['dob', 'Date of birth is empty'],
  ['gender', 'Gender is empty'],
];

const same = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
const spokenRows = (rows: number[]) => (rows.length === 1 ? `row ${rows[0]}` : `rows ${rows.slice(0, 5).join(', ')}${rows.length > 5 ? ' and more' : ''}`);

function doubles(rows: ListRow[], key: (r: ListRow) => string, say: (others: string) => string): Issue[] {
  const at = new Map<string, number[]>();
  for (const r of rows) {
    const k = key(r);
    if (k) at.set(k, [...(at.get(k) ?? []), r.row]);
  }
  return rows.flatMap((r) => {
    const all = at.get(key(r)) ?? [];
    return all.length > 1 ? [{ row: r.row, kind: 'double' as const, text: say(spokenRows(all.filter((x) => x !== r.row))) }] : [];
  });
}

// `today` is India's date, as yyyy-mm-dd.
export function checkList(list: StudentList, today: string): ListCheck {
  const issues: Issue[] = [];
  const year = Number(today.slice(0, 4));
  for (const { row, v } of list.rows) {
    const add = (kind: IssueKind, text: string) => issues.push({ row, kind, text });
    if (!v.name) add('empty', 'Name is empty');
    for (const [k, text] of MUST) if (list.has.has(k) && !v[k]) add('empty', text);
    if (v.dob) {
      const d = readDate(spellMonth(v.dob));
      if (!d) add('date', /\d{1,2}[-/.]\d{1,2}[-/.]\d{2}$/.test(v.dob) ? `“${v.dob}”: write the year in four figures` : `“${v.dob}” is not a date. Write it as DD/MM/YYYY`);
      else if (isoDate(d) > today) add('date', `“${v.dob}” is after today`);
      else if (year - d.y > 25 || year - d.y < 2) add('date', `“${v.dob}”: check the year`);
    }
    if (v.phone && !checkPhone(v.phone).ok) add('phone', `“${v.phone}” is not a 10-digit mobile number`);
  }
  const byDob = (v: ListRow['v']) => {
    const d = v.dob ? readDate(spellMonth(v.dob)) : null;
    return v.name && d ? `${same(v.name)}|${isoDate(d)}` : '';
  };
  const classRoll = (v: ListRow['v']) => (v.className && v.rollNo ? `${same(classOf(v))}|${same(v.rollNo)}` : '');
  issues.push(
    ...doubles(list.rows, (r) => same(r.v.admissionNo ?? ''), (o) => `Same admission number as ${o}`),
    ...doubles(list.rows, (r) => byDob(r.v), (o) => `Same name and date of birth as ${o}`),
    ...doubles(list.rows, (r) => classRoll(r.v), (o) => `Same class and roll number as ${o}`),
  );
  issues.sort((a, b) => a.row - b.row);

  const both: Record<FieldId, boolean> = { name: list.has.has('aadhaarName'), dob: list.has.has('dob') && list.has.has('aadhaarDob'), gender: list.has.has('gender') && list.has.has('aadhaarGender') };
  const compared = ALL_FIELDS.filter((f) => both[f]);
  const checked = compared.length
    ? checkStudents(
        list.rows.map(({ v }) => ({
          ...emptyStudent(),
          admission_no: v.admissionNo ?? '',
          class: classOf(v),
          name_in_school: v.name ?? '',
          dob_in_school: spellMonth(v.dob ?? ''),
          gender_in_school: v.gender ?? '',
          name_in_aadhaar: v.aadhaarName ?? '',
          dob_in_aadhaar: spellMonth(v.aadhaarDob ?? ''),
          gender_in_aadhaar: v.aadhaarGender ?? '',
          parent_name: v.parent || v.father || v.mother || '',
          parent_phone: v.phone ?? '',
        })),
        compared,
      )
    : [];
  return { list, issues, compared, checked };
}

const MAX_ROWS = 1000;

export function listReport(c: ListCheck): ToolReport {
  const rows = c.list.rows;
  const byRow = new Map<number, string[]>();
  for (const i of c.issues) byRow.set(i.row, [...(byRow.get(i.row) ?? []), i.text]);
  const count = (k: IssueKind) => new Set(c.issues.filter((i) => i.kind === k).map((i) => i.row)).size;
  const mismatches = mismatchRows(c.checked);
  const k = countChecks(c.checked);
  const clean = byRow.size === 0;
  const row = (n: number) => rows[n - 1].v;
  const toned = (n: number, tone: 'bad' | 'warn') => ({ value: String(n), tone: n ? tone : ('good' as const) });

  const sections: ReportSection[] = [
    {
      kind: 'stats',
      items: [
        { label: 'Students read', value: String(rows.length), note: clean ? 'Nothing to fix in the list' : `${rows.length - byRow.size} with nothing to fix` },
        { label: 'Wrong dates', ...toned(count('date'), 'bad') },
        { label: 'Doubles', ...toned(count('double'), 'bad'), note: 'Same admission number, child or roll number' },
        { label: 'Empty boxes', ...toned(count('empty'), 'warn') },
        ...(c.list.has.has('phone') ? [{ label: 'Phone numbers to check', ...toned(count('phone'), 'warn') }] : []),
        ...(c.compared.length ? [{ label: 'Differ from Aadhaar', ...toned(k.needCheck + k.realDifferences, k.realDifferences ? 'bad' : 'warn'), note: k.realDifferences ? `${k.realDifferences} with a real difference` : undefined }] : []),
      ],
    },
  ];
  if (!clean) {
    const list = [...byRow].sort((a, b) => a[0] - b[0]);
    sections.push({
      kind: 'table',
      heading: 'To fix in your list',
      columns: ['Row', 'Adm. no.', 'Class', 'Student', 'What to fix'],
      rows: list.slice(0, MAX_ROWS).map(([n, t]) => [String(n), row(n).admissionNo || '—', classOf(row(n)) || '—', row(n).name || '—', t.join('. ')]),
    });
    if (list.length > MAX_ROWS) sections.push({ kind: 'text', text: `The first ${MAX_ROWS} of ${list.length} rows are shown. The fix list in Excel has them all.` });
  }
  if (c.compared.length) {
    sections.push(
      mismatches.length
        ? {
            kind: 'table',
            heading: 'School record against Aadhaar, most serious first',
            columns: ['Finding', 'Adm. no.', 'Class', 'Student', 'Detail', 'School record', 'Aadhaar'],
            rows: mismatches.slice(0, MAX_ROWS).map(({ c: s, f }) => [FINDING_LABEL[f.finding], s.student.admission_no || '—', s.student.class || '—', s.student.name_in_school || s.student.name_in_aadhaar || '—', FIELD_LABEL[f.field], f.school || '—', f.aadhaar || '—']),
            rowTones: mismatches.slice(0, MAX_ROWS).map(({ f }) => FINDING_TONE[f.finding]),
          }
        : { kind: 'notes', heading: 'School record against Aadhaar', items: [`Every student’s ${c.compared.map((f) => FIELD_LABEL[f].toLowerCase()).join(', ')} matches.`], tone: 'good' },
    );
  }
  if (clean && !mismatches.length) sections.push({ kind: 'notes', heading: 'Result', items: ['Every row passed.'], tone: 'good' });
  const classes = new Map<string, number>();
  for (const r of rows) if (classOf(r.v)) classes.set(classOf(r.v), (classes.get(classOf(r.v)) ?? 0) + 1);
  if (classes.size)
    sections.push({
      kind: 'table',
      heading: 'Students in each class',
      columns: ['Class', 'Students'],
      rows: [...classes].sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true })).map(([name, n]) => [name, String(n)]),
      numeric: [false, true],
    });

  return {
    title: 'Student list check',
    subtitle: c.compared.length ? 'The list itself, and the school record against Aadhaar for UDISE+ and APAAR' : `${rows.length} ${rows.length === 1 ? 'student' : 'students'} read`,
    sections,
    assumptions: [
      'Row 1 is the first student under the headings.',
      'Dates are read day first, as 23/04/2015, 23-04-2015 or 23-Apr-2015.',
      ...(c.compared.length ? ['Capitals, spaces and full stops in a name are set aside. Md, Mohd and Mohammed are read as one word, and so are Kr and Kumar.', 'A likely spelling slip is one or two letters apart. A person should decide each one.'] : []),
      'Aadhaar numbers are never read or kept. A column that holds them is left out.',
    ],
    disclaimer: c.compared.length
      ? 'This check compares the two versions in your list. It is not connected to UDISE+, APAAR or UIDAI. Look at the documents before any record is corrected.'
      : 'Two children can share a name and a birthday. Look at the register before you remove a row.',
  };
}

// The fix list as a sheet the office can work through, every row of it.
export function fixListCsv(c: ListCheck): string {
  const rows = c.list.rows;
  return toCsv([['Row', 'Admission number', 'Class', 'Student', 'What to fix'], ...c.issues.map((i) => [String(i.row), rows[i.row - 1].v.admissionNo ?? '', classOf(rows[i.row - 1].v), rows[i.row - 1].v.name ?? '', i.text])]);
}

// The list with one set of headings and every date as 2015-04-23: what the school app's import reads
// (src/lib/import/rules.ts), and what most other systems ask for. Nothing is corrected on its own.
export function importReadyCsv(list: StudentList): string {
  const iso = (s = '') => {
    const d = readDate(spellMonth(s));
    return d ? isoDate(d) : s;
  };
  const cols: [string, (v: ListRow['v']) => string][] = [
    ['name', (v) => v.name ?? ''],
    ['admission_no', (v) => v.admissionNo ?? ''],
    ['class_name', classOf],
    ['roll_no', (v) => v.rollNo ?? ''],
    ['dob', (v) => iso(v.dob)],
  ];
  // A parent goes in only with a mobile number the import can use; a name alone would stop the row.
  const parent = (v: ListRow['v']): string[] => {
    const phone = waNumber(v.phone ?? '')?.slice(2);
    const [name, relation] = v.father ? [v.father, 'father'] : v.mother ? [v.mother, 'mother'] : [v.parent ?? '', v.parent ? 'guardian' : ''];
    return phone ? [name, relation, phone] : ['', '', ''];
  };
  if (list.rows.some(({ v }) => parent(v)[0])) cols.push(['guardian_name', (v) => parent(v)[0]], ['guardian_relation', (v) => parent(v)[1]], ['guardian_phone', (v) => parent(v)[2]]);
  return [cols.map(([h]) => h).join(','), ...list.rows.map(({ v }) => cols.map(([, get]) => csvCell(get(v))).join(','))].join('\r\n');
}
