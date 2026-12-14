import { CATALOG } from '@/lib/agent/catalog.generated';
import { catalogEntry, type Auth } from '@/lib/agent/call';
import { readSteps } from '@/lib/agent/engine';
import { errorForModel, UnknownReference } from '@/lib/agent/redact';
import type { CatalogEntry, Step } from '@/lib/agent/types';
import { withTenantContext } from '@/lib/auth/db';
import type { SessionClaims } from '@/lib/auth/types';
import { encodeRef, forAssistant, openRefs } from './refs';

// The staff MCP's tools (docs/45 §0, Slice 1): list, find, read and status, over the school agent's own route catalog.
// Read only: `read` takes catalog GET routes only and runs them through readSteps (as the person, in a transaction
// that is read only and always rolled back). There is no tool that approves anything, in any slice.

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

export function listTool(module?: string) {
  if (module) {
    const routes = ASSISTANT_READS.filter((e) => e.module === module).map(describe);
    return routes.length ? { module, routes } : { module, routes: [], note: 'no such module; call list with no module to see them' };
  }
  const counts = new Map<string, number>();
  for (const e of ASSISTANT_READS) counts.set(e.module, (counts.get(e.module) ?? 0) + 1);
  return { modules: [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([m, n]) => ({ module: m, routes: n })) };
}

const STOP = new Set(['the', 'a', 'an', 'of', 'in', 'on', 'for', 'to', 'and', 'or', 'is', 'are', 'what', 'which', 'who', 'how', 'many', 'my', 'our', 'me', 'show', 'list', 'all', 'with', 'this', 'that', 'by', 'from', 'at']);
export function findTool(question: string) {
  const words = [...new Set(question.toLowerCase().match(/[a-z0-9]+/g) ?? [])].filter((w) => w.length > 1 && !STOP.has(w));
  const scored = ASSISTANT_READS.map((e) => {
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
  for (const ask of asks.slice(0, MAX_READS)) {
    const entry = assistantRead(String(ask.route ?? ''));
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
      steps.push({ endpoint: entry.id, params: openRefs(ctx.grantId, asStrings(ask.params)), query: openRefs(ctx.grantId, query) });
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
      ? { route: entry.id, ok: true, status: r.status, answer: forAssistant(ctx.grantId, r.answer, entry.module) }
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

// The person's own change requests, newest first: where each stands. Read only. No title: a title is free text the
// agent wrote and may name a student (D1); the person reads it in the School app.
export async function statusTool(ctx: { claims: SessionClaims; grantId: string }) {
  const rows = await withTenantContext(ctx.claims, async (db) =>
    (
      await db.query(
        `select request_id, status, tier, created_at, applied_at from agent_requests
          where school_id = $1 and created_by = $2 order by created_at desc limit ${MAX_ROWS}`,
        [ctx.claims.schoolId, ctx.claims.sub]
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
