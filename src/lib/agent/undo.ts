import type { PoolClient } from 'pg';
import { CLOSED_WRITES, OPEN_SETTINGS } from '@/lib/mcp/tools';
import { catalogEntry } from './call';
import type { Change, Step } from './types';

// Instant Undo without the assistant (C624). From what a change recorded in the audit log, the reverse is built as
// route steps by rule, through an allowlist: an action is reversible only if it is named below, its record holds the
// values it replaced, and what it left behind is still there. Anything else is not reversible here and falls back to
// asking the assistant. The reverse is only a plan: it is checked and previewed like any change, and the person makes
// it live (src/lib/agent/requests.ts). Never listed, and never to be: anything that sent a message, recorded money,
// made a login or a token, or touched consent. A second net below refuses those by name, and every step must be a
// catalogue route that is not in CLOSED_WRITES.

type Db = Pick<PoolClient, 'query'>;
export type Reverse = { ok: true; steps: Step[] } | { ok: false; why: 'not_reversible' | 'changed_since' };
type Built = { steps: Step[] } | 'stale' | null;
type Rec = Record<string, unknown>;

const NEVER_REVERSE = /(message|notice|whatsapp|sms|payment|receipt|fee|money|payroll|bank|login|token|invit|password|consent|guardian|dsr|export|qr)/i;
const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const rec = (v: unknown): Rec | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : null);
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// The settings forms a person may roll back this way: the five open to drafts (docs/47 §4). Others fall back.
async function settings(db: Db, c: Change): Promise<Built> {
  const after = rec(c.after);
  const moduleId = c.targetId;
  const revision = Number(after?.revision);
  if (!moduleId || !OPEN_SETTINGS.has(moduleId) || !Number.isInteger(revision) || revision < 1) return null;
  const now = (await db.query(`select revision from school_settings where school_id = current_setting('app.current_tenant_id')::uuid and module_id = $1`, [moduleId])).rows[0];
  if (!now || Number(now.revision) !== revision) return 'stale';
  const rows = (await db.query(`select setting_key, from_value from school_setting_changes where school_id = current_setting('app.current_tenant_id')::uuid and module_id = $1 and revision = $2 order by change_id`, [moduleId, revision])).rows;
  if (!rows.length) return null;
  const set: Record<string, unknown> = {};
  const resetToDefault: string[] = [];
  for (const r of rows) {
    if (r.from_value === null || r.from_value === undefined) resetToDefault.push(String(r.setting_key));
    else set[String(r.setting_key)] = r.from_value;
  }
  return { steps: [{ endpoint: 'PUT settings/:moduleId', params: { moduleId }, body: { baseRevision: revision, ...(Object.keys(set).length ? { set } : {}), ...(resetToDefault.length ? { resetToDefault } : {}) } }] };
}

async function slotNow(db: Db, classId: string, weekday: number, period: number) {
  return (await db.query(`select subject_id, teacher_user_id from timetable_entries where class_id = $1 and weekday = $2 and period = $3`, [classId, weekday, period])).rows[0] ?? null;
}
const slotOf = (after: Rec | null) => (after && isUuid(after.classId) && Number.isInteger(Number(after.weekday)) && Number.isInteger(Number(after.period)) ? { classId: after.classId as string, weekday: Number(after.weekday), period: Number(after.period) } : null);

async function timetableSet(db: Db, c: Change): Promise<Built> {
  const after = rec(c.after);
  const at = slotOf(after);
  if (!at || !isUuid(after?.subjectId) || !isUuid(after?.teacherUserId)) return null;
  const now = await slotNow(db, at.classId, at.weekday, at.period);
  if (!now || now.subject_id !== after.subjectId || now.teacher_user_id !== after.teacherUserId) return 'stale';
  const before = rec(c.before);
  if (!before) return { steps: [{ endpoint: 'DELETE timetable', body: { ...at } }] };
  if (!isUuid(before.subject_id) || !isUuid(before.teacher_user_id)) return null;
  return { steps: [{ endpoint: 'PUT timetable', body: { ...at, subjectId: before.subject_id, teacherUserId: before.teacher_user_id } }] };
}

async function timetableClear(db: Db, c: Change): Promise<Built> {
  const before = rec(c.before);
  const at = slotOf(before);
  if (!at || !isUuid(before?.subjectId) || !isUuid(before?.teacherUserId)) return null;
  if (await slotNow(db, at.classId, at.weekday, at.period)) return 'stale';
  return { steps: [{ endpoint: 'PUT timetable', body: { ...at, subjectId: before.subjectId, teacherUserId: before.teacherUserId } }] };
}

async function classTeacher(db: Db, c: Change): Promise<Built> {
  const before = rec(c.before);
  const after = rec(c.after);
  if (!isUuid(c.targetId) || !before || !after || !('class_teacher_id' in before) || !('class_teacher_id' in after)) return null;
  const now = (await db.query(`select class_teacher_id from classes where class_id = $1`, [c.targetId])).rows[0];
  if (!now || !same(now.class_teacher_id, after.class_teacher_id)) return 'stale';
  return { steps: [{ endpoint: 'PATCH classes/:classId', params: { classId: c.targetId }, body: { classTeacherId: before.class_teacher_id ?? null } }] };
}

// Only a change of class: the record keeps no other old value.
async function studentClass(db: Db, c: Change): Promise<Built> {
  const before = rec(c.before);
  const after = rec(c.after);
  if (!isUuid(c.targetId) || !before || !after || !same(after.changed, ['classId']) || !('classId' in before)) return null;
  const now = (await db.query(`select class_id from students where student_id = $1`, [c.targetId])).rows[0];
  if (!now || !same(now.class_id, after.classId)) return 'stale';
  return { steps: [{ endpoint: 'PATCH students/:studentId', params: { studentId: c.targetId }, body: { classId: before.classId ?? null } }] };
}

async function theme(db: Db, c: Change): Promise<Built> {
  const before = rec(c.before);
  const after = rec(c.after);
  if (!before || !after || typeof before.app_theme !== 'string') return null;
  const now = (await db.query(`select app_theme from schools where school_id = current_setting('app.current_tenant_id')::uuid`)).rows[0];
  if (!now || now.app_theme !== after.app_theme) return 'stale';
  return { steps: [{ endpoint: 'PUT school/theme', body: { theme: before.app_theme } }] };
}

// event_action → how to reverse it. An action not here is not reversible without the assistant.
export const REVERSIBLE: Readonly<Record<string, (db: Db, c: Change) => Promise<Built>>> = {
  'settings.changed': settings,
  'timetable.set': timetableSet,
  'timetable.clear': timetableClear,
  'class.class_teacher': classTeacher,
  'student.update': studentClass,
  'school.theme': theme,
};

export const isReversibleAction = (action: string) => action in REVERSIBLE && !NEVER_REVERSE.test(action);

function safe(steps: readonly Step[]): boolean {
  return steps.every((s) => {
    const e = catalogEntry(s.endpoint);
    return !!e && e.method !== 'GET' && !CLOSED_WRITES.has(e.id) && !NEVER_REVERSE.test(e.path);
  });
}

// The reverse of one change, or of a whole change request (every change reversed, last first). All or nothing.
export async function reverseOf(db: Db, changes: readonly Change[]): Promise<Reverse> {
  if (changes.length === 0 || changes.length > 20) return { ok: false, why: 'not_reversible' };
  const steps: Step[] = [];
  let stale = false;
  for (const c of [...changes].reverse()) {
    const build = Object.prototype.hasOwnProperty.call(REVERSIBLE, c.action) && !NEVER_REVERSE.test(c.action) ? REVERSIBLE[c.action] : null;
    if (!build) return { ok: false, why: 'not_reversible' };
    const got = await build(db, c);
    if (got === null) return { ok: false, why: 'not_reversible' };
    if (got === 'stale') stale = true;
    else steps.push(...got.steps);
  }
  if (stale) return { ok: false, why: 'changed_since' };
  if (steps.length === 0 || !safe(steps)) return { ok: false, why: 'not_reversible' };
  return { ok: true, steps };
}
