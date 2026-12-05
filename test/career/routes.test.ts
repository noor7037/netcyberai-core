import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { moduleById } from '@/lib/contracts/modules';
import { readModuleFor, writeModuleFor } from '@/lib/frameworks/write-guard';

// Career Graph scaffold (C574): dark behind career.enabled; a decision needs a note and is audited; a teacher
// reads an approved suggestion of their own class only; one school never reads another's. Every name is made up.

const state = vi.hoisted(() => ({ claims: null as unknown, tenant: null as unknown }));
vi.mock('@/lib/auth/require-session', () => ({ requireSession: async () => state.claims }));
vi.mock('@/lib/auth/server-session', () => ({ getServerSession: async () => state.claims }));
vi.mock('@/lib/auth/db', async (original) => ({
  ...(await original<typeof import('@/lib/auth/db')>()),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  withTenantContext: (claims: any, fn: any) => (state.tenant as any)(claims, fn),
}));
vi.mock('@/lib/i18n/server', () => ({ getLang: () => ({ lang: 'en' }) }));

import { GET as listRoute } from '@/app/api/app/career/suggestions/route';
import { POST as decideRoute } from '@/app/api/app/career/suggestions/[suggestionId]/route';
import { POST as noteRoute } from '@/app/api/app/career/notes/route';
import CareerPage from '@/app/(school)/app/career/page';
import { ModulePage } from '@/components/app-ui/ModulePage';

const A = 'c5000000-0000-4000-8000-000000000001';
const B = 'c5000000-0000-4000-8000-000000000002';
const u = (n: number) => `c5000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [PRINCIPAL, ADMIN, TEACHER, OTHER_TEACHER, ACCOUNTANT, B_PRINCIPAL] = [u(11), u(12), u(13), u(14), u(15), u(21)];
const [CLASS_10, CLASS_9] = [u(51), u(52)];
const [ASHA, BELA] = [u(101), u(102)];
const [FRAMEWORK, DRAFT_FRAMEWORK, CLUSTER, DRAFT_CLUSTER] = [u(300), u(301), u(310), u(311)];
const [S1, S2] = [u(401), u(402)];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string; school?: string };
const principal: Who = { role: 'principal', user: PRINCIPAL };
const admin: Who = { role: 'school_admin', user: ADMIN };
const teacher: Who = { role: 'teacher', user: TEACHER };
const otherTeacher: Who = { role: 'teacher', user: OTHER_TEACHER };
const accountant: Who = { role: 'accountant', user: ACCOUNTANT };
const parent: Who = { role: 'parent', user: u(99) };
const elsewhere: Who = { role: 'principal', user: B_PRINCIPAL, school: B };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', who.school ?? A], ['app.current_role', who.role], ['app.current_user_id', who.user]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
type Result = { rows: any[]; rowCount: number }; // eslint-disable-line @typescript-eslint/no-explicit-any
const run = (who: Who, sql: string, params: unknown[] = []) => as<Result>(who, (c) => c.query(sql, params));
const switchTo = (on: boolean) => db.pg.query(`update platform_settings set value = $1::jsonb where key = 'career.enabled'`, [JSON.stringify(on)]);

const claims = (who: Who) => ({ sub: who.user, role: who.role, schoolId: who.school ?? A, membershipId: u(90), tokenVersion: 0, aal: 'aal1', sessionId: u(91) });
const req = (method: string, url: string, body?: unknown) => new NextRequest(`http://localhost${url}`, { method, ...(body ? { body: JSON.stringify(body) } : {}) });
const call = async (who: Who, fn: () => Promise<Response>) => {
  state.claims = claims(who);
  const res = await fn();
  return { status: res.status, body: await res.json() };
};
const list = (who: Who) => call(who, () => listRoute(req('GET', '/api/app/career/suggestions')));
const decide = (who: Who, id: string, body: unknown) => call(who, () => decideRoute(req('POST', `/api/app/career/suggestions/${id}`, body), { params: { suggestionId: id } }));
const addNote = (who: Who, body: unknown) => call(who, () => noteRoute(req('POST', '/api/app/career/notes', body)));
const audit = async (action: string) => (await db.pg.query(`select actor_user_id, actor_role, target_id, after_state from audit_log where school_id = $1 and event_action = $2`, [A, action])).rows;

describe('Career Graph scaffold', () => {
  beforeAll(async () => {
    db = await startHarnessDb({ port: 0 });
    await db.pg.exec(`
      set session_replication_role = replica;
      insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-DL');
      insert into users (user_id, school_id, email, role, display_name, is_active) values
        ('${PRINCIPAL}', '${A}', 'principal@school-a.example', 'principal', 'Priya Principal', true), ('${ADMIN}', '${A}', 'admin@school-a.example', 'school_admin', 'Asif Admin', true),
        ('${TEACHER}', '${A}', 'teacher@school-a.example', 'teacher', 'Tara Teacher', true), ('${OTHER_TEACHER}', '${A}', 'other@school-a.example', 'teacher', 'Tarun Teacher', true),
        ('${ACCOUNTANT}', '${A}', 'accounts@school-a.example', 'accountant', 'Anil Accountant', true), ('${B_PRINCIPAL}', '${B}', 'principal@school-b.example', 'principal', 'Bela Principal', true);
      insert into school_module_entitlements (school_id, module_id, enabled, source) values ('${A}', 'career', true, 'plan'), ('${B}', 'career', true, 'plan');
      insert into classes (class_id, school_id, name, grade, class_teacher_id) values ('${CLASS_10}', '${A}', '10-A', '10', '${TEACHER}'), ('${CLASS_9}', '${A}', '9-A', '9', '${OTHER_TEACHER}');
      insert into students (student_id, school_id, admission_no, name, status, class_id) values
        ('${ASHA}', '${A}', 'A-1', 'Asha', 'active', '${CLASS_10}'), ('${BELA}', '${A}', 'A-2', 'Bela', 'active', '${CLASS_9}');
      insert into career_frameworks (framework_id, name, source_url, read_on, status) values
        ('${FRAMEWORK}', 'Test framework', 'https://example.test/framework', '2026-12-01', 'adopted'), ('${DRAFT_FRAMEWORK}', 'Draft framework', 'https://example.test/draft', '2026-12-01', 'draft');
      insert into career_clusters (cluster_id, framework_id, name, source_ref) values ('${CLUSTER}', '${FRAMEWORK}', 'Test cluster', 'test ref'), ('${DRAFT_CLUSTER}', '${DRAFT_FRAMEWORK}', 'Draft cluster', 'test ref');
      insert into career_suggestions (suggestion_id, school_id, student_id, framework_id, cluster_id, rule_version, evidence) values
        ('${S1}', '${A}', '${ASHA}', '${FRAMEWORK}', '${CLUSTER}', 1, '[{"kind":"interest","interest":"drawing"}]'::jsonb),
        ('${S2}', '${A}', '${BELA}', '${FRAMEWORK}', '${CLUSTER}', 1, '[{"kind":"interest","interest":"music"}]'::jsonb);
      set session_replication_role = origin;
    `);
    state.tenant = (c: { role: string; sub: string; schoolId: string }, fn: (c: unknown) => Promise<unknown>) => as({ role: c.role, user: c.sub, school: c.schoolId }, fn);
  }, 120_000);
  afterAll(async () => db?.stop());

  it('the switch is seeded false, and the module stays spec-v0 for the office', async () => {
    expect((await db.pg.query(`select value from platform_settings where key = 'career.enabled'`)).rows[0].value).toBe(false);
    expect(moduleById('career')).toMatchObject({ status: 'spec-v0', roles: ['principal', 'school_admin'] });
    expect(writeModuleFor('/api/app/career/notes')).toBe('checks-itself');
    expect(writeModuleFor('/api/app/career/suggestions/abc')).toBe('checks-itself');
    expect(readModuleFor('/api/app/career/suggestions')).toBe('checks-itself');
  });

  it('while career.enabled is false every route answers 409 blocked_pending_decision and nothing is written', async () => {
    for (const who of [principal, admin]) {
      for (const r of [await list(who), await decide(who, S1, { decision: 'approved', note: 'Fits.' }), await addNote(who, { studentId: ASHA, body: 'A note.' })]) {
        expect(r.status).toBe(409);
        expect(r.body).toMatchObject({ error: 'blocked_pending_decision', code: 'blocked_pending_decision' });
      }
    }
    expect((await db.pg.query(`select count(*)::int as n from career_counsellor_notes`)).rows[0].n).toBe(0);
    expect((await db.pg.query(`select state from career_suggestions where suggestion_id = $1`, [S1])).rows[0].state).toBe('draft');
    expect(await audit('career.suggestion_decided')).toHaveLength(0);
  });

  it('the page shows the blocked words and nothing else while the switch is off', async () => {
    state.claims = claims(principal);
    const page = await CareerPage();
    expect(page.type).toBe(ModulePage);
    expect(JSON.stringify(page.props.children)).toContain('data-career');
    expect(JSON.stringify(page.props.children)).toContain('Career Graph is set up but not switched on. It will not look at any child until the school’s framework and the legal check are done.');
  });

  describe('with the switch on', () => {
    beforeAll(async () => {
      await switchTo(true);
    });

    it('the office lists every draft; a teacher and an accountant are refused by the module roles', async () => {
      const mine = await list(principal);
      expect(mine.status).toBe(200);
      expect(mine.body.suggestions.map((s: { studentName: string; state: string }) => [s.studentName, s.state])).toEqual([['Asha', 'draft'], ['Bela', 'draft']]);
      expect((await list(teacher)).status).toBe(403);
      expect((await list(accountant)).status).toBe(403);
    });

    it('a decision needs a note: none, a blank one or a wrong decision changes nothing', async () => {
      for (const body of [{ decision: 'approved' }, { decision: 'approved', note: '   ' }, { decision: 'maybe', note: 'x' }]) {
        expect((await decide(principal, S1, body)).status).toBe(400);
      }
      expect((await db.pg.query(`select state from career_suggestions where suggestion_id = $1`, [S1])).rows[0].state).toBe('draft');
      expect(await audit('career.suggestion_decided')).toHaveLength(0);
    });

    it('a teacher or a parent cannot see a draft, by the route or by going to the table', async () => {
      for (const who of [teacher, otherTeacher, parent, accountant]) expect((await run(who, `select suggestion_id from career_suggestions`)).rows, who.role).toEqual([]);
      expect((await decide(teacher, S1, { decision: 'approved', note: 'Fits.' })).status).toBe(403);
      // A teacher going to the table cannot decide either.
      expect((await run(teacher, `update career_suggestions set state = 'approved', decided_by = $2, decided_at = now(), decision_note = 'x' where suggestion_id = $1`, [S1, TEACHER])).rowCount).toBe(0);
    });

    it('approval with a note stores the decider and audits it without the child or the words', async () => {
      const done = await decide(principal, S1, { decision: 'approved', note: 'Matches her own marks.' });
      expect(done).toMatchObject({ status: 200, body: { ok: true } });
      const row = (await db.pg.query(`select state, decided_by, decision_note, decided_at from career_suggestions where suggestion_id = $1`, [S1])).rows[0];
      expect(row).toMatchObject({ state: 'approved', decided_by: PRINCIPAL, decision_note: 'Matches her own marks.' });
      expect(row.decided_at).not.toBeNull();
      const rows = await audit('career.suggestion_decided');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ actor_user_id: PRINCIPAL, actor_role: 'principal', target_id: S1, after_state: { decision: 'approved' } });
      expect(JSON.stringify(rows[0])).not.toMatch(/Asha|Matches her/);
      // Decided once: a second decision is refused and the first stands.
      expect((await decide(admin, S1, { decision: 'rejected', note: 'No.' })).status).toBe(409);
      expect((await db.pg.query(`select state from career_suggestions where suggestion_id = $1`, [S1])).rows[0].state).toBe('approved');
    });

    it('rejection with a note works for the school admin', async () => {
      expect((await decide(admin, S2, { decision: 'rejected', note: 'Not enough to go on.' })).status).toBe(200);
      expect((await db.pg.query(`select state, decided_by from career_suggestions where suggestion_id = $1`, [S2])).rows[0]).toMatchObject({ state: 'rejected', decided_by: ADMIN });
    });

    it('a teacher reads an approved suggestion of their own class only; never a rejected one or another class’s', async () => {
      expect((await run(teacher, `select suggestion_id from career_suggestions`)).rows.map((r: { suggestion_id: string }) => r.suggestion_id)).toEqual([S1]);
      expect((await run(otherTeacher, `select suggestion_id from career_suggestions`)).rows).toEqual([]);
      expect((await run(parent, `select suggestion_id from career_suggestions`)).rows).toEqual([]);
    });

    it('a counsellor note is added in the person’s name, audited without its words, and never edited', async () => {
      expect((await addNote(principal, { studentId: ASHA })).status).toBe(400);
      expect((await addNote(teacher, { studentId: ASHA, body: 'x' })).status).toBe(403);
      const done = await addNote(admin, { studentId: ASHA, body: 'Likes to draw; talk about design streams.' });
      expect(done.status).toBe(201);
      const note = (await db.pg.query(`select author_user_id, student_id from career_counsellor_notes where note_id = $1`, [done.body.noteId])).rows[0];
      expect(note).toMatchObject({ author_user_id: ADMIN, student_id: ASHA });
      const rows = await audit('career.note_added');
      expect(rows).toHaveLength(1);
      expect(JSON.stringify(rows[0])).not.toMatch(/draw/);
      await expect(run(admin, `update career_counsellor_notes set body = 'changed'`)).rejects.toThrow();
      await expect(run(admin, `delete from career_counsellor_notes`)).rejects.toThrow();
      // A note in another person's name is refused by the database.
      await expect(run(admin, `insert into career_counsellor_notes (school_id, student_id, author_user_id, body) values ($1, $2, $3, 'x')`, [A, ASHA, PRINCIPAL])).rejects.toThrow();
      // Teachers and parents read no note.
      expect((await run(teacher, `select 1 from career_counsellor_notes`)).rows).toEqual([]);
      expect((await run(parent, `select 1 from career_counsellor_notes`)).rows).toEqual([]);
    });

    it('another school reads nothing and decides nothing of this one’s', async () => {
      expect((await list(elsewhere)).body.suggestions).toEqual([]);
      expect((await run(elsewhere, `select 1 from career_suggestions`)).rows).toEqual([]);
      expect((await run(elsewhere, `select 1 from career_counsellor_notes`)).rows).toEqual([]);
      expect((await decide(elsewhere, S2, { decision: 'approved', note: 'x' })).status).toBe(404);
      expect((await run(elsewhere, `select 1 from audit_log where event_action like 'career.%'`)).rows).toEqual([]);
    });

    it('a school role reads an adopted framework and its clusters, never a draft one, and writes none', async () => {
      expect((await run(principal, `select name from career_frameworks`)).rows).toEqual([{ name: 'Test framework' }]);
      expect((await run(principal, `select name from career_clusters`)).rows).toEqual([{ name: 'Test cluster' }]);
      await expect(run(principal, `insert into career_frameworks (name, source_url, read_on) values ('x', 'https://example.test', '2026-12-01')`)).rejects.toThrow();
    });

    it('a decided suggestion’s child, cluster and evidence never change', async () => {
      await expect(db.pg.query(`update career_suggestions set evidence = '[]'::jsonb where suggestion_id = $1`, [S2])).rejects.toThrow();
    });
  });

  it('switching it off again blocks everything again', async () => {
    await switchTo(false);
    expect((await list(principal)).status).toBe(409);
  });
});
