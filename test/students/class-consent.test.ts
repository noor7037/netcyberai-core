import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { classConsent, consentClasses, FORM_VERSION, parseSignedForms, recordSignedForms, type SignedForm } from '@/lib/consent/class-consent';
import { recordConsentDecision } from '@/lib/consent/gate';
import { isUuid } from '@/lib/frameworks/custom-fields';

// Consent from signed forms, a class at a time (C687), on the whole real schema as app_user: the same rows and rules as
// the child's own page, for the ticked children only.
const id = (n: number, school = 'a') => `${school}8700000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = id(1);
const B = id(1, 'b');
const OFFICE = id(2);
const TEACHER = id(3);
const C5 = id(10);
const C6 = id(11);
const [ASHA, BILAL, CHARU, DEV, ESHA] = [21, 22, 23, 24, 25].map((n) => id(n));
const [P_ASHA, P_ASHA2, P_BILAL, P_CHARU, P_ESHA] = [31, 32, 33, 34, 35].map((n) => id(n));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(fn: (client: any) => Promise<T>, role = 'school_admin', user = OFFICE, school = A): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true), set_config('app.current_role', $2, true), set_config('app.current_user_id', $3, true)`, [school, role, user]);
    return fn(tx);
  });
const actor = { schoolId: A, userId: OFFICE, role: 'school_admin' as const };
const form = (studentId: string, parentId: string, more: Partial<SignedForm> = {}): SignedForm => ({ studentId, parentId, school: true, daily: false, afterNo: { school: false, daily: false }, ...more });
const save = (forms: SignedForm[], classId = C5) => as((c) => recordSignedForms(c, actor, classId, forms));
const list = (classId = C5) => as((c) => classConsent(c, A, classId));
const row = async (studentId: string) => (await list()).find((c) => c.studentId === studentId);
const ledger = async () => (await db.pg.query(`select student_id, purpose::text as purpose, granted, verification_method::text as method, evidence_ref, actor_user_id, notice_version from consent_ledger order by student_id, purpose::text`)).rows;
const status = async (studentId: string) => (await db.pg.query(`select status::text as s from students where student_id = $1`, [studentId])).rows[0].s;
const decide = (studentId: string, parentId: string, purpose: 'core_records' | 'operational_communication' | 'daily_pulse', granted: boolean) =>
  as((c) => recordConsentDecision(c, { schoolId: A, studentId, parentId, purpose, granted, actorUserId: OFFICE, actorRole: 'school_admin', noticeVersion: 'v1' }));

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-HR');
    insert into users (user_id, school_id, email, role, display_name) values ('${OFFICE}', '${A}', 'o@a.invalid', 'school_admin', 'Office'), ('${TEACHER}', '${A}', 't@a.invalid', 'teacher', 'Teacher');
    insert into classes (class_id, school_id, name, section) values ('${C5}', '${A}', '5', 'A'), ('${C6}', '${A}', '6', 'A');
  `);
}, 120_000);
beforeEach(async () => {
  await db.pg.exec(`set session_replication_role = replica;
    delete from consent_ledger where school_id = '${A}'; delete from audit_log where school_id = '${A}'; delete from parent_student_map where school_id = '${A}'; delete from parents where school_id = '${A}'; delete from students where school_id = '${A}';
    set session_replication_role = origin;
    insert into students (student_id, school_id, name, class_id, roll_no, status) values
      ('${ASHA}', '${A}', 'Asha', '${C5}', '2', 'pending_consent'), ('${BILAL}', '${A}', 'Bilal', '${C5}', '10', 'pending_consent'), ('${CHARU}', '${A}', 'Charu', '${C5}', '1', 'pending_consent'),
      ('${DEV}', '${A}', 'Dev', '${C5}', null, 'pending_consent'), ('${ESHA}', '${A}', 'Esha', '${C6}', '1', 'pending_consent');
    insert into parents (parent_id, school_id, name, phone, created_at) values
      ('${P_ASHA}', '${A}', 'Meena', '9000000001', now() - interval '2 day'), ('${P_ASHA2}', '${A}', 'Ravi', '9000000002', now() - interval '1 day'), ('${P_BILAL}', '${A}', 'Sana', '9000000003', now()),
      ('${P_CHARU}', '${A}', 'Tara', '9000000004', now()), ('${P_ESHA}', '${A}', 'Uma', '9000000005', now());
    insert into parent_student_map (school_id, parent_id, student_id) values
      ('${A}', '${P_ASHA}', '${ASHA}'), ('${A}', '${P_ASHA2}', '${ASHA}'), ('${A}', '${P_BILAL}', '${BILAL}'), ('${A}', '${P_CHARU}', '${CHARU}'), ('${A}', '${P_ESHA}', '${ESHA}');`);
});
afterAll(async () => {
  await db?.stop();
});

describe('the list', () => {
  it('each child of the class in roll order, with who can sign and what is on record', async () => {
    const got = await list();
    expect(got.map((c) => c.name)).toEqual(['Charu', 'Asha', 'Bilal', 'Dev']);
    expect(got[1]).toEqual({ studentId: ASHA, name: 'Asha', rollNo: '2', parents: [{ parentId: P_ASHA, name: 'Meena' }, { parentId: P_ASHA2, name: 'Ravi' }], closed: false, school: 'not_asked', daily: 'not_asked', noOn: null });
    expect(got[3]).toMatchObject({ parents: [], closed: false });
  });

  it('counts who waits in each class, and the children with no class; another school sees nothing', async () => {
    await db.pg.query(`update students set class_id = null where student_id = $1`, [DEV]);
    // On roll with no class and no consent on record: not on the waiting list the count links to, so not counted.
    await db.pg.exec(`set session_replication_role = replica; insert into students (student_id, school_id, name, status) values ('${id(26)}', '${A}', 'Farid', 'active'); set session_replication_role = origin;`);
    const got = await as((c) => consentClasses(c, A));
    expect(got).toEqual({ classes: [{ classId: C5, name: '5-A', children: 3, waiting: 3 }, { classId: C6, name: '6-A', children: 1, waiting: 1 }], noClass: 1 });
    expect(await as((c) => classConsent(c, A, C5), 'school_admin', OFFICE, B)).toEqual([]);
  });
});

describe('saving the ticked children', () => {
  it('confirms who signed, writes the consents and makes the child active; a child not ticked is untouched', async () => {
    expect(await save([form(ASHA, P_ASHA2), form(BILAL, P_BILAL, { daily: true })])).toEqual({ saved: [ASHA, BILAL], saidNo: [], notSaved: [] });
    const rows = await ledger();
    expect(rows.map((r: { student_id: string; purpose: string }) => [r.student_id, r.purpose])).toEqual([
      [ASHA, 'core_records'], [ASHA, 'operational_communication'],
      [BILAL, 'core_records'], [BILAL, 'daily_pulse'], [BILAL, 'operational_communication'],
    ]);
    expect(rows[0]).toMatchObject({ granted: true, method: 'school_attested', evidence_ref: `parent:${P_ASHA2}`, actor_user_id: OFFICE, notice_version: FORM_VERSION });
    const links = (await db.pg.query(`select parent_id, verification_status::text as s, verified_by from parent_student_map where school_id = $1 order by parent_id`, [A])).rows;
    expect(links.map((l: { s: string }) => l.s)).toEqual(['not_required', 'active', 'active', 'not_required', 'not_required']);
    expect(links[1].verified_by).toBe(OFFICE);
    expect([await status(ASHA), await status(BILAL), await status(CHARU)]).toEqual(['active', 'active', 'pending_consent']);
    expect(await row(ASHA)).toMatchObject({ school: 'yes', daily: 'not_asked', parents: [{ parentId: P_ASHA2 }, { parentId: P_ASHA }] });
  });

  it('leaves one audit row for each guardian confirmed, each consent and each child made active, with no name in them', async () => {
    await save([form(ASHA, P_ASHA)]);
    const audit = (await db.pg.query(`select event_action, before_state, after_state from audit_log where school_id = $1 order by event_action`, [A])).rows;
    expect(audit.map((a: { event_action: string }) => a.event_action)).toEqual(['consent.granted', 'consent.granted', 'guardian_verification.active', 'student.activated']);
    expect(JSON.stringify(audit)).not.toMatch(/Asha|Meena/);
  });

  it('saving the same children again changes nothing; the daily update can be added later', async () => {
    await save([form(ASHA, P_ASHA)]);
    const before = await ledger();
    expect(await save([form(ASHA, P_ASHA)])).toEqual({ saved: [ASHA], saidNo: [], notSaved: [] });
    expect(await ledger()).toEqual(before);
    await save([form(ASHA, P_ASHA, { school: false, daily: true })]);
    expect((await ledger()).length).toBe(before.length + 1);
  });

  it('the daily update is not recorded without the signed form', async () => {
    expect(await save([form(ASHA, P_ASHA, { school: false, daily: true })])).toEqual({ saved: [], saidNo: [], notSaved: [ASHA] });
    expect(await ledger()).toEqual([]);
    expect(await status(ASHA)).toBe('pending_consent');
  });

  it('an earlier “no” is shown, and becomes a yes only when the person ticking has seen it', async () => {
    await save([form(ASHA, P_ASHA), form(BILAL, P_BILAL)]);
    await decide(ASHA, P_ASHA, 'operational_communication', false);
    expect(await status(ASHA)).toBe('pending_consent');
    expect(await row(ASHA)).toMatchObject({ school: 'no', noOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
    expect(await save([form(ASHA, P_ASHA), form(CHARU, P_CHARU)])).toEqual({ saved: [CHARU], saidNo: [ASHA], notSaved: [] });
    expect(await status(ASHA)).toBe('pending_consent');
    // A “no” seen for the daily update says nothing about the school's two.
    expect(await save([form(ASHA, P_ASHA, { afterNo: { school: false, daily: true } })])).toMatchObject({ saved: [], saidNo: [ASHA] });
    expect(await save([form(ASHA, P_ASHA, { afterNo: { school: true, daily: false } })])).toMatchObject({ saved: [ASHA] });
    expect(await status(ASHA)).toBe('active');
  });

  it('refuses a child of another class, a guardian of another child, and a guardian the office withdrew', async () => {
    await db.pg.query(`update parent_student_map set verification_status = 'withdrawn' where parent_id = $1`, [P_CHARU]);
    expect(await row(CHARU)).toMatchObject({ parents: [], closed: true });
    expect(await save([form(ESHA, P_ESHA), form(ASHA, P_BILAL), form(CHARU, P_CHARU), form(BILAL, P_BILAL)])).toEqual({ saved: [BILAL], saidNo: [], notSaved: [ESHA, ASHA, CHARU] });
    expect(new Set((await ledger()).map((r: { student_id: string }) => r.student_id))).toEqual(new Set([BILAL]));
  });

  it('the database lets nobody but the office make a child active, whatever the screen sends', async () => {
    await expect(as((c) => recordSignedForms(c, { schoolId: A, userId: TEACHER, role: 'teacher' }, C5, [form(ASHA, P_ASHA)]), 'teacher', TEACHER)).resolves.toEqual({ saved: [], saidNo: [], notSaved: [ASHA] });
    expect(await ledger()).toEqual([]);
  });

  it('a class of 60 is saved together', async () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ s: id(100 + i), p: id(300 + i) }));
    await db.pg.exec(`insert into students (student_id, school_id, name, class_id, status) values ${many.map((m, i) => `('${m.s}', '${A}', 'Child ${i}', '${C5}', 'pending_consent')`).join(',')};
      insert into parents (parent_id, school_id, name, phone) values ${many.map((m, i) => `('${m.p}', '${A}', 'Parent ${i}', '91000${String(i).padStart(5, '0')}')`).join(',')};
      insert into parent_student_map (school_id, parent_id, student_id) values ${many.map((m) => `('${A}', '${m.p}', '${m.s}')`).join(',')};`);
    const started = Date.now();
    expect((await save(many.map((m) => form(m.s, m.p, { daily: true })))).saved).toHaveLength(60);
    expect(Date.now() - started).toBeLessThan(10_000);
    expect((await ledger()).length).toBe(180);
  });
});

describe('what the screen may send', () => {
  const child = { studentId: ASHA, parentId: P_ASHA, school: true };
  it('reads each ticked child once', () => {
    expect(parseSignedForms({ children: [child] }, isUuid)).toEqual([form(ASHA, P_ASHA)]);
  });
  it('refuses an empty list, a child twice, nothing ticked, and a list too long', () => {
    for (const children of [undefined, [], [child, child], [{ ...child, school: false }], [{ ...child, parentId: 'x' }], Array.from({ length: 201 }, (_, i) => ({ ...child, studentId: id(1000 + i) }))]) expect(parseSignedForms({ children }, isUuid)).toBeNull();
  });
});
