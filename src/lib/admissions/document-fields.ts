import { hasAadhaarNumber, hideAadhaarNumbers } from '@/lib/privacy/aadhaar';

// Admission autofill (C566): the fields read from a photo of a child's document (a birth certificate, a previous
// school's TC or report card, a parent's ID), cleaned the same way whether the AI gateway read the photo or the
// capture OCR (tesseract) did. Pure, with no server import: the route cleans the answer, and the admission form uses
// the same functions to fill only the fields the office left EMPTY. Nothing here stores anything.
//
// THE AADHAAR RULE (docs/28 section 3 rule 1): an Aadhaar number is never returned, stored or logged. Every value is
// stripped of any twelve-digit, Aadhaar-like number here, on the server, whatever the reader was told; a value that is
// left with nothing is dropped. `aadhaarStripped` says something was taken out, so the form can say "Aadhaar number
// not copied".

export const DOCUMENT_KINDS = ['birth_certificate', 'transfer_certificate', 'report_card', 'aadhaar_card', 'parent_id', 'other'] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export type ScanGender = 'male' | 'female' | 'transgender';
export type DocumentFields = {
  child_name: string | null;
  dob: string | null; // ISO yyyy-mm-dd
  gender: ScanGender | null;
  father_name: string | null;
  mother_name: string | null;
  guardian_name: string | null;
  address: string | null;
  previous_school: string | null;
  last_class: string | null;
  phones: string[]; // ten-digit Indian mobile numbers, at most two
};
export const TEXT_FIELDS = ['child_name', 'father_name', 'mother_name', 'guardian_name', 'address', 'previous_school', 'last_class'] as const;
type TextField = (typeof TEXT_FIELDS)[number];

// The enquiry's own limits (src/lib/free-tools/admissions-tracker.ts: 60 for a name), and short bounds for the rest.
const MAX: Record<TextField, number> = { child_name: 60, father_name: 60, mother_name: 60, guardian_name: 60, address: 200, previous_school: 120, last_class: 40 };

export const EMPTY_FIELDS: DocumentFields = { child_name: null, dob: null, gender: null, father_name: null, mother_name: null, guardian_name: null, address: null, previous_school: null, last_class: null, phones: [] };

export type ReadFields = { fields: DocumentFields; document: DocumentKind; aadhaarStripped: boolean };

// Any twelve digits in a row, or three groups of four on one line: Aadhaar-LIKE, looser than the one rule on purpose
// (a misread check digit still looks like a card's number). hasAadhaarNumber's own cases are taken out first.
const AADHAAR_LIKE = /(?<![0-9])[0-9]{4}[ \t  \-‐-―−]?[0-9]{4}[ \t  \-‐-―−]?[0-9]{4}(?![0-9])|[0-9]{12,}/g;
const DEVANAGARI = '०१२३४५६७८९';
const asciiDigits = (s: string) => s.replace(/[०-९]/g, (d) => String(DEVANAGARI.indexOf(d)));

export function stripAadhaar(value: string): { value: string; stripped: boolean } {
  const ascii = asciiDigits(value);
  const out = hideAadhaarNumbers(ascii, '').replace(AADHAAR_LIKE, '');
  return { value: out, stripped: out !== ascii || hasAadhaarNumber(out) };
}

// Words only: no control characters, one space between words, trimmed of stray punctuation at the ends.
const tidy = (s: string) =>
  s
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.:;\-–—|/]+|[\s,;:\-–—|/]+$/g, '')
    .trim();

const NO_VALUE = /^(null|none|n\/?a|nil|not (given|known|available|readable)|unknown|-+)$/i;

// One text field: a string, without an Aadhaar-like number, within its length, with a letter in it (a name of only
// digits is a misread). null when nothing is left.
function cleanText(raw: unknown, field: TextField, flag: { stripped: boolean }): string | null {
  if (typeof raw !== 'string') return null;
  const { value, stripped } = stripAadhaar(raw);
  if (stripped) flag.stripped = true;
  const v = tidy(value);
  if (!v || NO_VALUE.test(v) || !/\p{L}/u.test(v)) return null;
  if (field !== 'address' && field !== 'last_class' && field !== 'previous_school' && /[0-9]{3,}/.test(v)) return null;
  const cut = v.length > MAX[field] ? tidy(v.slice(0, MAX[field])) : v;
  return hasAadhaarNumber(cut) ? null : cut || null;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const iso = (y: number, m: number, d: number) => {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

// A date of birth as India prints it (day first: 05/09/2016, 5-9-2016, 05.09.2016, 5 Sep 2016, 5 September, 2016)
// or already ISO (2016-09-05), as ISO; null for anything else, a date that does not exist, before 1990 or after `today`.
export function readDob(raw: unknown, today: string): string | null {
  if (typeof raw !== 'string') return null;
  const s = asciiDigits(raw).trim().toLowerCase();
  let out: string | null = null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) out = iso(+m[1], +m[2], +m[3]);
  else if ((m = s.match(/(?<!\d)(\d{1,2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{4})(?!\d)/))) out = iso(+m[3], +m[2], +m[1]);
  else if ((m = s.match(/(?<!\d)(\d{1,2})(?:st|nd|rd|th)?[\s\-./,]*([a-z]{3,9})[\s\-./,]*(\d{4})(?!\d)/))) {
    const month = MONTHS.indexOf(m[2].slice(0, 3));
    out = month >= 0 ? iso(+m[3], month + 1, +m[1]) : null;
  }
  if (!out || out < '1990-01-01' || out > today) return null;
  return out;
}

const MALE = /^(m|male|boy|son|पुरुष|लड़का|बालक|पुत्र)$/i;
const FEMALE = /^(f|female|girl|daughter|महिला|स्त्री|लड़की|बालिका|पुत्री)$/i;
const TRANS = /^(t|transgender|third gender|ट्रांसजेंडर|उभयलिंगी)$/i;
// Aadhaar's own set: one of the three, else nothing.
export function readGender(raw: unknown): ScanGender | null {
  if (typeof raw !== 'string') return null;
  const parts = raw.split('/').map((p) => p.trim().replace(/[.]/g, ''));
  for (const p of parts) {
    if (MALE.test(p)) return 'male';
    if (FEMALE.test(p)) return 'female';
    if (TRANS.test(p)) return 'transgender';
  }
  return null;
}

// A phone printed on the document, as a ten-digit Indian mobile: 98123 45678, +91 98123-45678 or 098123 45678. A bare
// twelve-digit run ("919812345678") is not read as a phone: it could be an Aadhaar number.
export function readPhone(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 24) return null;
  const s = asciiDigits(raw).trim();
  if (!/^[+0-9][0-9 \-()]*$/.test(s)) return null;
  const digits = s.replace(/[^0-9]/g, '');
  let ten: string | null = null;
  if (digits.length === 10) ten = digits;
  else if (digits.length === 11 && digits.startsWith('0')) ten = digits.slice(1);
  else if (digits.length === 12 && s.startsWith('+91')) ten = digits.slice(2);
  return ten && /^[6-9][0-9]{9}$/.test(ten) ? ten : null;
}

const isKind = (v: unknown): v is DocumentKind => typeof v === 'string' && (DOCUMENT_KINDS as readonly string[]).includes(v);

// Any object of fields (the model's JSON, or the OCR's labelled lines) -> the cleaned fields. Keys outside the schema
// are dropped; a value that is not a string is nothing.
export function cleanFields(raw: Record<string, unknown>, today: string): ReadFields {
  const flag = { stripped: false };
  const fields: DocumentFields = { ...EMPTY_FIELDS, phones: [] };
  for (const f of TEXT_FIELDS) fields[f] = cleanText(raw[f], f, flag);
  // The date and the phones are read from what is left once any Aadhaar-like number is out.
  const dobRaw = typeof raw.dob === 'string' ? stripAadhaar(raw.dob) : null;
  if (dobRaw?.stripped) flag.stripped = true;
  fields.dob = dobRaw ? readDob(dobRaw.value, today) : null;
  fields.gender = readGender(raw.gender);
  const phones = Array.isArray(raw.phones) ? raw.phones : typeof raw.phones === 'string' ? [raw.phones] : [];
  for (const p of phones.slice(0, 4)) {
    if (typeof p !== 'string') continue;
    if (stripAadhaar(p).stripped && !readPhone(p)) {
      flag.stripped = true;
      continue;
    }
    const phone = readPhone(p);
    if (phone && !fields.phones.includes(phone) && fields.phones.length < 2) fields.phones.push(phone);
  }
  const document = isKind(raw.document) ? raw.document : 'other';
  return { fields, document, aadhaarStripped: flag.stripped };
}

// The model's answer: ONE JSON object (a fenced block or text around it is tolerated). null when it is not one.
export function parseDocumentAnswer(text: string, today: string): ReadFields | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start || text.slice(0, start).includes("[")) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return cleanFields(raw as Record<string, unknown>, today);
}

// ---- The capture OCR's text (the fallback when no AI reads the photo) --------------------------------------------
//
// tesseract reads English only, so this finds labelled lines ("Name of the child: …", "Date of Birth: …", "Father's
// Name: …") and nothing else: an unlabelled guess would be worse than an empty field.
const LABELS: [keyof DocumentFields | 'phone', RegExp][] = [
  ['father_name', /\b(?:father'?s?\s*name|name\s+of\s+(?:the\s+)?father|father|s\/o|d\/o)\b\s*[:\-–]?\s*(.+)$/i],
  ['mother_name', /\b(?:mother'?s?\s*name|name\s+of\s+(?:the\s+)?mother|mother)\b\s*[:\-–]?\s*(.+)$/i],
  ['guardian_name', /\b(?:guardian'?s?\s*name|name\s+of\s+(?:the\s+)?guardian|guardian)\b\s*[:\-–]?\s*(.+)$/i],
  ['dob', /\b(?:date\s+of\s+birth|d\.?\s?o\.?\s?b\.?|birth\s*date|year\s+of\s+birth)\b\s*[:\-–]?\s*(.+)$/i],
  ['gender', /\b(?:gender|sex)\b\s*[:\-–]?\s*(.+)$/i],
  ['address', /\b(?:permanent\s+address|residential\s+address|address)\b\s*[:\-–]?\s*(.+)$/i],
  ['previous_school', /\b(?:name\s+of\s+(?:the\s+)?school|school\s+last\s+attended|previous\s+school|last\s+school)\b\s*[:\-–]?\s*(.+)$/i],
  ['last_class', /\b(?:class\s+(?:last\s+)?(?:attended|studied)|class\s+in\s+which\s+(?:the\s+pupil\s+)?last\s+studied|last\s+class|class)\b\s*[:\-–]?\s*(.+)$/i],
  ['phone', /\b(?:mobile|phone|contact|mob\.?|tel\.?)\b(?:\s*(?:no\.?|number))?\s*[:\-–]?\s*(.+)$/i],
  ['child_name', /\b(?:name\s+of\s+(?:the\s+)?(?:child|student|pupil|candidate)|(?:child|student|pupil)'?s?\s+name|name)\b\s*[:\-–]?\s*(.+)$/i],
];
const PHONE_IN = /(?:\+91[\s-]?|0)?[6-9][0-9]{4}[\s-]?[0-9]{5}(?![0-9])/g;

export function fieldsFromOcrText(text: string, today: string): ReadFields {
  const raw: Record<string, unknown> = { phones: [] as string[] };
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    for (const [key, re] of LABELS) {
      const m = line.match(re);
      if (!m) continue;
      if (key === 'phone') {
        (raw.phones as string[]).push(...(m[1].match(PHONE_IN) ?? []));
      } else if (raw[key] === undefined) {
        raw[key] = m[1];
      }
      break;
    }
    // An Aadhaar card prints the gender alone on its line ("पुरुष / MALE").
    if (raw.gender === undefined && /^[^:]{0,20}\b(male|female)\b\s*$/i.test(line)) raw.gender = line.match(/\b(male|female)\b/i)![1];
  }
  return cleanFields(raw, today);
}

// ---- Filling the form: only what the office left empty --------------------------------------------------------------

// The proposed values for a form, by the form's own keys; the fields filled are those that were empty (only spaces
// count as empty) and have a value. The form is never sent by this: the office reads, corrects and presses the button.
export function fillEmpty<F extends Record<string, string>>(form: F, proposed: Partial<Record<keyof F, string | null>>): { next: F; filled: (keyof F)[] } {
  const next = { ...form };
  const filled: (keyof F)[] = [];
  for (const key of Object.keys(proposed) as (keyof F)[]) {
    const value = proposed[key];
    if (typeof value !== 'string' || !value.trim()) continue;
    if (typeof next[key] !== 'string' || (next[key] as string).trim() !== '') continue;
    next[key] = value as F[keyof F];
    filled.push(key);
  }
  return { next, filled };
}

const dmy = (isoDate: string) => isoDate.split('-').reverse().join('-');

// What the new-enquiry form takes from a document: the child's name, the parent (the father's name, else the guardian's,
// else the mother's), the first phone, and a note of the rest (the enquiry has no place of its own for them; the office
// keeps them in "What was said"). `label` gives the note's words in the office's language.
export type NoteLabel = 'dob' | 'gender' | 'father' | 'mother' | 'guardian' | 'phone' | 'previous_school' | 'last_class' | 'address';
export function enquiryProposal(f: DocumentFields, label: (k: NoteLabel) => string, genderWord: (g: ScanGender) => string): { childName: string | null; guardianName: string | null; phone: string | null; note: string | null } {
  const parent = f.father_name ?? f.guardian_name ?? f.mother_name;
  const lines: string[] = [];
  if (f.dob) lines.push(`${label('dob')}: ${dmy(f.dob)}`);
  if (f.gender) lines.push(`${label('gender')}: ${genderWord(f.gender)}`);
  if (f.father_name && f.father_name !== parent) lines.push(`${label('father')}: ${f.father_name}`);
  if (f.mother_name && f.mother_name !== parent) lines.push(`${label('mother')}: ${f.mother_name}`);
  if (f.guardian_name && f.guardian_name !== parent) lines.push(`${label('guardian')}: ${f.guardian_name}`);
  if (f.phones[1]) lines.push(`${label('phone')}: ${f.phones[1]}`);
  if (f.previous_school) lines.push(`${label('previous_school')}: ${f.previous_school}`);
  if (f.last_class) lines.push(`${label('last_class')}: ${f.last_class}`);
  if (f.address) lines.push(`${label('address')}: ${f.address}`);
  const note = lines.join('\n').slice(0, 500);
  return { childName: f.child_name, guardianName: parent, phone: f.phones[0] ?? null, note: note || null };
}

// What "Admit" takes from a document: the date of birth and the gender (the student record's own fields).
export function admitProposal(f: DocumentFields): { dob: string | null; gender: string | null } {
  return { dob: f.dob, gender: f.gender };
}

export const fieldCount = (f: DocumentFields) => TEXT_FIELDS.filter((k) => f[k] !== null).length + (f.dob ? 1 : 0) + (f.gender ? 1 : 0) + f.phones.length;
