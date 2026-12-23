import type { SessionClaims } from '@/lib/auth/types';
import { withTenantContext } from '@/lib/auth/db';
import { agentNoPreview } from './ctx';
import type { Auth } from './call';
import { checkPlan, mayApprove, planTier } from './engine';
import { getRequest, type RequestView } from './requests';
import { isReversibleAction, reverseOf } from './undo';
import { classLabel } from '@/lib/frameworks/class-label';
import type { Change } from './types';

// The change timeline (C624): what was changed in the school, by whom, by hand or by an assistant, newest first, with
// Undo where the change can be reversed without the assistant. Read from the audit log as the person: the office
// sees the school's, anyone else only their own. A record's own timeline (a student, a class) is the same list for
// that one record.

const OFFICE = ['principal', 'school_admin'];
// What never shows in a timeline: reads, exports, and anything about logins, consent, or messages sent.
const HIDDEN = /(view|export|login|password|token|authenticator|consent|guardian|dsr|impersonat|qr_|guardian_verification|message|whatsapp|agent\.request|mcp)/i;
export const TIMELINE_LIMIT = 20;
const inTenant = <T>(claims: SessionClaims, fn: Parameters<typeof withTenantContext<T>>[1]) => agentNoPreview.run(true, () => withTenantContext(claims, fn));

export type ChangeRow = {
  auditId: string; at: string; who: string | null; byAssistant: boolean; requestId: string | null;
  // The recorded action as stored (e.g. 'class.class_teacher'); change.action is its readable form.
  kind: string;
  change: Change; reversible: boolean;
};

function toChange(r: Record<string, unknown>): Change {
  return { action: String(r.event_action), target: (r.target_type as string | null) ?? null, targetId: (r.target_id as string | null) ?? null, before: r.before_state ?? null, after: r.after_state ?? null };
}


// What a person reads (C624): "6-A: Class teacher — class teacher: Mr Sharma" rather than "class class teacher". The
// record's own name goes first, and a person or class id among the values is said as their name. For the screens only:
// the change the undo checks, and anything an assistant is sent, keep the stored values.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Db = { query: (sql: string, params: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };
async function readable(db: Db, schoolId: string, changes: Change[]): Promise<Change[]> {
  const ids = new Set<string>();
  const each = (v: unknown, fn: (k: string, x: unknown) => void) => { if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) fn(k, x); };
  for (const c of changes) {
    if (c.targetId && UUID_RE.test(c.targetId)) ids.add(c.targetId);
    for (const v of [c.before, c.after]) each(v, (k, x) => { if (/_id$/.test(k) && typeof x === 'string' && UUID_RE.test(x)) ids.add(x); });
  }
  const names = new Map<string, string>();
  if (ids.size) {
    const list = [...ids];
    const q = async (sql: string, f: (r: Record<string, unknown>) => [string, string | null]) => { for (const r of (await db.query(sql, [schoolId, list])).rows) { const [k, n] = f(r); if (n) names.set(k, n); } };
    await q(`select user_id, display_name from users where school_id = $1 and user_id = any($2::uuid[])`, (r) => [String(r.user_id), (r.display_name as string | null) ?? null]);
    await q(`select class_id, name, section from classes where school_id = $1 and class_id = any($2::uuid[])`, (r) => [String(r.class_id), classLabel((r.name as string | null) ?? null, (r.section as string | null) ?? null)]);
    await q(`select student_id, name from students where school_id = $1 and student_id = any($2::uuid[])`, (r) => [String(r.student_id), (r.name as string | null) ?? null]);
  }
  const say = (v: unknown): unknown => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (/_id$/.test(k) && (x === null || (typeof x === 'string' && UUID_RE.test(x)))) out[k.replace(/_id$/, '')] = x === null ? null : (names.get(x as string) ?? null);
      else out[k] = x;
    }
    return out;
  };
  return changes.map((c) => {
    const kind = c.action.split('.').slice(1).join(' ').replace(/_/g, ' ') || c.action.replace(/[._]/g, ' ');
    const what = kind.charAt(0).toUpperCase() + kind.slice(1);
    const record = c.targetId ? names.get(c.targetId) : undefined;
    return { ...c, action: record ? `${record}: ${what}` : what, before: say(c.before), after: say(c.after) };
  });
}

export async function listChanges(claims: SessionClaims, filter: { targetType?: string; targetId?: string } = {}): Promise<ChangeRow[]> {
  const office = OFFICE.includes(claims.role);
  const args: unknown[] = [];
  const arg = (v: unknown) => '$' + args.push(v);
  const where: string[] = ['a.school_id = ' + arg(claims.schoolId), 'a.event_action !~* ' + arg(HIDDEN.source), '(a.before_state is not null or a.after_state is not null)', 'a.actor_user_id is not null'];
  if (!office) where.push('a.actor_user_id = ' + arg(claims.sub));
  if (filter.targetType && filter.targetId) where.push('a.target_type = ' + arg(filter.targetType), 'a.target_id = ' + arg(filter.targetId));
  const rows = await inTenant(claims, async (db) =>
    (
      await db.query(
        `select a.audit_id, a.occurred_at, a.event_action, a.target_type, a.target_id, a.before_state, a.after_state, u.display_name,
                (select r.request_id from agent_requests r where r.school_id = a.school_id and r.status in ('live', 'undone') and r.applied_at = a.occurred_at and r.approved_by = a.actor_user_id limit 1) as request_id
           from audit_log a left join users u on u.school_id = a.school_id and u.user_id = a.actor_user_id
          where ${where.join(' and ')} order by a.audit_id desc limit ${TIMELINE_LIMIT}`,
        args
      )
    ).rows
  );
  const shown = await inTenant(claims, (db) => readable(db, claims.schoolId as string, rows.map(toChange)));
  return rows.map((r, i) => ({
    auditId: String(r.audit_id), at: new Date(r.occurred_at).toISOString(), who: (r.display_name as string | null) ?? null,
    byAssistant: !!r.request_id, requestId: (r.request_id as string | null) ?? null,
    kind: String(r.event_action), change: shown[i], reversible: isReversibleAction(String(r.event_action)),
  }));
}

async function changeById(claims: SessionClaims, auditId: string): Promise<Change | null> {
  const rows = await inTenant(claims, async (db) =>
    (await db.query(`select event_action, target_type, target_id, before_state, after_state, actor_user_id from audit_log where school_id = $1 and audit_id = $2 and event_action !~* $3`, [claims.schoolId, auditId, HIDDEN.source])).rows
  );
  const r = rows[0];
  if (!r || (!OFFICE.includes(claims.role) && r.actor_user_id !== claims.sub)) return null;
  return toChange(r);
}

export type Prepared = { ok: true; view: RequestView } | { ok: false; status: number; error: 'not_found' | 'not_reversible' | 'changed_since' | 'not_yours_to_approve' | 'cannot_be_prepared' };

// Prepares the reverse of a live change request or of one recorded change as a ready change request (reverse_of set
// for a request), checked and rolled back like any other: the person previews it, then makes it live.
export async function prepareUndo(claims: SessionClaims, auth: Auth, from: { requestId: string } | { auditId: string }): Promise<Prepared> {
  if (claims.mcp) return { ok: false, status: 403, error: 'not_yours_to_approve' };
  let changes: Change[];
  let reverseOfId: string | null = null;
  let title: string;
  if ('requestId' in from) {
    const v = await getRequest(claims, from.requestId);
    if (!v) return { ok: false, status: 404, error: 'not_found' };
    if (v.status !== 'live') return { ok: false, status: 409, error: 'not_reversible' };
    changes = v.changes;
    reverseOfId = v.requestId;
    title = v.title;
  } else {
    if (!/^\d{1,18}$/.test(from.auditId)) return { ok: false, status: 404, error: 'not_found' };
    const c = await changeById(claims, from.auditId);
    if (!c) return { ok: false, status: 404, error: 'not_found' };
    changes = [c];
    title = c.action.replace(/[._]/g, ' ');
  }
  const rev = await inTenant(claims, (db) => reverseOf(db, changes));
  if (!rev.ok) return { ok: false, status: 409, error: rev.why };
  const tier = planTier(rev.steps);
  if (!tier || !mayApprove(tier, { role: claims.role, userId: claims.sub }, claims.sub)) return { ok: false, status: 403, error: 'not_yours_to_approve' };
  const run = await checkPlan(claims, rev.steps, auth);
  if (!run.ok || run.changes.length === 0) return { ok: false, status: 409, error: 'cannot_be_prepared' };
  const id = await inTenant(claims, async (db) =>
    String(
      (
        await db.query(
          `insert into agent_requests (school_id, title, summary, steps, tier, preview, diff_hash, created_by, created_role, reverse_of)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning request_id`,
          [claims.schoolId, `Undo: ${title}`.slice(0, 200), 'Puts back what was there before.', JSON.stringify(rev.steps), run.tier, JSON.stringify({ steps: run.steps.map((s) => ({ endpoint: s.endpoint, status: s.status })), changes: run.changes }), run.hash, claims.sub, claims.role, reverseOfId]
        )
      ).rows[0].request_id
    )
  );
  const view = (await getRequest(claims, id))!;
  return { ok: true, view: { ...view, changes: await inTenant(claims, (db) => readable(db, claims.schoolId as string, view.changes)) } };
}
