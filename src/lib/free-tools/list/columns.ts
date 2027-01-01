import { hasAadhaarNumber } from '@/lib/privacy/aadhaar';
import { MONTH_NAMES } from '@/lib/certificates/words';

// Reads a school's own list, whatever its headings are called. A clerk's "Adm. No.", "Father Name" or "जन्म तिथि" is
// matched by what it means, in English and Hindi, so nobody renames a column to suit a tool.
//
// An Aadhaar NUMBER is never read or kept: a column named for one, or holding twelve-digit numbers, is dropped first.

export type ListKey =
  | 'name'
  | 'admissionNo'
  | 'className'
  | 'section'
  | 'rollNo'
  | 'dob'
  | 'gender'
  | 'father'
  | 'mother'
  | 'parent'
  | 'phone'
  | 'bloodGroup'
  | 'address'
  | 'amount'
  | 'dueDate'
  | 'aadhaarName'
  | 'aadhaarDob'
  | 'aadhaarGender';

export const LIST_LABEL: Record<ListKey, string> = {
  name: 'Student name',
  admissionNo: 'Admission number',
  className: 'Class',
  section: 'Section',
  rollNo: 'Roll number',
  dob: 'Date of birth',
  gender: 'Gender',
  father: 'Father’s name',
  mother: 'Mother’s name',
  parent: 'Parent or guardian',
  phone: 'Phone',
  bloodGroup: 'Blood group',
  address: 'Address',
  amount: 'Amount',
  dueDate: 'Due date',
  aadhaarName: 'Name on Aadhaar',
  aadhaarDob: 'Date of birth on Aadhaar',
  aadhaarGender: 'Gender on Aadhaar',
};

const AADHAAR = /aadh?aa?r|adhaa?r|\buid(ai)?\b|आधार/;
const NUMBER = /\b(no|nos|number|num)\b|संख्या|नंबर|नम्बर|क्रमांक/;
// In this order: the first rule a heading meets is what it is.
const RULES: [ListKey | null, RegExp][] = [
  [null, /^(s|sr|sl|serial) ?(no|number)?$|^क्र(म| ?सं)?|^#$|teacher|relation|(photo|remark|status|caste|category|religion|e ?mail|bank|ifsc|pen\b|apaar|udise|village|pin ?code|occupation|income)/],
  ['phone', /phone|mobile|contact|whats ?app|\bcell\b|मोबाइल|मोबाईल|फोन|फ़ोन|दूरभाष/],
  ['bloodGroup', /blood|रक्त/],
  ['dob', /^(d ?o ?b)\b|\bdob\b|(date|day) of birth|birth ?(date|day)|जन्म ?(तिथि|दिनांक|तारीख|दिन)/],
  [null, /birth|जन्म/],
  ['dueDate', /due ?(date|on|by)|last ?date|pay ?by|(अंतिम|देय) ?(तिथि|तारीख)/],
  [null, /\bdate\b|दिनांक|तिथि|तारीख/],
  ['admissionNo', /\b(adm|admn|admission|scholar|enrol\w*|registration|regn?)\b.*\b(no|number|num|id|code)\b|^(adm|admission|admn|gr|g r|sr register|scholar|student) ?(no|number|id|code)$|^(adm|admn|admission)$|(प्रवेश|दाखिला|दाख़िला|नामांकन).*(संख्या|क्रमांक|नंबर|नम्बर)/],
  ['rollNo', /\broll\b|अनुक्रमांक|रोल/],
  ['section', /^(sec|section|div|division)$|अनुभाग|सेक्शन/],
  ['className', /\b(class|classname|std|standard|grade)\b|कक्षा/],
  ['gender', /gender|\bsex\b|^(boy|girl)|लिंग/],
  ['mother', /mother|माता|(^| )(माँ|मां)( |$)/],
  ['father', /father|पिता/],
  ['parent', /parent|guardian|अभिभावक|संरक्षक/],
  ['address', /address|(^| )पता/],
  ['amount', /amount|balance|\bdues?\b|pending|outstanding|\bfees?\b|राशि|बकाया|शुल्क/],
  [null, /school ?name|name of (the )?school|teacher|विद्यालय/],
  ['name', /\bname\b|student|pupil|नाम|विद्यार्थी|छात्र/],
];

const spaced = (s: string) =>
  s
    .normalize('NFC')
    .replace(/([a-z])([A-Z])/g, (_, a: string, b: string) => `${a} ${b}`)
    .toLowerCase()
    .replace(/[’']s?\b/g, '')
    .replace(/[^\p{L}\p{M}\p{N}#]+/gu, ' ')
    .trim();

// What a heading holds; 'aadhaar-number' is a column that must be dropped; null is a column no tool uses.
export function headingKey(heading: string): ListKey | 'aadhaar-number' | null {
  const h = spaced(heading);
  if (!h) return null;
  if (AADHAAR.test(h)) {
    const rest = h.replace(new RegExp(AADHAAR, 'g'), ' ');
    if (/gender|\bsex\b|लिंग/.test(rest)) return 'aadhaarGender';
    if (/dob|birth|जन्म/.test(rest)) return 'aadhaarDob';
    if (NUMBER.test(rest) || !/name|नाम/.test(rest)) return 'aadhaar-number';
    return 'aadhaarName';
  }
  return RULES.find(([, re]) => re.test(h.replace(/ (in|as per|per|on) (the )?school( record| register)?s?$/, '')))?.[0] ?? null;
}

export interface ListRow {
  row: number; // 1 is the first student under the headings
  v: Partial<Record<ListKey, string>>;
}
export interface StudentList {
  rows: ListRow[];
  has: Set<ListKey>;
  headings: Partial<Record<ListKey, string>>; // the school's own word for each column
  dropped: string[]; // columns left out because they hold Aadhaar numbers
  unused: string[];
  truncated: boolean;
}

// A saved list guards a cell that looks like a formula with an apostrophe; it comes off again on the way in.
const cell = (v: string | undefined) => (v ?? '').trim().replace(/^'(?=[=+\-@])/, '').slice(0, 160);

export function readStudentList(table: string[][], max = 5000): StudentList {
  // A title line above the headings ("Class 5 A, 2026-27") is stepped over.
  const at = Math.max(0, table.slice(0, 6).findIndex((r) => r.map(headingKey).includes('name') && r.filter((c) => c.trim()).length > 1));
  const head = (table[at] ?? []).map((h) => h.trim());
  const body = table.slice(at + 1).filter((r) => r.some((c) => c.trim()));
  const out: StudentList = { rows: [], has: new Set(), headings: {}, dropped: [], unused: [], truncated: body.length > max };
  const where = new Map<ListKey, number>();
  head.forEach((h, i) => {
    const key = headingKey(h);
    if (key === 'aadhaar-number' || body.some((r) => hasAadhaarNumber(r[i] ?? ''))) out.dropped.push(h || `Column ${i + 1}`);
    else if (key && !where.has(key)) {
      where.set(key, i);
      out.has.add(key);
      out.headings[key] = h;
    } else if (h) out.unused.push(h);
  });
  out.rows = body.slice(0, max).map((r, i) => ({ row: i + 1, v: Object.fromEntries([...where].map(([k, c]) => [k, cell(r[c])])) as ListRow['v'] }));
  return out;
}

// "8" and "B" in two columns, or "8 B" in one: the class as it is printed.
export const classOf = (v: ListRow['v']) => [v.className, v.section].map((x) => (x ?? '').trim()).filter(Boolean).join(' ');

// "23-Apr-2015" and "3 April 2015", the way Excel often shows a date, as 23-04-2015. Anything else is returned as it is.
export function spellMonth(s: string): string {
  const m = s.trim().match(/^(\d{1,2})[-/. ]([A-Za-z]{3,9})[-/., ]+(\d{4})$/);
  const i = m ? MONTH_NAMES.findIndex((n) => n.toLowerCase() === m[2].toLowerCase() || n.slice(0, 3).toLowerCase() === m[2].toLowerCase()) : -1;
  return m && i >= 0 ? `${m[1].padStart(2, '0')}-${String(i + 1).padStart(2, '0')}-${m[3]}` : s;
}
