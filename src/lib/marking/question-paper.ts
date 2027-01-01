import { MAX_QUESTIONS, OPTION_KEYS, OPTION_TEXT_MAX, OPTIONS_MAX, OPTIONS_MIN, QUESTION_KINDS, SECTION_PATTERN, type MarkingLanguage, type OptionKey, type QuestionKind } from '@/lib/contracts/marking';
import type { PaperCarry } from '@/lib/ai/prompts/exams.read_question_paper/v1';
import { jsonObjectIn } from './parse';
import { GROUP_PATTERN, LABEL_PATTERN, type QuestionForm } from './question-form';

// A photographed question paper as the questions form of "Check copies" (C684). Three steps, all pure and safe in the
// browser: the AI's answer for one page read as data (parsePaperPage), the pages joined into one list (joinPages), and
// the list as the form's rows (paperForms). A field that is not what the prompt asked for is dropped, and marks that
// were not read stay empty for the teacher: nothing here fills a gap with a guess. The server and the database check
// the questions again when the teacher saves them (setup.ts).

const TEXT_MAX = 4000;
const ANSWER_MAX = 8000;
const PAGE_ENTRIES_MAX = 80;

export type PaperEntry = {
  label: string;
  section: string | null;
  text: string;
  marks: number | null; // null: not read, for the teacher to fill
  kind: QuestionKind;
  options: string[];
  choice: string | null; // the page's own letter for a group to choose from
  answer: string | null; // only when it was on the page
};
export type PaperPage = {
  page: 'questions' | 'answers' | 'other';
  language: MarkingLanguage;
  totalMarks: number | null;
  continues: string | null;
  marksEach: number | null;
  questions: PaperEntry[];
  choices: Record<string, number>;
};
export type PaperRead = { questions: PaperEntry[]; choices: Record<string, number>; totalMarks: number | null; language: MarkingLanguage };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function words(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return Array.from(v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim()).slice(0, max).join('').trim();
}
// A number above 0 to one decimal place, as a number or as the digits of one.
function marksOf(v: unknown, max: number): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d{1,4}(\.\d)?$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (!Number.isFinite(n) || n <= 0 || n > max || Math.abs(Math.round(n * 10) - n * 10) > 1e-6) return null;
  return Math.round(n * 10) / 10;
}

// The letters Hindi papers number their parts with, in order; a question's number here is digits and Latin letters.
const HINDI_PARTS = ['क', 'ख', 'ग', 'घ', 'ङ', 'च', 'छ', 'ज', 'झ', 'ञ'];

// "Q. 3 (a)" → "3(a)", "प्र० १." → "1", "(b)" → "b"; '' when nothing of a number is left.
export function cleanLabel(raw: unknown): string {
  let s = typeof raw === 'number' && Number.isInteger(raw) ? String(raw) : typeof raw === 'string' ? raw : '';
  s = s.normalize('NFKC').replace(/^\s*(question|ques|que|प्रश्न|प्र|q)\s*(no|संख्या|सं)?\s*[.०॰:]*\s*(?=[\d०-९(])/i, '');
  s = s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
  s = Array.from(s).map((c) => (HINDI_PARTS.includes(c) ? String.fromCharCode(97 + HINDI_PARTS.indexOf(c)) : c)).join('');
  s = s.replace(/[[{]/g, '(').replace(/[\]}]/g, ')').replace(/[^0-9A-Za-z().-]/g, '');
  s = s.replace(/^\(([0-9A-Za-z]+)\)/, (_, n: string) => n).replace(/^[^0-9A-Za-z]+/, '').replace(/[.-]+$/, '');
  // A bracket closed but never opened ("1)", "3a)") is only the paper's way of ending a number.
  if (!s.includes('(')) s = s.replace(/\)/g, '');
  s = s.slice(0, 12);
  return LABEL_PATTERN.test(s) ? s : '';
}

function entryOf(raw: unknown): PaperEntry | null {
  if (!isObj(raw)) return null;
  const label = cleanLabel(raw.label);
  let text = words(raw.text, TEXT_MAX);
  const answer = words(raw.answer, ANSWER_MAX) || null;
  if (!text && !(label && answer)) return null;
  const section = words(raw.section, 20).replace(/^section\s*/i, '').toUpperCase();
  const choice = words(raw.choice, 2).toUpperCase();
  let options = (Array.isArray(raw.options) ? raw.options : []).map((o) => words(isObj(o) ? o.text : o, OPTION_TEXT_MAX)).filter(Boolean);
  let kind: QuestionKind = (QUESTION_KINDS as readonly unknown[]).includes(raw.kind) ? (raw.kind as QuestionKind) : 'short';
  // More or fewer options than a question here may have stay with it, as words.
  if (options.length && (options.length < OPTIONS_MIN || options.length > OPTIONS_MAX)) {
    text = words(`${text}\n${options.join(' / ')}`, TEXT_MAX);
    options = [];
  }
  if (options.length) kind = 'objective';
  return { label, section: SECTION_PATTERN.test(section) ? section : null, text, marks: marksOf(raw.marks, 100), kind, options, choice: GROUP_PATTERN.test(choice) ? choice : null, answer };
}

// The AI's answer for one page; null when it is not the JSON asked for.
export function parsePaperPage(text: string): PaperPage | null {
  const root = jsonObjectIn(text, 'questions');
  if (!root || !Array.isArray(root.questions)) return null;
  const choices: Record<string, number> = {};
  for (const c of Array.isArray(root.choices) ? root.choices.slice(0, 26) : []) {
    if (!isObj(c)) continue;
    const g = words(c.group, 2).toUpperCase();
    if (GROUP_PATTERN.test(g) && typeof c.answer === 'number' && Number.isInteger(c.answer) && c.answer >= 1 && c.answer <= MAX_QUESTIONS) choices[g] = c.answer;
  }
  const page = root.page === 'answers' || root.page === 'other' ? root.page : 'questions';
  return {
    page,
    language: root.language === 'hi' || root.language === 'mixed' ? root.language : 'en',
    totalMarks: marksOf(root.totalMarks, 1000),
    continues: words(root.continues, TEXT_MAX) || null,
    marksEach: marksOf(root.marksEach, 100),
    questions: root.questions.slice(0, PAGE_ENTRIES_MAX).map(entryOf).filter((q): q is PaperEntry => q !== null),
    choices,
  };
}

// What the next page's reading is told of this one.
export function carryAfter(page: PaperPage, before: PaperCarry | null): PaperCarry | null {
  if (page.page !== 'questions' || !page.questions.length) return before;
  const last = page.questions[page.questions.length - 1];
  return { section: last.section ?? before?.section ?? null, marksEach: page.marksEach, lastLabel: last.label || null };
}
// The same, as a request sent it: only what the prompt may be told.
export function cleanCarry(raw: unknown): PaperCarry | null {
  if (!isObj(raw)) return null;
  const section = typeof raw.section === 'string' && SECTION_PATTERN.test(raw.section) ? raw.section : null;
  const marksEach = marksOf(raw.marksEach, 100);
  const lastLabel = typeof raw.lastLabel === 'string' && LABEL_PATTERN.test(raw.lastLabel) ? raw.lastLabel : null;
  return section || marksEach !== null || lastLabel ? { section, marksEach, lastLabel } : null;
}

const groupName = (i: number): string | null => (i < 26 ? String.fromCharCode(65 + i) : null);
const same = (a: string, b: string) => a.replace(/\s+/g, ' ').toLowerCase() === b.replace(/\s+/g, ' ').toLowerCase();

// The pages, in order, as one paper: a question that runs onto the next page is one question; a page photographed
// twice adds nothing; the groups to choose from get letters of their own; two questions with one number are told
// apart (by "OR" inside a choice, by their section otherwise); and an answer key fills the answers.
export function joinPages(pages: readonly PaperPage[]): PaperRead {
  const questions: PaperEntry[] = [];
  const choices: Record<string, number> = {};
  const languages = new Set<MarkingLanguage>();
  let read: PaperEntry[] = []; // what the pages before this one held, as read
  let groups = 0;
  const find = (label: string) => questions.find((q) => q.label.toLowerCase() === label.toLowerCase());
  const answered = (e: PaperEntry) => {
    const q = (e.section ? find(`${e.section}-${e.label}`) : undefined) ?? find(e.label);
    if (q && !q.answer) q.answer = e.answer;
  };
  for (const page of pages) {
    if (page.page !== 'questions') continue;
    // A page photographed twice, or two photos that overlap: a question the pages before already held, as it was read.
    // The same number and words in another section, or on the same page, are another question.
    const again = (e: PaperEntry) => read.some((r) => r.label.toLowerCase() === e.label.toLowerCase() && same(r.text, e.text) && (!r.section || !e.section || r.section === e.section));
    if (page.questions.length && page.questions.every(again)) continue;
    const last = questions[questions.length - 1];
    if (page.continues && last) last.text = words(`${last.text}\n${page.continues}`, TEXT_MAX);
    const letters = new Map<string, string | null>();
    let used = false;
    page.questions.forEach((e, i) => {
      if (!e.text) return;
      if (again(e)) return;
      let choice: string | null = null;
      if (e.choice) {
        if (!letters.has(e.choice)) {
          // A choice that began as the last question of the page before goes on here.
          const open = i === 0 && last?.choice && questions.filter((q) => q.choice === last.choice).length === 1 ? last.choice : null;
          const name = open ?? groupName(groups);
          if (!open) groups += 1;
          letters.set(e.choice, name);
          if (name) choices[name] = Math.max(choices[name] ?? 1, page.choices[e.choice] ?? 1);
        }
        choice = letters.get(e.choice) ?? null;
      }
      let label = e.label || nextNumber(questions);
      const twin = find(label);
      if (twin) {
        const other = choice && twin.choice === choice ? `${label}-OR` : e.section ? `${e.section}-${label}` : `${label}-2`;
        label = LABEL_PATTERN.test(other) && !find(other) ? other : nextNumber(questions);
      }
      questions.push({ ...e, label, choice });
      used = true;
    });
    if (used) languages.add(page.language);
    read = [...read, ...page.questions];
  }
  for (const page of pages) for (const e of page.questions) if (e.answer && (page.page === 'answers' || !e.text)) answered(e);
  // A group of one is no choice; a group never asks for more than it has.
  for (const g of Object.keys(choices)) {
    const members = questions.filter((q) => q.choice === g);
    if (members.length < 2) {
      for (const q of members) q.choice = null;
      delete choices[g];
    } else choices[g] = Math.min(choices[g], members.length);
  }
  return {
    questions: questions.slice(0, MAX_QUESTIONS),
    choices,
    totalMarks: pages.find((p) => p.totalMarks !== null)?.totalMarks ?? null,
    language: languages.size > 1 ? 'mixed' : ([...languages][0] ?? 'en'),
  };
}

// The number after the last one: a question whose number could not be read.
function nextNumber(questions: readonly PaperEntry[]): string {
  const top = questions.reduce((n, q) => Math.max(n, Number(/^(?:[A-Z]-)?(\d{1,4})/.exec(q.label)?.[1] ?? 0)), 0);
  return String(top + 1);
}

// The right option an answer names: "b", "(B)", "B. Mumbai", or the option's own words. Null when it names none.
export function optionNamed(answer: string, options: readonly string[]): OptionKey | null {
  const byText = options.findIndex((o) => same(o, answer));
  if (byText >= 0) return OPTION_KEYS[byText];
  const m = /^\(?\s*([a-f])\s*(?:[).:-]|$)/i.exec(answer.trim());
  const at = m ? OPTION_KEYS.indexOf(m[1].toUpperCase() as OptionKey) : -1;
  return at >= 0 && at < options.length ? OPTION_KEYS[at] : null;
}

// The paper as the form's rows, all in the paper's one written part.
export function paperForms(read: PaperRead, part: string): { forms: QuestionForm[]; counts: Record<string, string>; language: MarkingLanguage } {
  const stamp = Date.now().toString(36);
  const forms = read.questions.map((q, i): QuestionForm => {
    const options = q.options.map((text, k) => ({ key: OPTION_KEYS[k], text }));
    const right = q.kind === 'objective' && options.length && q.answer ? optionNamed(q.answer, q.options) : null;
    return {
      key: `photo-${stamp}-${i}`,
      label: q.label,
      component: part,
      maxMarks: q.marks === null ? '' : String(q.marks),
      choiceGroup: q.choice ?? '',
      unitId: '',
      kind: q.kind,
      prompt: q.text,
      answerKey: right ? `${right}: ${q.options[OPTION_KEYS.indexOf(right)]}` : (q.answer ?? ''),
      steps: [],
      options,
      correct: right ? { keys: [right] } : null,
      difficulty: null,
      section: q.section ?? '',
    };
  });
  return { forms, counts: Object.fromEntries(Object.entries(read.choices).map(([g, n]) => [g, String(n)])), language: read.language };
}

export const labelKey = (f: Pick<QuestionForm, 'label'>): string => f.label.trim().toLowerCase();
type FormsAndCounts = { forms: QuestionForm[]; counts: Record<string, string> };

// What the last reading put on the list: each of its rows as it was read, the groups' counts, and the numbers the
// teacher has taken out. By it a row the teacher changed is told from one still as read.
export type ReadSoFar = { rows: ReadonlyMap<string, QuestionForm>; counts: Readonly<Record<string, string>>; out: ReadonlySet<string> };
export const NOTHING_READ: ReadSoFar = { rows: new Map(), counts: {}, out: new Set() };

const asRead = (now: QuestionForm, read: QuestionForm): boolean => JSON.stringify({ ...now, key: '' }) === JSON.stringify({ ...read, key: '' });

// The photos read again (a page added, or one taken anew), put onto the list the teacher may have corrected. Each
// reading is of all the pages, so a row still as it was read takes the new reading, or goes with its page; a row the
// teacher changed or typed stays, and one taken out stays out. Only the choice letters of a changed row follow the
// new reading, which may have found the other half of an "OR". An empty typed row gives way.
export function addRead(now: FormsAndCounts, fresh: FormsAndCounts, before: ReadSoFar = NOTHING_READ): FormsAndCounts & { read: ReadSoFar } {
  const here = new Set(now.forms.map((f) => f.key));
  const out = new Set(before.out);
  for (const [key, row] of before.rows) if (!here.has(key)) out.add(labelKey(row));
  const mine = now.forms.filter((f) => {
    const read = before.rows.get(f.key);
    return read ? !asRead(f, read) : !!(f.prompt.trim() || f.answerKey.trim() || f.maxMarks.trim());
  });
  const rows = new Map<string, QuestionForm>();
  const placed = new Set<string>();
  const taken = new Set(mine.map(labelKey));
  const forms: QuestionForm[] = [];
  for (const f of fresh.forms) {
    const changed = mine.find((m) => !placed.has(m.key) && labelKey(before.rows.get(m.key) ?? m) === labelKey(f));
    if (changed) {
      const was = before.rows.get(changed.key);
      placed.add(changed.key);
      if (was) rows.set(changed.key, f);
      forms.push(was && was.choiceGroup === changed.choiceGroup ? { ...changed, choiceGroup: f.choiceGroup } : changed);
    } else if (!out.has(labelKey(f)) && !taken.has(labelKey(f))) {
      rows.set(f.key, f);
      forms.push(f);
    }
  }
  for (const m of mine) {
    if (placed.has(m.key)) continue;
    const was = before.rows.get(m.key);
    if (was) rows.set(m.key, was);
    forms.push(m);
  }
  const typed = Object.fromEntries(Object.entries(now.counts).filter(([g, n]) => before.counts[g] !== n));
  return { forms: forms.slice(0, MAX_QUESTIONS), counts: { ...now.counts, ...fresh.counts, ...typed }, read: { rows, counts: fresh.counts, out } };
}
