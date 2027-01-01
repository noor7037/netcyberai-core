import { CATALOG } from '@/lib/agent/catalog.generated';
import { catalogEntry, type Auth } from '@/lib/agent/call';
import { draftPlan, MAX_DRAFT_STEPS, readSteps } from '@/lib/agent/engine';
import { mcpDraft } from '@/lib/agent/ctx';
import { errorForModel, UnknownReference } from '@/lib/agent/redact';
import type { CatalogEntry, Step } from '@/lib/agent/types';
import { withTenantContext } from '@/lib/auth/db';
import type { SessionClaims } from '@/lib/auth/types';
import { AREA_IDS, areaOf, type AreaId } from './activity';
import { indiaToday } from './guide';
import { switches } from './oauth';
import { LIMITS, overLimit } from './rate';
import { encodeRef, forAssistant, openRefs } from './refs';
import { isTeacher, keepOwn, TEACHER_READS, TEACHER_WRITES, teacherScope, teacherStepRefusal, type TeacherScope } from './teacher';

// The staff MCP's tools (docs/45 §0, Slice 1): list, find, read and status, over the school agent's own route catalog.
// Reads: `read` takes catalog GET routes only and runs them through readSteps (as the person, in a transaction
// that is read only and always rolled back). Drafts (Slice 2) are at the end. There is no tool that approves anything.

export const MAX_READS = 5;
export const MAX_ROWS = 25;
export const BUDGET_BYTES = 24 * 1024;
const MAX_DOC = 240;

// Read routes kept from assistants in Slice 1, though the in-app agent may read them: money and salaries, files and
// downloads, identity tokens and checks, and where staff were (location). Named one by one; the pattern below is a
// second net that a test keeps every open route clear of.
export const CLOSED_TO_ASSISTANTS: ReadonlySet<string> = new Set([
  'payroll',
  'payroll/payslip',
  'payroll/runs',
  'payroll/runs/:runId',
  'payroll/runs/:runId/bank-file',
  'reports/download',
  'setup/master-sheet',
  'fees/rte/sheet',
  'students/:studentId/qr-token',
  'guardians/:parentId/students/:studentId/verification',
  'documents/certificates',
  'documents/certificates/requests',
  'exams/:examId/classes/:classId/certificates',
  'exams/:examId/classes/:classId/outputs',
  'exams/:examId/classes/:classId/report-cards/cards',
  'exams/:examId/classes/:classId/report-cards/class-report',
  'staff/presence/config',
  'staff/presence/month',
  'staff/presence/register',
  'staff/presence/today',
  // Search by typed text only (D1): see FREE_TEXT.
  'students/search',
  'search',
  'today-class', // C686: a teacher's own screen; the syllabus, homework and Pulse routes already answer the same
]);
export const CLOSED_NET = /(export|download|bank|file|upload|photo|qr|pdf|csv|sheet|payslip|password|consent|whatsapp|payroll|presence|verification|certificate)/i;

// Free-text filters are never taken from an assistant (D1): which [S…] codes match a typed "a", "ab", "abh" … would
// spell a student's name back out, and digits would spell a guardian's mobile number. Only structured filters (a class,
// a status, a date, a reference) are passed on.
export const FREE_TEXT: ReadonlySet<string> = new Set(['q', 'search']);

export const ASSISTANT_READS: readonly CatalogEntry[] = CATALOG.filter((e) => e.method === 'GET' && e.tier < 3 && !CLOSED_TO_ASSISTANTS.has(e.path) && !CLOSED_NET.test(e.path));
const BY_ID = new Map(ASSISTANT_READS.map((e) => [e.id, e]));
export const assistantRead = (route: string): CatalogEntry | null => {
  const e = catalogEntry(route);
  return e ? (BY_ID.get(e.id) ?? null) : null;
};

const describe = (e: CatalogEntry) => ({ route: e.id, module: e.module, about: e.doc.slice(0, MAX_DOC), params: e.params, query: e.query.filter((k) => !FREE_TEXT.has(k)) });

// Parts of the school a connection is limited to (C625): null means everything the role allows. A route whose area is
// not in the list is neither offered nor allowed, and neither is one that belongs to no area.
type Who = Pick<SessionClaims, 'role' | 'mcp'>;
export const AREA_REFUSAL = 'that part of the school is not open to this connection; the person can change it under AI assistants in the School app';
export const areaOpen = (route: string, claims?: Pick<SessionClaims, 'mcp'>): boolean => {
  const areas = claims?.mcp?.areas;
  if (!areas) return true;
  const a = areaOf(route);
  return a !== null && areas.includes(a);
};
const limited = (entries: readonly CatalogEntry[], claims?: Pick<SessionClaims, 'mcp'>): readonly CatalogEntry[] => (claims?.mcp?.areas ? entries.filter((e) => areaOpen(e.id, claims)) : entries);

// The reads open to this person's assistant: a teacher's, only their own (teacher.ts).
export const readsFor = (claims?: Who): readonly CatalogEntry[] =>
  limited(claims?.role === 'teacher' ? ASSISTANT_READS.filter((e) => TEACHER_READS.has(e.id)) : ASSISTANT_READS, claims);

export function listTool(module?: string, claims?: Who) {
  const reads = readsFor(claims);
  if (module) {
    const routes = reads.filter((e) => e.module === module).map(describe);
    if (routes.length) return { module, routes };
    const closed = claims?.mcp?.areas && readsFor(claims.role ? { role: claims.role } : undefined).some((e) => e.module === module);
    return { module, routes: [], note: closed ? AREA_REFUSAL : 'no such module; call list with no module to see them' };
  }
  const counts = new Map<string, number>();
  for (const e of reads) counts.set(e.module, (counts.get(e.module) ?? 0) + 1);
  return { modules: [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([m, n]) => ({ module: m, routes: n })) };
}

const STOP = new Set(['the', 'a', 'an', 'of', 'in', 'on', 'for', 'to', 'and', 'or', 'is', 'are', 'what', 'which', 'who', 'how', 'many', 'my', 'our', 'me', 'show', 'list', 'all', 'with', 'this', 'that', 'by', 'from', 'at']);
export function findTool(question: string, claims?: Who) {
  const words = [...new Set(question.toLowerCase().match(/[a-z0-9]+/g) ?? [])].filter((w) => w.length > 1 && !STOP.has(w));
  const scored = readsFor(claims).map((e) => {
    const hay = `${e.path} ${e.module} ${e.doc}`.toLowerCase();
    const inPath = `${e.path} ${e.module}`.toLowerCase();
    const score = words.reduce((s, w) => s + (inPath.includes(w) ? 3 : 0) + (hay.includes(w) ? 1 : 0), 0);
    return { e, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.e.id.localeCompare(b.e.id))
    .slice(0, 8);
  return { routes: scored.map((x) => describe(x.e)), note: scored.length ? undefined : 'nothing matched; call list to browse the modules' };
}

// Every list longer than `rows` is cut to that many, with a last line that says how many more there were (counting
// the "… and N more" the redaction may already have added).
export function capRows(value: unknown, rows = MAX_ROWS): unknown {
  if (Array.isArray(value)) {
    let total = value.length;
    let items = value;
    const last = value[value.length - 1];
    const more = typeof last === 'string' ? /^… and (\d+) more$/.exec(last) : null;
    if (more) {
      items = value.slice(0, -1);
      total = items.length + Number(more[1]);
    }
    const kept = items.slice(0, rows).map((v) => capRows(v, rows));
    return total > kept.length ? [...kept, `… and ${total - kept.length} more`] : kept;
  }
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, capRows(v, rows)]));
  return value;
}

const rowsIn = (value: unknown): number => {
  if (Array.isArray(value)) return value.filter((v) => typeof v !== 'string' || !v.startsWith('… and ')).length;
  if (value && typeof value === 'object') return Math.max(0, ...Object.values(value).map(rowsIn));
  return 0;
};

export type ReadAsk = { route: string; params?: Record<string, unknown>; query?: Record<string, unknown> };
export type ReadOutcome = { route: string; ok: boolean; status: number; answer?: unknown; error?: string; note?: string };
export type ReadToolResult = { results: ReadOutcome[]; rows: number; bytes: number; routes: string[] };

const asStrings = (v: unknown): Record<string, string> =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => ['string', 'number', 'boolean'].includes(typeof x)).map(([k, x]) => [k, String(x)])) : {};

export async function readTool(ctx: { claims: SessionClaims; auth: Auth; grantId: string }, asks: readonly ReadAsk[]): Promise<ReadToolResult> {
  const results: (ReadOutcome | null)[] = [];
  const steps: Step[] = [];
  const slot: number[] = [];
  const entries: (CatalogEntry | null)[] = [];
  const scope: TeacherScope | null = isTeacher(ctx.claims) ? await teacherScope(ctx.claims) : null;
  for (const ask of asks.slice(0, MAX_READS)) {
    const found = assistantRead(String(ask.route ?? ''));
    const entry = found && (!scope || TEACHER_READS.has(found.id)) ? found : null;
    if (entry && !areaOpen(entry.id, ctx.claims)) {
      entries.push(null);
      results.push({ route: entry.id, ok: false, status: 403, error: AREA_REFUSAL });
      continue;
    }
    entries.push(entry);
    if (!entry) {
      results.push({ route: String(ask.route ?? ''), ok: false, status: 404, error: 'not a route an assistant may read; call find or list' });
      continue;
    }
    const query = asStrings(ask.query);
    if (Object.keys(query).some((k) => FREE_TEXT.has(k))) {
      results.push({ route: entry.id, ok: false, status: 400, error: 'searching by typed text is not open to assistants; filter by class, status or date' });
      continue;
    }
    try {
      const step: Step = { endpoint: entry.id, params: openRefs(ctx.grantId, asStrings(ask.params)), query: openRefs(ctx.grantId, query) };
      const refused = scope ? teacherStepRefusal(scope, step) : null;
      if (refused) {
        results.push({ route: entry.id, ok: false, status: 403, error: refused });
        continue;
      }
      steps.push(step);
      slot.push(results.length);
      results.push(null);
    } catch (err) {
      if (!(err instanceof UnknownReference)) throw err;
      results.push({ route: entry.id, ok: false, status: 400, error: 'unknown reference: use a ref_ from an earlier answer of this connection' });
    }
  }
  const ran = steps.length ? await readSteps(ctx.claims, steps, ctx.auth) : [];
  ran.forEach((r, i) => {
    const at = slot[i];
    const entry = entries[at] as CatalogEntry;
    results[at] = r.ok
      ? { route: entry.id, ok: true, status: r.status, answer: forAssistant(ctx.grantId, scope ? keepOwn(scope, r.answer) : r.answer, entry.module) }
      : { route: entry.id, ok: false, status: r.status, error: errorForModel(r.error) };
  });

  // The rows cap, then the response budget: a result that does not fit is cut to fewer rows, then left out with a note.
  let bytes = 0;
  let rows = 0;
  const out: ReadOutcome[] = [];
  for (const r of results as ReadOutcome[]) {
    if (!r.ok || r.answer === undefined) {
      out.push(r);
      continue;
    }
    let shown: ReadOutcome = { ...r, answer: capRows(r.answer, MAX_ROWS) };
    for (let n = MAX_ROWS; Buffer.byteLength(JSON.stringify(shown)) + bytes > BUDGET_BYTES && n > 1; ) {
      n = Math.max(1, Math.floor(n / 2));
      shown = { ...r, answer: capRows(r.answer, n), note: `cut to ${n} rows to fit; ask a narrower question for more` };
    }
    if (Buffer.byteLength(JSON.stringify(shown)) + bytes > BUDGET_BYTES) shown = { route: r.route, ok: true, status: r.status, note: 'too large to send; ask for fewer rows or a narrower route' };
    bytes += Buffer.byteLength(JSON.stringify(shown));
    rows += rowsIn(shown.answer);
    out.push(shown);
  }
  return { results: out, rows, bytes, routes: entries.filter(Boolean).map((e) => (e as CatalogEntry).id) };
}

// The change requests this connection drafted, newest first: where each stands. Read only. No title: a title is free text the
// agent wrote and may name a student (D1); the person reads it in the School app.
export async function statusTool(ctx: { claims: SessionClaims; grantId: string }) {
  const rows = await withTenantContext(ctx.claims, async (db) =>
    (
      await db.query(
        `select request_id, status, tier, created_at, applied_at from agent_requests
          where school_id = $1 and created_by = $2 and channel = 'mcp' and mcp_grant_id = $3 order by created_at desc limit ${MAX_ROWS}`,
        [ctx.claims.schoolId, ctx.claims.sub, ctx.grantId]
      )
    ).rows
  );
  return {
    requests: rows.map((r) => ({
      request: encodeRef(ctx.grantId, String(r.request_id)),
      status: String(r.status),
      tier: Number(r.tier),
      created_at: new Date(r.created_at).toISOString(),
      applied_at: r.applied_at ? new Date(r.applied_at).toISOString() : null,
    })),
    note: 'Each request is read and approved only by a person in the School app.',
  };
}

// ── Slice 2 (docs/46): drafts ────────────────────────────────────────────────────────────────────────────────────
// Write routes an assistant may put in a draft: every catalog write route, except those that send or reach people,
// make a login or a token, hold identity, statutory records or files, change a module's settings, or take a guardian
// off a student. Payment recording, day attendance (C550) and Control were never in the catalog. Named by route id;
// CLOSED_NET is the second net, as for reads.
export const CLOSED_WRITES: ReadonlySet<string> = new Set([
  'POST communication/messages/:logId/retry',
  'POST exams/:examId/classes/:classId/tell-parents',
  'POST exams/:examId/classes/:classId/outputs',
  'POST exams/:examId/classes/:classId/certificates',
  'POST staff/invitations',
  'POST staff/invitations/:invitationId/resend',
  'DELETE staff/invitations/:invitationId',
  'POST staff/logins',
  'POST recovery',
  'DELETE compliance/disclosure/:itemId',
  'DELETE compliance/qualifications/:userId',
  'PATCH compliance/retention',
  'POST compliance/form6',
  'DELETE students/:studentId/guardians',
  'POST students/:studentId/qr-token',
  'POST qr-tokens/:tokenId/revoke',
  'POST guardians/:parentId/students/:studentId/verification',
  'POST documents/certificates',
  'POST setup/master-sheet',
  // C622: five that reach parents or record money once approved, found when the public list was built from this file.
  'POST attendance/chronic/tell', // writes and sends a notice to the child's guardians
  'POST communication/notices/:noticeId', // approving a notice is what sends it
  'POST communication/threads/:threadId', // a reply in a parent's conversation
  'POST fees/reports/:reportId', // decides a parent's reported UPI payment: payment recording
  'POST fees/rte/claims/:claimId', // records what the state paid on an RTE claim
]);
// Module settings (founder, 2026-12-14; docs/47 §4): a principal's assistant may draft only these five forms. The
// route checks every field against the form's schema, and the principal approves it in the School app (tier 2). The
// others (setup, attendance C550, staff, fees, exams, documents, compliance, students) stay closed, as does every
// other role's assistant.
export const SETTINGS_ROUTE = 'PUT settings/:moduleId';
// Opened one at a time (founder, 2026-12-15; C627): a module with 'all', or only the fields named. Students: the ID card
// design only (a picture, seen first on an ID card page); the family number format stays closed (it makes identifiers).
// Staff presence stays closed: its absent marking feeds loss of pay (payroll/rules.ts).
export const OPEN_SETTING_FIELDS: Readonly<Record<string, 'all' | readonly string[]>> = {
  timetable: 'all',
  recovery: 'all',
  'early-warning': 'all',
  'learning-genome': 'all',
  admissions: 'all',
  students: ['id_card_template'],
};
export const OPEN_SETTINGS: ReadonlySet<string> = new Set(Object.keys(OPEN_SETTING_FIELDS));
export function settingsRefusal(role: string | undefined, step: { params?: Record<string, unknown>; body?: Record<string, unknown> }): string | null {
  if (role !== 'principal') return 'only a principal’s assistant may draft a module’s settings';
  const moduleId = step.params?.moduleId;
  if (typeof moduleId !== 'string' || !OPEN_SETTINGS.has(moduleId)) return `settings open to drafts: ${[...OPEN_SETTINGS].join(', ')}`;
  const fields = OPEN_SETTING_FIELDS[moduleId];
  if (fields === 'all') return null;
  const set = step.body?.set;
  const reset = step.body?.resetToDefault;
  const keys = [...(set && typeof set === 'object' && !Array.isArray(set) ? Object.keys(set) : []), ...(Array.isArray(reset) ? reset.map(String) : [])];
  if (set !== undefined && (typeof set !== 'object' || set === null || Array.isArray(set))) return 'set must be an object of field values';
  if (reset !== undefined && !Array.isArray(reset)) return 'resetToDefault must be a list of fields';
  const closed = keys.filter((k) => !fields.includes(k));
  return closed.length ? `in ${moduleId} settings only these fields are open to drafts: ${fields.join(', ')}` : null;
}
export const ASSISTANT_WRITES: readonly CatalogEntry[] = CATALOG.filter((e) => e.method !== 'GET' && (e.tier === 1 || e.tier === 2) && !CLOSED_WRITES.has(e.id) && !CLOSED_NET.test(e.path));
const WRITE_BY_ID = new Map(ASSISTANT_WRITES.map((e) => [e.id, e]));
export const assistantWrite = (route: string): CatalogEntry | null => {
  const e = catalogEntry(route);
  return e ? (WRITE_BY_ID.get(e.id) ?? null) : null;
};

const describeWrite = (e: CatalogEntry) => ({ route: e.id, module: e.module, about: e.doc.slice(0, MAX_DOC), params: e.params, fields: e.fields, approver: e.tier === 2 ? 'principal' : 'you', ...(e.id === SETTINGS_ROUTE ? { only: { moduleId: [...OPEN_SETTINGS], fields: OPEN_SETTING_FIELDS } } : {}) });
export const writesFor = (claims?: Who): readonly CatalogEntry[] =>
  limited(
    claims?.role === 'teacher'
      ? ASSISTANT_WRITES.filter((e) => TEACHER_WRITES.has(e.id))
      : claims?.role === 'principal'
        ? ASSISTANT_WRITES
        : ASSISTANT_WRITES.filter((e) => e.id !== SETTINGS_ROUTE),
    claims
  );
// The areas a role's assistant could ever see or draft in: what the person may choose among for one connection.
export const areasFor = (role: string): AreaId[] => {
  const who = { role: role as SessionClaims['role'] };
  const found = new Set<string>();
  for (const e of [...readsFor(who), ...writesFor(who)]) {
    const a = areaOf(e.id);
    if (a) found.add(a);
  }
  return AREA_IDS.filter((a) => found.has(a));
};
export function writeRoutes(module?: string, claims?: Who) {
  const routes = writesFor(claims).filter((e) => !module || e.module === module).map(describeWrite);
  return { routes, note: routes.length ? undefined : 'no write route an assistant may draft in that module' };
}

export type DraftStep = { route: string; params?: Record<string, unknown>; query?: Record<string, unknown>; body?: Record<string, unknown> };
export type DraftAsk = { title: string; summary?: string; steps: readonly DraftStep[] };
const MAX_BODY_BYTES = 16 * 1024;
const MAX_CHANGES_SHOWN = 40;

type Refused = { ok: false; error: string; step?: number };
// A step may carry an earlier step's answer forward as $N.field, but only an id ($N.class_id, $N.id). Any other field
// is the route's raw answer, before redaction: copied into a written field (a fee head's name), it would come back to
// the assistant in the draft's before → after and could carry a student's name or details out (D1).
const STEP_REF = /^\s*\$\d+/;
const ID_REF = /^\s*\$\d+(?:\.[A-Za-z0-9_]+)*\.(?:id|[A-Za-z0-9]+_id|[a-z][A-Za-z0-9]*Id)\s*$/;
const onlyIdRefs = (v: unknown, depth = 0): boolean => {
  if (depth > 8) return false;
  if (typeof v === 'string') return !STEP_REF.test(v) || ID_REF.test(v);
  if (Array.isArray(v)) return v.every((x) => onlyIdRefs(x, depth + 1));
  if (v && typeof v === 'object') return Object.values(v).every((x) => onlyIdRefs(x, depth + 1));
  return true;
};
function stepsFrom(grantId: string, asked: readonly DraftStep[], scope: TeacherScope | null = null, role?: string, claims?: Pick<SessionClaims, 'mcp'>): { ok: true; steps: Step[] } | Refused {
  if (asked.length < 1 || asked.length > MAX_DRAFT_STEPS) return { ok: false, error: `a draft has 1 to ${MAX_DRAFT_STEPS} steps` };
  const steps: Step[] = [];
  for (const [i, s] of asked.entries()) {
    const found = assistantWrite(String(s.route ?? '')) ?? assistantRead(String(s.route ?? ''));
    const entry = found && (!scope || TEACHER_WRITES.has(found.id) || TEACHER_READS.has(found.id)) ? found : null;
    if (!entry) return { ok: false, step: i + 1, error: 'not a route an assistant may use in a draft; call write_routes or find' };
    if (!areaOpen(entry.id, claims)) return { ok: false, step: i + 1, error: AREA_REFUSAL };
    const settings = entry.id === SETTINGS_ROUTE ? settingsRefusal(role, s) : null;
    if (settings) return { ok: false, step: i + 1, error: settings };
    const query = asStrings(s.query);
    if (Object.keys(query).some((k) => FREE_TEXT.has(k))) return { ok: false, step: i + 1, error: 'searching by typed text is not open to assistants; filter by class, status or date' };
    const body = s.body && typeof s.body === 'object' && !Array.isArray(s.body) ? s.body : undefined;
    if (![s.params, query, body].every((v) => onlyIdRefs(v))) return { ok: false, step: i + 1, error: 'an earlier step’s answer may be used only for an id ($N.id or $N.…_id); give other values yourself' };
    if (body && Buffer.byteLength(JSON.stringify(body)) > MAX_BODY_BYTES) return { ok: false, step: i + 1, error: 'that step sends too much; split the change' };
    try {
      const step: Step = { endpoint: entry.id, params: openRefs(grantId, asStrings(s.params)), query: openRefs(grantId, query), ...(body ? { body: openRefs(grantId, body) } : {}) };
      const refused = scope ? teacherStepRefusal(scope, step) : null;
      if (refused) return { ok: false, step: i + 1, error: refused };
      steps.push(step);
    } catch (err) {
      if (!(err instanceof UnknownReference)) throw err;
      return { ok: false, step: i + 1, error: 'unknown reference: use a ref_ from an earlier answer of this connection' };
    }
  }
  if (!steps.some((s) => assistantWrite(s.endpoint))) return { ok: false, error: 'a draft changes something: at least one step must be a write route' };
  return { ok: true, steps };
}

const clipText = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
// A summary keeps its line breaks (the School app shows them); other control characters go.
const clipLines = (v: unknown, max: number) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);

// Drafts a change: checks it as the person (rolled back, nothing kept or sent), then saves it as a change request
// waiting in the School app. The assistant gets what would change, students as [S…] codes, the link where a person
// approves it, and the request's reference for school_change_status. It never approves anything.
export async function draftTool(ctx: { claims: SessionClaims; auth: Auth; grantId: string; origin: string }, ask: DraftAsk) {
  if (ctx.claims.mcp?.scope !== 'read draft') return { ok: false as const, error: 'this connection may only read; connect again and allow drafts to prepare changes' };
  if (!(await switches()).drafts) return { ok: false as const, error: 'drafting changes is switched off for assistants; the person can make the change in the School app' };
  const title = clipText(ask.title, 200);
  if (!title) return { ok: false as const, error: 'a draft needs a short title saying what it changes' };
  const scope = isTeacher(ctx.claims) ? await teacherScope(ctx.claims) : null;
  const parsed = stepsFrom(ctx.grantId, ask.steps ?? [], scope, ctx.claims.role, ctx.claims);
  if (!parsed.ok) return parsed;
  if (await overLimit(`grant:${ctx.grantId}:drafts`, 86_400, LIMITS.draftsPerGrantDay)) return { ok: false as const, error: 'too many drafts from this connection today; try again tomorrow' };

  const run = await draftPlan(ctx.claims, parsed.steps, ctx.auth);
  const routes = parsed.steps.map((s) => s.endpoint);
  if (!run.ok) {
    const at = run.steps.findIndex((s) => !s.ok);
    const failed = run.steps[at];
    return {
      ok: false as const,
      step: at >= 0 ? at + 1 : undefined,
      error: failed ? `step ${at + 1} (${failed.endpoint}) did not work: ${errorForModel(failed.error)}` : 'the draft could not be checked',
      answer: failed?.answer === undefined ? undefined : forAssistant(ctx.grantId, scope ? keepOwn(scope, failed.answer) : failed.answer, catalogEntry(failed.endpoint)?.module ?? ''),
      note: failed && failed.status >= 500 ? 'Nothing was changed or saved. This is a fault in the School app itself, not your steps.' : 'Nothing was changed or saved. Fix the steps and draft again.',
      routes,
      faults: run.steps.filter((s) => !s.ok && s.status >= 500).map((s) => ({ route: s.endpoint, status: s.status })),
    };
  }
  if (run.tier === 0 || run.changes.length === 0) return { ok: false as const, error: 'these steps would change nothing; nothing was saved', routes };

  const requestId = await saveDraft(ctx.claims, ctx.grantId, {
    title,
    summary: clipLines(ask.summary, 2000),
    steps: JSON.stringify(parsed.steps),
    tier: run.tier,
    preview: JSON.stringify({ steps: run.steps.map((s) => ({ endpoint: s.endpoint, status: s.status })), changes: run.changes }),
    hash: run.hash,
  });

  const changes = run.changes.slice(0, MAX_CHANGES_SHOWN).map((c) => ({
    action: c.action,
    record: c.target ?? null,
    id: c.targetId && /^[0-9a-f-]{36}$/i.test(c.targetId) ? encodeRef(ctx.grantId, c.targetId) : null,
    before: c.before == null ? null : forAssistant(ctx.grantId, scope ? keepOwn(scope, c.before) : c.before, c.target ?? '', true),
    after: c.after == null ? null : forAssistant(ctx.grantId, scope ? keepOwn(scope, c.after) : c.after, c.target ?? '', true),
  }));
  return {
    ok: true as const,
    request: encodeRef(ctx.grantId, requestId),
    status: 'ready',
    approver: run.tier === 2 ? 'the principal' : 'the person who connected you',
    approve_url: `${ctx.origin}/app/ask/${requestId}`,
    changes,
    ...(run.changes.length > changes.length ? { more_changes: run.changes.length - changes.length } : {}),
    how_to_approve: ['Open approve_url, or tap "changes to check" at the top of any School app screen.', 'Press "See it in the app first" to look around the school with the change shown as a preview; nobody else sees it.', 'Press Go live, or Discard. Once live, "Undo this" on the same page prepares the reverse to check.'],
    note: 'Nothing has changed yet. Give the person approve_url and how_to_approve. Then call school_change_status; carry on only when it says live.',
    routes,
  };
}

// ── Context (Slice 2B, docs/47 §3) ──────────────────────────────────────────────────────────────────────────────────
// Who the assistant works for and what it may do, and today's date in India: the facts a model would otherwise guess.
export async function contextTool(ctx: { claims: SessionClaims; grantId: string }) {
  const { date, weekday } = indiaToday();
  const drafts = ctx.claims.mcp?.scope === 'read draft' && (await switches()).drafts;
  const teacher = isTeacher(ctx.claims);
  const classes = teacher
    ? await withTenantContext(ctx.claims, async (db) =>
        (await db.query(`select class_id, name from classes where school_id = $1 and class_id = any(public.teacher_own_class_ids()) order by grade, section, name`, [ctx.claims.schoolId])).rows.map((r) => ({
          class: encodeRef(ctx.grantId, String(r.class_id)),
          name: String(r.name),
        }))
      )
    : undefined;
  return {
    today: date,
    weekday,
    timezone: 'Asia/Kolkata',
    you_work_for: { role: ctx.claims.role },
    may_read: listTool(undefined, ctx.claims).modules?.map((m) => m.module) ?? [],
    may_draft: drafts ? writesFor(ctx.claims).length > 0 : false,
    ...(ctx.claims.mcp?.areas ? { open_areas: ctx.claims.mcp.areas, areas_note: 'The school limited this connection to these parts of the school; anything else is refused.' } : {}),
    drafts_note: drafts ? 'Drafts wait for a person in the School app.' : ctx.claims.mcp?.scope === 'read draft' ? 'Drafting is switched off for now; you may read.' : 'This connection may only read.',
    ...(teacher ? { your_classes: classes, scope: 'Only these classes and their students.' } : {}),
    never_open: ['payments', 'sign-ins', 'day attendance', 'certificates', 'statutory records', 'messages to families'],
  };
}

// Saves a checked draft as a 'ready' change request, once. Idempotent (C630): the same draft from the same connection,
// still waiting, within 15 minutes, is that request again, so an assistant that retries after a timeout or a "wait"
// answer never leaves two copies to approve. Two identical drafts arriving at once take turns on a transaction lock on
// this grant and this change, so the second sees the first's request instead of saving a copy; if the wait passes
// lock_timeout (1 s), the draft fails with nothing saved, never twice. Exported for the real-Postgres test.
export async function saveDraft(
  claims: SessionClaims,
  grantId: string,
  d: { title: string; summary: string; steps: string; tier: number; preview: string; hash: string }
): Promise<string> {
  return mcpDraft.run('save', () =>
    withTenantContext(claims, async (db) => {
      await db.query(`select pg_advisory_xact_lock(hashtextextended($1, 0))`, [`mcp-draft:${grantId}:${d.hash}`]);
      const same = (
        await db.query(
          `select request_id from agent_requests where school_id = $1 and mcp_grant_id = $2 and diff_hash = $3 and status = 'ready' and created_at > now() - interval '15 minutes' order by created_at desc limit 1`,
          [claims.schoolId, grantId, d.hash]
        )
      ).rows[0];
      if (same) return String(same.request_id);
      return String(
        (
          await db.query(
            `insert into agent_requests (school_id, title, summary, steps, tier, preview, diff_hash, created_by, created_role, channel, mcp_grant_id)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'mcp', $10) returning request_id`,
            [claims.schoolId, d.title, d.summary, d.steps, d.tier, d.preview, d.hash, claims.sub, claims.role, grantId]
          )
        ).rows[0].request_id
      );
    })
  );
}
