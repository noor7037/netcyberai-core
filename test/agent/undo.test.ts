import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// Instant Undo and the change timeline (C624), through the school app's real routes as the app's own database role.
// Acceptance: the reverse of a settings change, a class teacher and a timetable period is built without the assistant,
// checked, saved as a ready request and, made live, puts the old values back; refused when the record changed since;
// messages, money, logins, tokens and consent are never reversible; the timeline is a person's own, the office's
// school, never another school's. Every name is made up.

const state = vi.hoisted(() => ({ claims: null as unknown, db: null as unknown }));
vi.mock('@/lib/auth/require-session', () => ({ requireSession: async () => state.claims }));
vi.mock('@/lib/auth/db', async (original) => {
  const real = await original<typeof import('@/lib/auth/db')>();
  const { agentTx, inSavepoint } = await import('@/lib/agent/ctx');
  return {
    ...real,
    // The same join as the real withTenantContext: inside the agent's transaction, a savepoint as the same person.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    withTenantContext: async (claims: any, fn: any) => {
      const joined = agentTx.getStore();
      if (joined) {
        if (joined.userId !== claims.sub || joined.schoolId !== claims.schoolId) throw new Error('agent_tx_other_person');
        return inSavepoint(joined, fn);
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (state.db as any).pg.transaction(async (tx: any) => {
        await tx.query('set local role app_user');
        for (const [k, v] of [['app.current_tenant_id', claims.schoolId], ['app.current_role', claims.role], ['app.current_user_id', claims.sub]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
        // pglite's transaction object has no release(); the engine only needs query().
        return fn(tx);
      });
    },
  };
});

import { applyPlan, checkPlan } from '@/lib/agent/engine';
import { listChanges, prepareUndo } from '@/lib/agent/changes';
import { goLive } from '@/lib/agent/requests';
import { CLOSED_WRITES } from '@/lib/mcp/tools';
import { REVERSIBLE, isReversibleAction, reverseOf } from '@/lib/agent/undo';
import { withTenantContext } from '@/lib/auth/db';

const u = (n: number) => `c6240000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B] = [u(1), u(2)];
const [PRINCIPAL, TEACHER, TEACHER2, B_PRINCIPAL] = [u(11), u(12), u(13), u(14)];
const [C6A, CB, SUBJ] = [u(21), u(22), u(23)];
const auth = { origin: 'http://localhost', cookie: '', authorization: '' };
const claims = (user: string, role: string, school: string) => ({ sub: user, role, schoolId: school, membershipId: u(80), tokenVersion: 0, aal: 'aal1', sessionId: u(81) }) as never;
const principal = claims(PRINCIPAL, 'principal', A);
const teacher = claims(TEACHER, 'teacher', A);
const bPrincipal = claims(B_PRINCIPAL, 'principal', B);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const owner = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const as = (c: unknown) => {
  state.claims = c;
  return c as never;
};
// A change made by hand: the route runs as the person and commits.
async function byHand(c: unknown, steps: { endpoint: string; params?: Record<string, string>; body?: Record<string, unknown> }[]) {
  const run = await checkPlan(as(c), steps, auth);
  expect(run.ok).toBe(true);
  expect((await applyPlan(as(c), steps, auth, run.hash, async () => {})).ok).toBe(true);
}
const teacherOf = async () => (await owner(`select class_teacher_id from classes where class_id = $1`, [C6A]))[0].class_teacher_id;
const lastChange = async (action: string) => (await listChanges(as(principal))).find((r) => r.change.action === action)!;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  state.db = db;
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction, board, is_test_fixture) values ('${A}', 'School A', 'IN-HR', 'CBSE', true), ('${B}', 'School B', 'IN-DL', 'CBSE', true);
    insert into users (user_id, school_id, email, role, display_name, is_active) values
      ('${PRINCIPAL}', '${A}', 'p@a.example', 'principal', 'Priya Principal', true), ('${TEACHER}', '${A}', 't@a.example', 'teacher', 'Tara Teacher', true),
      ('${TEACHER2}', '${A}', 't2@a.example', 'teacher', 'Omar Teacher', true), ('${B_PRINCIPAL}', '${B}', 'p@b.example', 'principal', 'Bela Principal', true);
    insert into classes (class_id, school_id, name, grade, section) values ('${C6A}', '${A}', '6-A', '6', 'A'), ('${CB}', '${B}', '6-A', '6', 'A');
    insert into school_module_entitlements (school_id, module_id, enabled, source) select s, m, true, 'plan' from unnest(array['${A}', '${B}']::uuid[]) s, unnest(array['setup', 'timetable']) m
      on conflict (school_id, module_id) do update set enabled = true;
  `);
}, 120_000);
afterAll(async () => {
  await db?.stop?.();
});

describe('what can be reversed (acceptance: an allowlist)', () => {
  it('names only reversible actions, never a message, money, login, token or consent, and no closed write', () => {
    for (const a of Object.keys(REVERSIBLE)) expect(a, a).not.toMatch(/message|notice|whatsapp|payment|receipt|fee|login|token|invit|password|consent|guardian|export/i);
    for (const a of ['whatsapp.account_switched_on', 'fees.payment_applied', 'billing.payment_recorded', 'membership.login_created', 'qr_token.issue', 'consent.granted', 'communication.message_sent', 'guardian.update', 'student.create']) expect(isReversibleAction(a), a).toBe(false);
    for (const id of ['PUT settings/:moduleId', 'PUT timetable', 'DELETE timetable', 'PATCH classes/:classId', 'PATCH students/:studentId', 'PUT school/theme']) expect(CLOSED_WRITES.has(id), id).toBe(false);
  });
  it('an action outside the list is not reversible, and says so', async () => {
    const out = await withTenantContext(as(principal), (tx) => reverseOf(tx, [{ action: 'fees.payment_applied', target: 'payments', targetId: u(50), before: null, after: { amount: 1 } }]));
    expect(out).toEqual({ ok: false, why: 'not_reversible' });
  });
});

describe('Instant Undo of a hand-made change', () => {
  it('a class teacher: prepared as a ready request that changes nothing, then made live, puts the old value back', async () => {
    await byHand(principal, [{ endpoint: 'PATCH classes/:classId', params: { classId: C6A }, body: { classTeacherId: TEACHER } }]);
    await byHand(principal, [{ endpoint: 'PATCH classes/:classId', params: { classId: C6A }, body: { classTeacherId: TEACHER2 } }]);
    const row = await lastChange('class.class_teacher');
    expect(row.reversible).toBe(true);
    // The earlier change is no longer the latest: refused, the later one first.
    const older = (await listChanges(as(principal))).filter((r) => r.change.action === 'class.class_teacher')[1];
    expect(await prepareUndo(as(principal), auth, { auditId: older.auditId })).toMatchObject({ ok: false, error: 'changed_since' });

    const prepared = await prepareUndo(as(principal), auth, { auditId: row.auditId });
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;
    expect(prepared.view.status).toBe('ready');
    expect(await teacherOf()).toBe(TEACHER2); // nothing changed yet
    expect(prepared.view.changes.length).toBeGreaterThan(0);
    const live = await goLive(as(principal), prepared.view.requestId, auth);
    expect(live.ok).toBe(true);
    expect(await teacherOf()).toBe(TEACHER);
  });

  it('a module setting: the before value comes back; refused once the setting changed again', async () => {
    const set = (v: number) => [{ endpoint: 'PUT settings/:moduleId', params: { moduleId: 'timetable' }, body: { baseRevision: 0, set: { periods_per_day: v } } }];
    await byHand(principal, set(6));
    const rev = Number((await owner(`select revision from school_settings where school_id = $1 and module_id = 'timetable'`, [A]))[0].revision);
    await byHand(principal, [{ endpoint: 'PUT settings/:moduleId', params: { moduleId: 'timetable' }, body: { baseRevision: rev, set: { periods_per_day: 7 } } }]);
    const [latest, earlier] = (await listChanges(as(principal))).filter((r) => r.change.action === 'settings.changed');
    expect(await prepareUndo(as(principal), auth, { auditId: earlier.auditId })).toMatchObject({ ok: false, error: 'changed_since' });
    const prepared = await prepareUndo(as(principal), auth, { auditId: latest.auditId });
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;
    expect((await goLive(as(principal), prepared.view.requestId, auth)).ok).toBe(true);
    const v = (await owner(`select setting_values from school_settings where school_id = $1 and module_id = 'timetable'`, [A]))[0].setting_values;
    expect(v.periods_per_day).toBe(6);
  });

  it('a teacher cannot undo what only the principal may make live', async () => {
    await byHand(principal, [{ endpoint: 'PUT settings/:moduleId', params: { moduleId: 'timetable' }, body: { baseRevision: Number((await owner(`select revision from school_settings where school_id = $1 and module_id = 'timetable'`, [A]))[0].revision), set: { periods_per_day: 9 } } }]);
    const latest = (await listChanges(as(principal))).find((r) => r.change.action === 'settings.changed')!;
    expect(await prepareUndo(as(teacher), auth, { auditId: latest.auditId })).toMatchObject({ ok: false });
  });
});

describe('the timeline', () => {
  it('shows the office the school, a teacher only their own, and never another school', async () => {
    await byHand(teacher, [{ endpoint: 'PATCH students/:studentId', params: { studentId: u(99) }, body: { classId: C6A } }]).catch(() => undefined);
    const office = await listChanges(as(principal));
    expect(office.length).toBeGreaterThan(0);
    expect(office.length).toBeLessThanOrEqual(20);
    expect(office[0].who).toBe('Priya Principal');
    expect(office[0].byAssistant).toBe(false);
    expect(await listChanges(as(teacher))).toEqual([]);
    expect((await listChanges(as(bPrincipal))).length).toBe(0);
    // A record's own timeline.
    const mine = await listChanges(as(principal), { targetType: 'classes', targetId: C6A });
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((r) => r.change.target === 'classes' && r.change.targetId === C6A)).toBe(true);
    expect(await listChanges(as(bPrincipal), { targetType: 'classes', targetId: C6A })).toEqual([]);
    // Another school's audit row cannot be undone from here.
    const id = (await listChanges(as(principal)))[0].auditId;
    expect(await prepareUndo(as(bPrincipal), auth, { auditId: id })).toMatchObject({ ok: false, status: 404 });
  });
});

describe('the other reversible actions, against a stand-in database', () => {
  const [E1, E2] = [u(61), u(62)];
  const slot = { classId: C6A, weekday: 2, period: 3 };
  const fake = (row: unknown) => ({ query: async () => ({ rows: row ? [row] : [] }) }) as never;
  const ch = (action: string, before: unknown, after: unknown, targetId: string | null = null) => ({ action, target: null, targetId, before, after });

  it('a timetable period: put back, or emptied again when there was none', async () => {
    const after = { ...slot, subjectId: SUBJ, teacherUserId: TEACHER };
    const was = { subject_id: E1, teacher_user_id: E2 };
    expect(await reverseOf(fake({ subject_id: SUBJ, teacher_user_id: TEACHER }), [ch('timetable.set', was, after)])).toEqual({ ok: true, steps: [{ endpoint: 'PUT timetable', body: { ...slot, subjectId: E1, teacherUserId: E2 } }] });
    expect(await reverseOf(fake({ subject_id: SUBJ, teacher_user_id: TEACHER }), [ch('timetable.set', null, after)])).toEqual({ ok: true, steps: [{ endpoint: 'DELETE timetable', body: slot }] });
    expect(await reverseOf(fake({ subject_id: E1, teacher_user_id: TEACHER }), [ch('timetable.set', null, after)])).toEqual({ ok: false, why: 'changed_since' });
    expect(await reverseOf(fake(null), [ch('timetable.clear', { ...slot, subjectId: E1, teacherUserId: E2 }, null)])).toMatchObject({ ok: true, steps: [{ endpoint: 'PUT timetable' }] });
    expect(await reverseOf(fake({ subject_id: E1, teacher_user_id: E2 }), [ch('timetable.clear', { ...slot, subjectId: E1, teacherUserId: E2 }, null)])).toEqual({ ok: false, why: 'changed_since' });
  });
  it('a student: only a change of class, and only while the class is still the new one', async () => {
    const was = { classId: E1 };
    expect(await reverseOf(fake({ class_id: C6A }), [ch('student.update', was, { changed: ['classId'], classId: C6A }, u(70))])).toMatchObject({ ok: true, steps: [{ endpoint: 'PATCH students/:studentId', body: { classId: E1 } }] });
    expect(await reverseOf(fake({ class_id: E2 }), [ch('student.update', was, { changed: ['classId'], classId: C6A }, u(70))])).toEqual({ ok: false, why: 'changed_since' });
    expect(await reverseOf(fake({ class_id: C6A }), [ch('student.update', was, { changed: ['name', 'classId'], classId: C6A }, u(70))])).toEqual({ ok: false, why: 'not_reversible' });
  });
  it('the school theme', async () => {
    expect(await reverseOf(fake({ app_theme: 'royal' }), [ch('school.theme', { app_theme: 'classic' }, { app_theme: 'royal' })])).toEqual({ ok: true, steps: [{ endpoint: 'PUT school/theme', body: { theme: 'classic' } }] });
    expect(await reverseOf(fake({ app_theme: 'royal' }), [ch('school.theme', { app_theme: null }, { app_theme: 'royal' })])).toEqual({ ok: false, why: 'not_reversible' });
  });
});
