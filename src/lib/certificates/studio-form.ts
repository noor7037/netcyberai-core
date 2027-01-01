import { toIsoDate } from './bulk';
import { missingRequired, type CertDef, type CertDoc, type CertField, type CertType, type CertValues } from './definitions';
import { PURPOSES, marksProblems, salaryFigures, toNumber } from './sheet/data';

// Which boxes each document asks for first. Everything else a document can hold waits under "More details", so a
// clerk fills what the document makes no sense without, and nothing more.

export const ASK: Record<CertType, string[]> = {
  transfer: ['studentName', 'admissionNo', 'fatherName', 'dob', 'admissionDate', 'lastClass', 'outcome', 'reason'],
  bonafide: ['studentName', 'relation', 'parentName', 'className', 'admissionNo', 'purpose'],
  study: ['studentName', 'relation', 'parentName', 'className', 'admissionNo', 'purpose'],
  birth: ['studentName', 'parentName', 'motherName', 'dob', 'admissionNo', 'proof'],
  salary: ['employeeName', 'post', 'month'],
  character: ['studentName', 'parentName', 'className', 'period', 'conduct'],
  marksheet: ['examName', 'className', 'studentName', 'rollNo'],
  'fee-receipt': ['studentName', 'className', 'mode', 'transactionId'],
  achievement: ['kind', 'recipientName', 'award', 'event'],
};
// The CBSE-style transfer certificate prints more lines, so it asks a little more.
const ASK_CBSE = ['studentName', 'admissionNo', 'fatherName', 'motherName', 'dob', 'category', 'admissionDate', 'admissionClass', 'lastClass', 'outcome', 'daysPresent', 'conduct', 'reason'];

// Set by the tool itself and shown in one line, with the boxes under More details: the number and the date.
export const AUTO = ['number', 'issueDate', 'paymentDate', 'year'];

export function askIds(type: CertType, layout: string, v: CertValues): string[] {
  const ids = type === 'transfer' && layout === 'cbse' ? ASK_CBSE : ASK[type];
  return ids.filter((id) => id !== 'transactionId' || !['', 'Cash'].includes(v.mode ?? ''));
}

export function splitFields(def: CertDef, layout: string, v: CertValues): { ask: CertField[]; more: CertField[] } {
  const ids = askIds(def.type, layout, v);
  const school = new Set(['signName', 'signTitle']);
  const ask = ids.map((id) => def.fields.find((f) => f.id === id)).filter((f): f is CertField => Boolean(f));
  return { ask, more: def.fields.filter((f) => !ids.includes(f.id) && !f.appOnly && !school.has(f.id) && f.id !== 'transactionId') };
}

// Ready answers, one tap each; the box still takes anything else.
export const SUGGEST: Record<string, readonly string[]> = {
  purpose: PURPOSES,
  reason: ['Parent’s request', 'Family moving to another city', 'Completed the last class here'],
  examName: ['Half-Yearly Examination', 'Annual Examination', 'Periodic Test 1'],
  proof: ['Birth certificate', 'Hospital record', 'Transfer certificate of the last school', 'Parent’s declaration'],
  award: ['First Prize', 'Second Prize', 'Third Prize'],
};

const PREFIX: Record<CertType, string> = { transfer: 'TC', bonafide: 'BC', character: 'CC', study: 'SC', birth: 'DOB', salary: '', marksheet: '', 'fee-receipt': 'FR', achievement: 'AC' };
// The number a new school starts at: "TC/2027/001".
export const firstNumber = (type: CertType, today: string): string => (PREFIX[type] ? `${PREFIX[type]}/${today.slice(0, 4)}/001` : '');

export const AREAS = ['Work education', 'Art education', 'Health and physical education', 'Discipline'];
export const SUBJECTS = ['English', 'Hindi', 'Mathematics', 'Science', 'Social Science'];

// What stops a document from being made, by box, in the order the boxes appear. "school" and "rows" point at the
// school details and the table.
export function problemsOf(doc: CertDoc): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  const v = (id: string) => (doc.values[id] ?? '').trim();
  const missing = new Set(missingRequired(doc));
  if (!v('schoolName')) out.push({ id: 'school', text: 'Add your school’s name once. Every tool will use it.' });
  for (const f of doc.def.fields) {
    if (missing.has(f.label)) out.push({ id: f.id, text: `Fill in: ${f.label.toLowerCase()}.` });
    else if (f.kind === 'date' && v(f.id) && !toIsoDate(v(f.id))) out.push({ id: f.id, text: 'Write the date as DD/MM/YYYY.' });
    else if (f.kind === 'number' && v(f.id) && !Number.isFinite(Number(v(f.id).replace(/,/g, '')))) out.push({ id: f.id, text: 'Write a number.' });
  }
  for (const t of doc.def.tables ?? []) {
    if (t.optional) continue;
    if (missing.has(t.label)) out.push({ id: 'rows', text: `Fill in: ${t.label.toLowerCase()}.` });
  }
  if (doc.def.type === 'marksheet') {
    for (const text of marksProblems(doc.rows)) out.push({ id: 'rows', text });
    const empty = (doc.rows.subjects ?? []).filter((r) => (r.subject ?? '').trim() && !(r.theory ?? '').trim() && !(r.practical ?? '').trim()).map((r) => r.subject);
    if (empty.length && !out.some((p) => p.id === 'rows')) out.push({ id: 'rows', text: `No marks yet for ${empty.join(', ')}. Write AB for absent, or remove the subject.` });
  }
  if (doc.def.type === 'salary' && !out.some((p) => p.id === 'rows')) {
    const f = salaryFigures(doc.rows);
    const bad = [...(doc.rows.earnings ?? []).map((r) => r.earningAmount), ...(doc.rows.deductions ?? []).map((r) => r.deductionAmount)].some((x) => (x ?? '').trim() && !(toNumber(x) >= 0));
    if (bad) out.push({ id: 'rows', text: 'Write each amount as a number.' });
    else if (!(f.gross > 0)) out.push({ id: 'rows', text: 'Type the earnings.' });
    else if (f.net < 0) out.push({ id: 'rows', text: 'The deductions are more than the earnings.' });
  }
  if (doc.def.type === 'fee-receipt' && !missing.has('Fee heads') && !(doc.rows.heads ?? []).some((r) => Number((r.amount ?? '').replace(/,/g, '')) > 0)) out.push({ id: 'rows', text: 'Type the amount.' });
  return out;
}

// ---- typing less: one pasted row, or one sentence -------------------------------------

const DATE = /\b(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}-\d{2}-\d{2})\b/;
const title = (s: string) => s.trim().replace(/\s+/g, ' ').replace(/^(and|of)\s+/i, '').replace(/[,;.\s]+$/, '');

// Reads what an office types or pastes for one student: "Aarav Mehta son of Rajesh and Pooja, adm 117, DOB
// 23/4/2012, joined class 1 on 2/4/2018, left class 8, passed". Only what is plainly there is returned; the clerk
// sees every box it filled. Rules on the device, no service.
export function readSentence(text: string, type: CertType): CertValues {
  const t = text.replace(/\s+/g, ' ').trim();
  const out: CertValues = {};
  const take = (re: RegExp) => t.match(re)?.slice(1).find(Boolean)?.trim() ?? '';
  const person = type === 'achievement' ? 'recipientName' : type === 'salary' ? 'employeeName' : 'studentName';
  const name = title(t.match(/^([\p{L}\p{M}.' ]{2,60}?)(?=\s+(?:son|daughter|ward|s\/o|d\/o|of class|class|adm|roll|dob|born)\b|[,;]|$)/iu)?.[1] ?? '');
  if (name && !DATE.test(name)) out[person] = name;
  const rel = t.match(/\b(son|daughter|ward|s\/o|d\/o)\b(?:\s+of)?\s+([\p{L}\p{M}.' ]{2,80}?)(?=[,;]|\s+(?:adm|class|roll|dob|born)\b|$)/iu);
  if (rel) {
    const [father, mother] = rel[2].split(/\s+(?:and|&)\s+/i).map(title);
    const word = rel[1].toLowerCase();
    if (type === 'transfer') {
      if (father) out.fatherName = father;
      if (mother) out.motherName = mother;
    } else if (father) out.parentName = father;
    if (type === 'birth' && mother) out.motherName = mother;
    if (type === 'bonafide' || type === 'study' || type === 'birth') out.relation = word === 's/o' ? 'son' : word === 'd/o' ? 'daughter' : word;
  }
  const adm = take(/\badm(?:ission)?\.?\s*(?:no|number)?\.?\s*[:#]?\s*([A-Za-z0-9/-]*\d[A-Za-z0-9/-]*)/i);
  if (adm) out.admissionNo = adm;
  const roll = take(/\broll\.?\s*(?:no|number)?\.?\s*[:#]?\s*(\d+)/i);
  if (roll && type === 'marksheet') out.rollNo = roll;
  const dob = take(/\b(?:dob|d\.o\.b\.?|born(?: on)?|date of birth)\s*[:-]?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}-\d{2}-\d{2})/i);
  if (toIsoDate(dob)) out.dob = toIsoDate(dob) as string;
  const cls = '((?:class\\s+)?(?:\\d{1,2}(?:\\s?[A-Z]\\b)?|[IVX]+|nursery|lkg|ukg))';
  if (type === 'transfer') {
    const joined = t.match(new RegExp(`\\b(?:joined|admitted)\\b(?: in| to)?\\s*${cls}?`, 'i'));
    if (joined?.[1]) out.admissionClass = title(joined[1]);
    const jd = toIsoDate(t.match(/\b(?:joined|admitted)\b[^,;]*?(\d{1,2}[-/.]\d{1,2}[-/.]\d{4})/i)?.[1] ?? '');
    if (jd) out.admissionDate = jd;
    const left = t.match(new RegExp(`\\b(?:left|leaving|last)\\b(?: from| in)?\\s*${cls}`, 'i'));
    if (left?.[1]) out.lastClass = title(left[1]);
    if (/\b(not promoted|failed)\b/i.test(t)) out.outcome = 'Not promoted';
    else if (/\bpassed\b|\bpromoted\b/i.test(t)) out.outcome = 'Passed and promoted';
  } else {
    const c = take(new RegExp(`\\bclass\\s+(\\d{1,2}(?:\\s?[A-Z]\\b)?|[IVX]+|nursery|lkg|ukg)`, 'i'));
    if (c) out.className = c;
  }
  const purpose = t.match(/\b(to open [^,;.]+|for (?:a|an) [^,;.]+|for [^,;.]*(?:scholarship|concession|admission)[^,;.]*)/i)?.[1];
  if (purpose && (type === 'bonafide' || type === 'study')) out.purpose = purpose;
  return out;
}

// Cells copied from Excel arrive separated by tabs, a row to a line. Null when the text is not a table.
export function readCells(text: string): string[][] | null {
  if (!text.includes('\t')) return null;
  return text.replace(/\r/g, '').split('\n').filter((l) => l.trim()).map((l) => l.split('\t').map((c) => c.trim()));
}
