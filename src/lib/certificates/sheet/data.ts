import { gradeFor, parseGrades } from '@/lib/free-tools/marks';
import type { CertRows, CertValues } from '../definitions';
import { formatDate, numberInWords, parseIsoDate } from '../words';

// The facts a printed document is built from: totals, grades, sentences and the lines of a transfer certificate.
// Pure functions, tested without drawing anything. Nothing here states a fact nobody entered: a blank stays blank
// (or reads "Not recorded" where the line itself must be there).

export const val = (v: CertValues, id: string): string => (v[id] ?? '').trim();

export const toNumber = (s: string | undefined): number => {
  const t = (s ?? '').trim().replace(/[,\s]/g, '').replace(/^(₹|rs\.?)/i, '');
  return t === '' ? NaN : Number(t);
};

// ---- classes and years -------------------------------------------------------

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

// 1 to 12 from "8", "Class 8", "VIII", "8 B" or "Class 8 (Eight)"; null for Nursery, KG and anything else.
export function classNumber(s: string): number | null {
  const t = s.trim().replace(/^(class|std\.?|standard|grade)\s+/i, '');
  const d = t.match(/^(\d{1,2})(?!\d)/);
  if (d) return Number(d[1]) >= 1 && Number(d[1]) <= 12 ? Number(d[1]) : null;
  const r = ROMAN.indexOf((t.match(/^[IVX]+\b/i)?.[0] ?? '').toUpperCase());
  return r > 0 ? r : null;
}

// "8 B" -> "Class 8 B"; "Nursery" and "Class 8" stay as typed.
export function classLabel(s: string): string {
  const t = s.trim();
  return /^(\d|[IVX]+\b)/i.test(t) && classNumber(t) !== null ? `Class ${t}` : t;
}

// The class in figures and words, as a transfer certificate prints it: "Class 8 (Eight)".
export function classInWords(s: string): string {
  const n = classNumber(s);
  return n === null || /\(/.test(s) ? classLabel(s) : `${classLabel(s)} (${numberInWords(n)})`;
}

// India's school year of a day, April to March: "2026-27".
export function academicYear(iso: string): string {
  const p = parseIsoDate(iso);
  if (!p) return '';
  const start = p.m >= 4 ? p.y : p.y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

// ---- the transfer certificate --------------------------------------------------

// One tap on the result fills two lines: the last examination and the promotion. What the clerk typed in either
// box always wins.
export function outcomeLines(v: CertValues): { exam: string; promotion: string } {
  const outcome = val(v, 'outcome');
  const n = classNumber(val(v, 'lastClass'));
  const auto: Record<string, [string, string]> = {
    'Passed and promoted': ['Annual examination, passed', n !== null && n < 12 ? `Yes, to Class ${n + 1}` : 'Yes'],
    'Passed, course completed': ['Final examination, passed', 'Course completed'],
    'Not promoted': ['Annual examination, not promoted', 'No'],
    'Left during the year': ['Left before the annual examination', 'Not applicable'],
  };
  const [exam, promotion] = auto[outcome] ?? ['', ''];
  return { exam: val(v, 'boardResult') || exam, promotion: val(v, 'promotion') || promotion };
}

export interface Line {
  en: string;
  hi: string;
  value: string;
}
export interface LineGroup {
  en: string;
  hi: string;
  lines: Line[];
}

export const NOT_RECORDED = 'Not recorded';

// The numbered lines of a transfer certificate. "Simple" prints only the lines that hold something; the CBSE-style
// layout prints every line and says "Not recorded" where the school has nothing. Fees are never a line unless the
// school typed one: a certificate is not a receipt.
export function transferLines(v: CertValues, layout: string): LineGroup[] {
  const full = layout === 'cbse';
  const { exam, promotion } = outcomeLines(v);
  const join = (...x: string[]) => x.filter(Boolean).join(', ');
  const L = (en: string, hi: string, value: string, always = full, blank = NOT_RECORDED): Line | null => (value || always ? { en, hi, value: value || blank } : null);
  const days = [val(v, 'daysPresent'), val(v, 'workingDays')];
  const groups: [string, string, (Line | null)[]][] = [
    [
      'Admission',
      'प्रवेश',
      [
        L('Gender', 'लिंग', val(v, 'gender'), false),
        L('Nationality', 'राष्ट्रीयता', val(v, 'nationality')),
        L('Whether SC, ST or OBC', 'एससी, एसटी या ओबीसी', val(v, 'category')),
        L('First admission, with class', 'प्रथम प्रवेश की तिथि एवं कक्षा', join(formatDate(val(v, 'admissionDate')), classLabel(val(v, 'admissionClass')))),
      ],
    ],
    [
      'Study and result',
      'अध्ययन एवं परिणाम',
      [
        L('Class last studied', 'अंतिम कक्षा', classInWords(val(v, 'lastClass'))),
        L('Last examination and result', 'अंतिम परीक्षा एवं परिणाम', exam),
        L('Failed in the same class', 'एक ही कक्षा में अनुत्तीर्ण', val(v, 'failedBefore')),
        L('Subjects studied', 'अध्ययन के विषय', val(v, 'subjectsStudied')),
        L('Promotion to higher class', 'उच्च कक्षा में प्रोन्नति', promotion),
        L('Days present, of working days', 'उपस्थिति / कुल कार्य दिवस', days[0] && days[1] ? `${days[0]} of ${days[1]}` : days[0] || (days[1] ? `Working days ${days[1]}` : '')),
        L('NCC, Scout or Guide', 'एन.सी.सी., स्काउट या गाइड', val(v, 'ncc')),
        L('Games and activities', 'खेल एवं गतिविधियाँ', val(v, 'activities')),
        L('Fee concession', 'शुल्क में रियायत', val(v, 'concession')),
        L('Scholarship', 'छात्रवृत्ति', val(v, 'scholarship'), false),
        L('Fees paid up to', 'शुल्क किस माह तक जमा', val(v, 'duesMonth'), false),
      ],
    ],
    [
      'Leaving',
      'विद्यालय छोड़ना',
      [
        L('General conduct', 'सामान्य आचरण', val(v, 'conduct')),
        L('Last day at school', 'अंतिम उपस्थिति की तिथि', formatDate(val(v, 'lastAttendance')), false),
        L('Date of application', 'आवेदन की तिथि', formatDate(val(v, 'applicationDate'))),
        L('Reason for leaving', 'विद्यालय छोड़ने का कारण', val(v, 'reason'), true),
        L('Any other remarks', 'अन्य टिप्पणी', val(v, 'remarks'), full, 'Nil'),
      ],
    ],
  ];
  return groups.map(([en, hi, lines]) => ({ en, hi, lines: lines.filter((l): l is Line => l !== null) })).filter((g) => g.lines.length);
}

// The lines that will print "Not recorded", named for the clerk before the file is made.
export function unrecorded(v: CertValues, layout: string): string[] {
  const head: [string, string][] = layout === 'cbse' ? [['Mother’s name', val(v, 'motherName')]] : [];
  return [...head.filter(([, x]) => !x).map(([l]) => l), ...transferLines(v, layout).flatMap((g) => g.lines.filter((l) => l.value === NOT_RECORDED).map((l) => l.en))];
}

// ---- sentences -----------------------------------------------------------------

export const PURPOSES = ['to open a bank account', 'for a scholarship application', 'for a railway or bus concession', 'for an entrance examination form', 'as proof of study'] as const;

// "This certificate is issued on request ..." in correct English whatever was typed.
export function purposeSentence(purpose: string): string {
  const p = purpose.trim().replace(/[.\s]+$/, '');
  if (!p) return '';
  if (/^(to|for|as|in|towards)\s/i.test(p)) return `It is issued at the request of the parent, ${p[0].toLowerCase()}${p.slice(1)}.`;
  if (/^(a|an|the|his|her|their)\s|ing\s/i.test(p)) return `It is issued at the request of the parent for the purpose of ${p}.`;
  return `It is issued at the request of the parent. Purpose: ${p}.`;
}

// ---- the report card -----------------------------------------------------------

export const DEFAULT_GRADES = 'A1:91, A2:81, B1:71, B2:61, C1:51, C2:41, D:33, E:0';
const round2 = (x: number) => Number(x.toFixed(2));

export interface CardSubject {
  subject: string;
  max: number;
  theory: number;
  practical: number;
  absent: boolean;
  total: number; // NaN when nothing was entered
  percent: number;
  grade: string;
  passed: boolean;
}

export const isAbsent = (s: string | undefined) => /^(ab|a|abs|absent)$/i.test((s ?? '').trim());

// Totals, percentage and grades from the marks typed. An absent subject counts as zero out of its maximum, prints
// AB, and is named. A subject with no marks at all leaves the card unfinished rather than guessing.
export function cardFigures(v: CertValues, rows: CertRows) {
  const bands = parseGrades(val(v, 'grades') || DEFAULT_GRADES);
  const passMark = Number.isFinite(toNumber(v.passPercent)) ? toNumber(v.passPercent) : 33;
  const subjects: CardSubject[] = (rows.subjects ?? [])
    .filter((r) => (r.subject ?? '').trim())
    .map((r) => {
      const max = Number.isFinite(toNumber(r.max)) ? toNumber(r.max) : 100;
      const theory = toNumber(r.theory);
      const practical = toNumber(r.practical);
      const absent = isAbsent(r.theory) || isAbsent(r.practical);
      const has = absent || Number.isFinite(theory) || Number.isFinite(practical);
      const total = has ? (Number.isFinite(theory) ? theory : 0) + (Number.isFinite(practical) ? practical : 0) : NaN;
      const percent = has && max > 0 ? (total / max) * 100 : NaN;
      const allAbsent = absent && !(total > 0);
      return { subject: r.subject.trim(), max, theory, practical, absent: allAbsent, total, percent, grade: allAbsent ? 'AB' : bands && Number.isFinite(percent) ? gradeFor(percent, bands) : '', passed: percent >= passMark };
    });
  const marked = subjects.filter((s) => Number.isFinite(s.total));
  const total = round2(marked.reduce((a, s) => a + s.total, 0));
  const max = round2(marked.reduce((a, s) => a + s.max, 0));
  const percent = max > 0 ? (total / max) * 100 : NaN;
  const complete = subjects.length > 0 && marked.length === subjects.length;
  const weak = marked.filter((s) => !s.passed).map((s) => s.subject);
  const result = !complete ? '' : weak.length === 0 ? 'Passed in every subject' : `Needs support in ${weak.join(', ')}`;
  return { subjects, total, max, percent, complete, weak, result, passMark, bands, grade: bands && Number.isFinite(percent) ? gradeFor(percent, bands) : '', hasPractical: subjects.some((s) => Number.isFinite(s.practical)) };
}

// Marks above the maximum, and anything that is not a number or AB, as plain sentences beside the form.
export function marksProblems(rows: CertRows): string[] {
  const out: string[] = [];
  for (const r of rows.subjects ?? []) {
    const name = (r.subject ?? '').trim();
    if (!name) continue;
    const max = Number.isFinite(toNumber(r.max)) ? toNumber(r.max) : 100;
    const parts = [r.theory, r.practical].filter((x) => (x ?? '').trim());
    if (parts.some((x) => !isAbsent(x) && !Number.isFinite(toNumber(x)))) out.push(`${name}: write the marks as a number, or AB for absent.`);
    else if (parts.reduce((a, x) => a + (isAbsent(x) ? 0 : toNumber(x)), 0) > max) out.push(`${name}: the marks are more than the maximum of ${max}.`);
    else if (parts.some((x) => toNumber(x) < 0)) out.push(`${name}: marks cannot be less than zero.`);
  }
  return out;
}

// "96 of 102 days", "96/102" or a figure already written as a percentage, or null when it cannot be read.
export function attendancePercent(s: string): number | null {
  const f = s.match(/(\d+(?:\.\d+)?)\s*(?:of|\/|out of)\s*(\d+(?:\.\d+)?)/i);
  if (f && Number(f[2]) > 0 && Number(f[1]) <= Number(f[2])) return (Number(f[1]) / Number(f[2])) * 100;
  const p = s.match(/^(\d+(?:\.\d+)?)\s*%$/);
  return p && Number(p[1]) <= 100 ? Number(p[1]) : null;
}

// ---- the fee receipt -------------------------------------------------------------

// The amount paid is the whole amount unless the school says otherwise, so nobody types one figure twice.
export function receiptFigures(v: CertValues, rows: CertRows) {
  const num = (id: string) => (Number.isFinite(toNumber(v[id])) ? toNumber(v[id]) : 0);
  const heads = (rows.heads ?? []).map((r) => ({ head: (r.head ?? '').trim(), amount: toNumber(r.amount) })).filter((h) => Number.isFinite(h.amount));
  const subtotal = round2(heads.reduce((a, h) => a + h.amount, 0));
  const discount = num('discount');
  const late = num('lateFee');
  const payable = round2(subtotal - discount + late);
  const paid = val(v, 'paid') === '' ? payable : num('paid');
  return { heads, subtotal, discount, late, payable, paid, balance: round2(payable - paid) };
}

// Above this a receipt has space for a revenue stamp.
export const STAMP_ABOVE = 5000;

// ---- the salary slip ---------------------------------------------------------------

export function salaryFigures(rows: CertRows) {
  const read = (table: string, name: string, amount: string) => (rows[table] ?? []).map((r) => ({ head: (r[name] ?? '').trim(), amount: toNumber(r[amount]) })).filter((h) => Number.isFinite(h.amount) && (h.head || h.amount));
  const earnings = read('earnings', 'earning', 'earningAmount');
  const deductions = read('deductions', 'deduction', 'deductionAmount');
  const sum = (l: { amount: number }[]) => round2(l.reduce((a, h) => a + h.amount, 0));
  const gross = sum(earnings);
  const cut = sum(deductions);
  return { earnings, deductions, gross, cut, net: round2(gross - cut) };
}
