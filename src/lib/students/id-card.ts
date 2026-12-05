// The student ID card (C565): its five designs and what each card shows, from the student record. Pure, so the card
// page, the class print page and the tests share it. The database reads are in id-card-load.ts.
//
// What a card shows, and only when the record has it: the school's logo and name, the student's passport photo (or
// their initials), name, class and section, roll number, admission number, date of birth, blood group, the session
// and the day the card is valid till, the principal's signature, and a small QR code that carries only the card's
// random token. The guardian's phone is on the BACK only. Nothing is made up: a missing value is left off the card.

export const ID_CARD_TEMPLATES = ['classic', 'band', 'minimal', 'lanyard', 'heritage'] as const;
export type IdCardTemplate = (typeof ID_CARD_TEMPLATES)[number];
export const DEFAULT_ID_CARD_TEMPLATE: IdCardTemplate = 'classic';
export const isIdCardTemplate = (v: unknown): v is IdCardTemplate => typeof v === 'string' && (ID_CARD_TEMPLATES as readonly string[]).includes(v);

// CR80, the bank-card size: 85.6 x 54 mm. Three designs lie flat, two stand upright (for a lanyard clip).
export const CARD_MM = { long: 85.6, short: 54 } as const;
export const ORIENTATION: Record<IdCardTemplate, 'landscape' | 'portrait'> = { classic: 'landscape', band: 'landscape', minimal: 'landscape', lanyard: 'portrait', heritage: 'portrait' };
export function cardSizeMm(t: IdCardTemplate): { width: number; height: number } {
  return ORIENTATION[t] === 'landscape' ? { width: CARD_MM.long, height: CARD_MM.short } : { width: CARD_MM.short, height: CARD_MM.long };
}
// How many cards fit on one A4 sheet (210 x 297 mm, 10 mm margins, 4 mm between cards) for a class print.
export function cardsPerA4(t: IdCardTemplate): { columns: number; rows: number } {
  const { width, height } = cardSizeMm(t);
  const fit = (avail: number, size: number) => Math.floor((avail + 4) / (size + 4));
  return { columns: fit(190, width), rows: fit(277, height) };
}

export type IdCardStudentRow = {
  student_id: string;
  name: string;
  admission_no: string | null;
  roll_no: string | null;
  dob: string | null; // yyyy-mm-dd
  class_name: string | null;
  grade: string | null;
  section: string | null;
  blood_group?: string | null;
  guardian_phone: string | null;
};

export type IdCardStudent = {
  studentId: string;
  name: string;
  initials: string;
  classLabel: string | null;
  rollNo: string | null;
  admissionNo: string | null;
  dob: string | null; // yyyy-mm-dd
  bloodGroup: string | null;
  guardianPhone: string | null; // the back of the card only
  photoUrl: string | null;
};

export type IdCardSchool = {
  name: string;
  logoUrl: string | null;
  signatureSrc: string | null; // the principal's signature, a PNG data address
  sessionLabel: string | null; // such as 2026-27
  validTill: string | null; // yyyy-mm-dd, the session's last day
};

const clean = (v: string | null | undefined): string | null => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s : null;
};

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '';
  return (first + last).toUpperCase();
}

// "8-A" from the class's own grade and section when both are kept, else the class's name as the school wrote it.
export function classLabelOf(row: Pick<IdCardStudentRow, 'class_name' | 'grade' | 'section'>): string | null {
  const grade = clean(row.grade);
  const section = clean(row.section);
  if (grade && section) return `${grade}-${section}`;
  return clean(row.class_name) ?? grade;
}

const BLOOD = /^(A|B|AB|O)[+-]$/i;

export function toIdCardStudent(row: IdCardStudentRow, photoUrl: string | null): IdCardStudent {
  const blood = clean(row.blood_group ?? null);
  return {
    studentId: row.student_id,
    name: row.name.trim(),
    initials: initialsOf(row.name),
    classLabel: classLabelOf(row),
    rollNo: clean(row.roll_no),
    admissionNo: clean(row.admission_no),
    dob: clean(row.dob) && /^\d{4}-\d{2}-\d{2}$/.test(row.dob!.trim()) ? row.dob!.trim() : null,
    bloodGroup: blood && BLOOD.test(blood) ? blood.toUpperCase() : null,
    guardianPhone: clean(row.guardian_phone),
    photoUrl,
  };
}

// 14 Mar 2014, in the page's language; the day is the calendar day as stored, never moved by a time zone.
export function cardDate(iso: string | null, lang: 'en' | 'hi'): string | null {
  if (!iso) return null;
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }).format(d);
}
