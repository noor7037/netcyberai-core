import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { MODULE_REGISTRY } from '@/lib/contracts/modules';

// Digital Twin v1 (C571): the routes, as the app's own database role, on the whole schema. Acceptance: a teacher or an
// accountant gets 403; a school with too little history gets "not enough data" and no figure; every run is stored
// with its data window and audited; a run cannot be changed or deleted; one school never reads another's runs.
// Every name and number is made up.

const state = vi.hoisted(() => ({ claims: null as unknown, tenant: null as unknown }));
vi.mock('@/lib/auth/require-session', () => ({ requireSession: async () => state.claims }));
vi.mock('@/lib/auth/server-session', () => ({ getServerSession: async () => state.claims }));
vi.mock('@/lib/auth/db', async (original) => ({
  ...(await original<typeof import('@/lib/auth/db')>()),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  withTenantContext: (claims: any, fn: any) => (state.tenant as any)(claims, fn),
}));

import { POST as postRun } from '@/app/api/app/twin/run/route';
import { GET as getRuns } from '@/app/api/app/twin/runs/route';

const u = (n: number) => `c5710000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B] = [u(1), u(2)];
const [PRINCIPAL, ADMIN, TEACHER, ACCOUNTANT, COORDINATOR, B_PRINCIPAL, T2] = [u(11), u(12), u(13), u(14), u(15), u(21), u(16)];
const [CLASS, SUBJECT, HEAD] = [u(51), u(60), u(70)];
const stu = (i: number) => `c5710001-0000-4000-8000-${String(i).padStart(12, '0')}`;

type Who = { role: string; user: string; school?: string };
const principal: Who = { role: 'principal', user: PRINCIPAL };
const admin: Who = { role: 'school_admin', user: ADMIN };
const teacher: Who = { role: 'teacher', user: TEACHER };
const accountant: Who = { role: 'accountant', user: ACCOUNTANT };
const coordinator: Who = { role: 'academic_coordinator', user: COORDINATOR };
const elsewhere: Who = { role: 'principal', user: B_PRINCIPAL, school: B };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', who.school ?? A], ['app.current_role', who.role], ['app.current_user_id', who.user]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
const n = async (sql: string, params: unknown[] = []) => Number((await db.pg.query(`select count(*)::int as n from ${sql}`, params)).rows[0].n);

const claims = (who: Who) => ({ sub: who.user, role: who.role, schoolId: who.school ?? A, membershipId: u(990), tokenVersion: 0, aal: 'aal1', sessionId: u(991) });
const call = async (who: Who, fn: () => Promise<Response>) => {
  state.claims = claims(who);
  const res = await fn();
  return { status: res.status, body: await res.json() };
};
const ask = (who: Who, body: Record<string, unknown>) =>
  call(who, () => postRun(new NextRequest('http://localhost/api/app/twin/run', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })));
const list = (who: Who) => call(who, () => getRuns(new NextRequest('http://localhost/api/app/twin/runs')));

describe('Digital Twin routes', () => {
  beforeAll(async () => {
    db = await startHarnessDb({ port: 0 });
    await db.pg.exec(`
      insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-DL');
      insert into users (user_id, school_id, email, role, display_name, is_active) values
        ('${PRINCIPAL}', '${A}', 'principal@school-a.example', 'principal', 'Priya Principal', true), ('${ADMIN}', '${A}', 'admin@school-a.example', 'school_admin', 'Asif Admin', true),
        ('${TEACHER}', '${A}', 'tara@school-a.example', 'teacher', 'Tara Teacher', true), ('${T2}', '${A}', 'tarun@school-a.example', 'teacher', 'Tarun Teacher', true),
        ('${ACCOUNTANT}', '${A}', 'accounts@school-a.example', 'accountant', 'Anil Accountant', true), ('${COORDINATOR}', '${A}', 'coordinator@school-a.example', 'academic_coordinator', 'Chitra Coordinator', true),
        ('${B_PRINCIPAL}', '${B}', 'principal@school-b.example', 'principal', 'Bela Principal', true);
      insert into school_module_entitlements (school_id, module_id, enabled, source)
        select s, m, true, 'plan' from unnest(array['${A}', '${B}']::uuid[]) s, unnest(array[${MODULE_REGISTRY.map((m) => `'${m.id}'`).join(', ')}]) m on conflict (school_id, module_id) do update set enabled = true;
      insert into classes (class_id, school_id, name, grade, section) values ('${CLASS}', '${A}', '5-A', '5', 'A');
      insert into subjects (subject_id, school_id, name) values ('${SUBJECT}', '${A}', 'Mathematics');
      insert into academic_sessions (school_id, label, start_date, end_date, is_current) values
        ('${A}', '2023-24', '2023-04-01', '2024-03-31', false), ('${A}', '2024-25', '2024-04-01', '2025-03-31', false),
        ('${A}', '2025-26', '2025-04-01', '2026-03-31', false), ('${A}', '2026-27', '2026-04-01', '2027-03-31', true);
      insert into fee_heads (head_id, school_id, name) values ('${HEAD}', '${A}', 'Tuition');
    `);
    // 100 children on the roll since 2020: 5 leave in 2023-24, 10 in 2024-25, 2 in 2025-26 (the rest are active).
    await db.pg.exec(`
      set session_replication_role = replica;
      insert into students (student_id, school_id, admission_no, name, status, class_id, created_at, left_on)
        select ('c5710001-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, '${A}', 'A-' || i, 'Child ' || i,
               (case when i <= 17 then 'inactive' else 'active' end)::student_status, '${CLASS}', '2020-01-01',
               case when i <= 5 then date '2023-10-01' when i <= 15 then date '2024-10-01' when i <= 17 then date '2025-10-01' end
          from generate_series(1, 100) i;
      insert into fees_ledger (school_id, student_id, amount_minor, gross_minor, due_date, status, head_id, period_key)
        select '${A}', ('c5710001-0000-4000-8000-' || lpad((50 + i)::text, 12, '0'))::uuid, 1000000, 1000000, date '2025-08-01', (case when i <= 8 then 'paid' else 'pending' end)::fee_status, '${HEAD}', 'Q1'
          from generate_series(1, 10) i;
      insert into timetable_loads (school_id, class_id, subject_id, periods_per_week, teacher_user_id, updated_by) values ('${A}', '${CLASS}', '${SUBJECT}', 30, '${TEACHER}', '${PRINCIPAL}');
      set session_replication_role = origin;
    `);
    state.tenant = (c: { role: string; sub: string; schoolId: string }, fn: (client: unknown) => Promise<unknown>) => as({ role: c.role, user: c.sub, school: c.schoolId }, fn);
  }, 120_000);
  afterAll(async () => db?.stop());

  it('a teacher, an accountant and a coordinator get 403 on both routes, and nothing is stored', async () => {
    for (const who of [teacher, accountant, coordinator]) {
      expect((await ask(who, { kind: 'attendance_target', targetPercent: 90 })).status).toBe(403);
      expect((await list(who)).status).toBe(403);
    }
    expect(await n('twin_runs')).toBe(0);
  });

  it('a question that cannot be read is refused with the field to fix', async () => {
    expect(await ask(principal, { kind: 'fee_change', percent: 500 })).toMatchObject({ status: 400, body: { field: 'percent' } });
    expect(await ask(principal, { kind: 'nothing' })).toMatchObject({ status: 400, body: { field: 'kind' } });
    expect(await n('twin_runs')).toBe(0);
  });

  it('a fee change on full history gives a range from the school’s own leaving rates, kept with its data window and audited', async () => {
    const { status, body } = await ask(principal, { kind: 'fee_change', percent: 10, headId: HEAD });
    expect(status).toBe(201);
    const r = body.run.result;
    // Leavers in the three complete sessions: 5 of 100, 10 of 95, 2 of 85. Billed in 2025-26: 10 dues of 10,000 rupees.
    expect(r.notEnoughData).toBeUndefined();
    expect(r.low).toBe(Math.round(10_000_000 * 1.1 * (1 - 10 / 95)));
    expect(r.high).toBe(Math.round(10_000_000 * 1.1 * (1 - 2 / 85)));
    expect(r.detail).toMatchObject({ billedMinor: 10_000_000, currentRoll: 83, leavingLowPercent: 2.4, leavingHighPercent: 10.5 });
    expect(r.assumptions.length).toBeGreaterThanOrEqual(3);
    expect(body.run.window).toEqual({ from: '2023-04-01', to: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
    const stored = (await db.pg.query(`select * from twin_runs where run_id = $1`, [body.run.runId])).rows[0];
    expect(stored).toMatchObject({ school_id: A, kind: 'fee_change', created_by: PRINCIPAL });
    expect(stored.data_window).toMatchObject({ from: '2023-04-01' });
    expect(stored.assumptions.length).toBeGreaterThanOrEqual(3);
    expect(stored.inputs).toMatchObject({ percent: 10, headId: HEAD });
    expect(await n(`audit_log where event_action = 'twin.run' and school_id = $1 and actor_user_id = $2 and target_id = $3`, [A, PRINCIPAL, body.run.runId])).toBe(1);
  });

  it('the school admin may ask too, and a fee change with the principal’s own figure says "Your assumption"', async () => {
    const { status, body } = await ask(admin, { kind: 'fee_change', percent: 5, ownLeavingPercent: 3 });
    expect(status).toBe(201);
    expect(body.run.result.yourAssumption).toBe(true);
    expect(body.run.result.basis.key).toBe('twin.fee.basis.own');
  });

  it('hiring reads the timetable’s own loads', async () => {
    const { body } = await ask(principal, { kind: 'hiring', teachers: 1 });
    // One teacher with 30 periods; a second teacher on record has none and is not counted.
    expect(body.run.result.detail).toMatchObject({ nowLow: 30, nowHigh: 30, teachers: 1 });
    expect([body.run.result.low, body.run.result.high]).toEqual([15, 15]);
    expect(body.run.result.assumptions.find((a: { key: string }) => a.key === 'twin.hire.a.loadsOnly').params).toEqual({ idle: 0 });
  });

  it('a school with no history gets "not enough data" and no figure, and the run is kept', async () => {
    for (const body of [{ kind: 'fee_change', percent: 5 }, { kind: 'hiring', teachers: 2 }, { kind: 'attendance_target', targetPercent: 90 }]) {
      const res = await ask(elsewhere, body);
      expect(res.status).toBe(201);
      expect(res.body.run.result.notEnoughData).toBeTruthy();
      expect([res.body.run.result.low, res.body.run.result.high]).toEqual([null, null]);
      expect(res.body.run.result.assumptions.length).toBeGreaterThanOrEqual(3);
    }
    expect(await n('twin_runs where school_id = $1', [B])).toBe(3);
  });

  it('a school with one complete year is told so; the attendance register of the same school has too few weeks', async () => {
    const att = await ask(principal, { kind: 'attendance_target', targetPercent: 90 });
    expect(att.body.run.result.notEnoughData.key).toBe('twin.nodata.attWeeks');
  });

  it('GET lists the last twenty, newest first, with the names the forms offer; one school never sees another’s', async () => {
    const mine = await list(principal);
    expect(mine.status).toBe(200);
    expect(mine.body.runs.length).toBe(4);
    expect(mine.body.runs[0].createdAt >= mine.body.runs[1].createdAt).toBe(true);
    expect(mine.body.options.heads).toEqual([{ id: HEAD, name: 'Tuition' }]);
    expect(mine.body.options.classes.map((c: { id: string }) => c.id)).toEqual([CLASS]);
    const theirs = await list(elsewhere);
    expect(theirs.body.runs.length).toBe(3);
    expect(theirs.body.options.heads).toEqual([]);
    const ids = new Set(mine.body.runs.map((r: { runId: string }) => r.runId));
    expect(theirs.body.runs.some((r: { runId: string }) => ids.has(r.runId))).toBe(false);
    for (let i = 0; i < 20; i += 1) await ask(admin, { kind: 'attendance_target', targetPercent: 90 });
    expect((await list(principal)).body.runs.length).toBe(20);
  });

  it('the database holds the line too: only the office reads, a run is never changed or deleted, and a person writes only in their own name', async () => {
    expect((await as(teacher, async (c) => (await c.query(`select 1 from twin_runs`)) as { rows: unknown[] })).rows).toHaveLength(0);
    expect((await as(accountant, async (c) => (await c.query(`select 1 from twin_runs`)) as { rows: unknown[] })).rows).toHaveLength(0);
    expect((await as(elsewhere, async (c) => (await c.query(`select 1 from twin_runs where school_id = $1`, [A])) as { rows: unknown[] })).rows).toHaveLength(0);
    await expect(as(principal, (c) => c.query(`update twin_runs set kind = 'hiring'`))).rejects.toThrow(/permission denied/);
    await expect(as(principal, (c) => c.query(`delete from twin_runs`))).rejects.toThrow(/permission denied/);
    const row = `insert into twin_runs (school_id, kind, inputs, assumptions, result, data_window, created_by) values ($1, 'hiring', '{}', '[]', '{}', '{"from":"2026-01-01","to":"2026-01-02"}', $2)`;
    await expect(as(principal, (c) => c.query(row, [A, ADMIN]))).rejects.toThrow(/row-level security/);
    await expect(as(teacher, (c) => c.query(row, [A, TEACHER]))).rejects.toThrow(/row-level security/);
    await expect(as(elsewhere, (c) => c.query(row, [A, B_PRINCIPAL]))).rejects.toThrow(/row-level security/);
    await expect(
      as(principal, (c) => c.query(`insert into twin_runs (school_id, kind, inputs, assumptions, result, data_window, created_by) values ($1, 'hiring', '{}', '[]', '{}', '{}', $2)`, [A, PRINCIPAL]))
    ).rejects.toThrow(/data_window/);
  });
});
