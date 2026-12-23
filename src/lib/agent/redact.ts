import { ALLOWED, ALLOWED_IDS, contextOf, type Context } from './allow';

// What the model may see of a school's data (C546). Only fields listed in allow.ts are sent. Students reach the model
// as tokens ("[S3]"), record ids as references that live for one request ("ref:2"), and every string is scrubbed of
// emails, mobile numbers and 12-digit identity numbers. The person's screen shows the names again (restoreNames).

// A second lock behind the allowlist: these never pass even if someone lists them by mistake.
export const DROP = /(phone|mobile|whatsapp|email|address|pincode|dob|birth|aadha?ar|\bpan\b|bank|account_no|accountNumber|ifsc|upi|password|token|secret|otp|photo|signature|evidence|file_?url|storage|contact|^number$|apaar|(admission|roll)_?(no|num|number|id)s?(?![a-z])|\bpen\b|(^|_)pen_?(no|num|number|id)(?![a-z])|permanent_?education|(^|_)srn(_?(no|id))?(?![a-z])|ppp_?id|family_?id|samagra|(^|_)gr_?(no|num|number)(?![a-z])|scholar_?no(?![a-z])|reg(istration)?_?(no|num|number|id)(?![a-z])|enrol+ment_?(no|num|number|id)(?![a-z_]))/i;
const STUDENT_NAME = /^(student_name|child_name|first_name|last_name|full_name|guardian_name|parent_name|father|mother|ward_name|child)$/;
const ROW_NAME = /^(name|display_name)$/;
// Under these keys a row's own name is a class, subject, exam or member of staff, not a child.
const STRUCTURAL = /^(classes|sections|subjects|exams|sessions|terms|staff|teachers|fee_heads|heads)$/;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const WHOLE_UUID = new RegExp(`^${UUID.source}$`, 'i');
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const TWELVE = /(?<!\d)\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)/g;
// Ten digits from 6-9, written together or as 5-5, 3-3-4 or 4-3-3.
const MOBILE = /(?<!\d)(\+?91[ -]?|0)?[6-9](\d{4}[ -]?\d{5}|\d{2}[ -]?\d{3}[ -]?\d{4}|\d{3}[ -]?\d{3}[ -]?\d{3})(?!\d)/g;
const MAX_ITEMS = 40;
const MAX_TEXT = 400;
const MAX_DEPTH = 8;

export type NameBook = { byName: Map<string, string>; byToken: Map<string, string>; refById: Map<string, string>; idByRef: Map<string, string> };
// A book is made afresh for each request. Names are kept with the conversation; references never are.
export const newNameBook = (): NameBook => ({ byName: new Map(), byToken: new Map(), refById: new Map(), idByRef: new Map() });

function tokenFor(book: NameBook, name: string): string {
  const known = book.byName.get(name);
  if (known) return known;
  const token = `[S${book.byName.size + 1}]`;
  book.byName.set(name, token);
  book.byToken.set(token, name);
  return token;
}

function refFor(book: NameBook, id: string): string {
  const known = book.refById.get(id);
  if (known) return known;
  const ref = `ref:${book.refById.size + 1}`;
  book.refById.set(id, ref);
  book.idByRef.set(ref, id);
  return ref;
}

// The model's references and name tokens, turned back into ids and names before the app runs anything.
export class UnknownReference extends Error {
  constructor(readonly reference: string) {
    super(`unknown reference ${reference}`);
  }
}
// Throws on a reference this request never issued, so nothing is run or saved with one. What a resolved id may touch is
// for the route and row security, as for any id. Known name tokens become names again.
export function resolveRefs<T>(value: T, book: NameBook): T {
  if (typeof value === 'string')
    return restoreNames(
      value.replace(/ref:\d+/g, (r) => {
        const id = book.idByRef.get(r);
        if (id === undefined) throw new UnknownReference(r);
        return id;
      }),
      book
    ) as T;
  if (Array.isArray(value)) return value.map((v) => resolveRefs(v, book)) as T;
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, resolveRefs(v, book)])) as T;
}
export const dropRefs = (text: string): string => text.replace(/ref:\d+/g, 'a record');

export function scrub(text: string, book: NameBook): string {
  const clean = text.replace(UUID, (id) => refFor(book, id.toLowerCase())).replace(EMAIL, '[email]').replace(TWELVE, '[id number]').replace(MOBILE, '[phone]');
  return hideKnownNames(clean, book);
}

// A route's error reaches the model only when it is a code; a sentence may carry a name the book has not seen.
export const errorForModel = (error: unknown): string =>
  typeof error === 'string' && /^[a-z0-9_.:-]{1,80}$/.test(error) ? error : 'refused (the details are not shown to the assistant)';

const snake = (k: string) => k.replace(/([a-z0-9])([A-Z])/g, (_m, a: string, b: string) => `${a}_${b}`).toLowerCase();

function project(value: unknown, book: NameBook, context: Context, key: string, depth: number): unknown {
  if (depth > MAX_DEPTH) return '…';
  if (typeof value === 'string') {
    if (context === 'student' && !key) return value.trim() ? tokenFor(book, value.trim()) : value;
    return scrub(value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}…` : value, book);
  }
  if (Array.isArray(value)) {
    // Items keep their list's key for the name rule; bare strings in a list of people are names.
    const items = value.slice(0, MAX_ITEMS).map((v) => project(v, book, context, typeof v === 'string' ? '' : key, depth + 1));
    return value.length > MAX_ITEMS ? [...items, `… and ${value.length - MAX_ITEMS} more`] : items;
  }
  if (!value || typeof value !== 'object') return value;
  const obj = value as Record<string, unknown>;
  const aPerson = Object.keys(obj).some((k) => /^(student|enquiry|parent|guardian)_id$/.test(snake(k)));
  const here: Context = aPerson && context !== 'attendance' && context !== 'fees' ? 'student' : context;
  const rawName = !aPerson && (STRUCTURAL.test(key) || context === 'staff');
  const out: Record<string, unknown> = {};
  let hidden = 0;
  for (const [k, v] of Object.entries(obj)) {
    const name = snake(k);
    if (ALLOWED_IDS[here].has(name) && !DROP.test(name)) {
      const all = Array.isArray(v) ? v : [v];
      if (all.every((x) => typeof x === 'string' && WHOLE_UUID.test(x))) {
        const refs = all.map((x) => refFor(book, (x as string).toLowerCase()));
        out[k] = Array.isArray(v) ? refs : refs[0];
        continue;
      }
      // Not a record id after all: it passes only if the field is also on the ordinary list.
    }
    if (DROP.test(k) || !ALLOWED[here].has(name)) {
      hidden++;
      continue;
    }
    if (typeof v === 'string' && v.trim() && (STUDENT_NAME.test(name) || (ROW_NAME.test(name) && !rawName))) {
      out[k] = tokenFor(book, v.trim());
      continue;
    }
    // A nested key may narrow what applies below it.
    out[k] = project(v, book, v && typeof v === 'object' ? contextOf(name, here) : here, name, depth + 1);
  }
  // The model is told something was left out, so it never reads a missing field as an empty one.
  if (hidden) out.hidden_fields = hidden;
  return out;
}

// from: the catalog module the answer came from, or the table when the value is one stored row (row = true), so a
// class's own name is not taken for a child's. A bare string or number as a whole answer is never sent.
export function redact(value: unknown, book: NameBook, from = '', row = false): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return '[not shown]';
  return project(value, book, contextOf(from), row ? snake(from) : '', 0);
}

// The agent's words, with each token turned back into the name it stands for, for the person's own screen only.
export function restoreNames(text: string, book: NameBook): string {
  return text.replace(/\[S\d+\]/g, (t) => book.byToken.get(t) ?? t);
}

// The person's own words may name a student; the model gets the token instead where the name is one already seen.
export function hideKnownNames(text: string, book: NameBook): string {
  let out = text;
  for (const [name, token] of [...book.byName.entries()].sort((a, b) => b[0].length - a[0].length)) {
    if (name.length >= 3) out = out.split(name).join(token);
  }
  return out;
}

export const bookToJson = (book: NameBook): [string, string][] => [...book.byToken.entries()];
export function bookFromJson(pairs: unknown): NameBook {
  const book = newNameBook();
  if (Array.isArray(pairs)) for (const p of pairs) if (Array.isArray(p) && typeof p[0] === 'string' && typeof p[1] === 'string') {
    book.byToken.set(p[0], p[1]);
    book.byName.set(p[1], p[0]);
  }
  return book;
}
