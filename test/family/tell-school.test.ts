import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// One parent app (C689), on the real schema through the real pool.
//   1. Leave: told for the guardian's own child from today on, once a day; the class's teacher and the office see it
//      beside the child's name, another class's teacher never; taken back by the same guardian only.
//   2. A complaint: goes to the principal with a time to answer by and the same reminder; the parent reads the school's
//      answer, never its notes; three open at most.
//   3. Coming or not to an event the child's class or the whole school was invited to, newest kept.
//   4. Refused: another child, another school's rows, a part the school switched off, a staff or family session.
//   5. An old parent login makes a code for its own guardian only, never the app's own guardian session or staff.

const A = 'e9000000-0000-4000-8000-00000000000a';
const PRINCIPAL = 'e9000000-0000-4000-8000-0000000000a1';
const TEACHER = 'e9000000-0000-4000-8000-0000000000a2';
const TEACHER_6B = 'e9000000-0000-4000-8000-0000000000a3';
const P1 = 'e9000000-0000-4000-8000-0000000000e1'; // guardian of S1, linked from the app
const P2 = 'e9000000-0000-4000-8000-0000000000e2'; // guardian of S2, with an old parent login
const S1 = 'e9000000-0000-4000-8000-0000000005a1';
const S2 = 'e9000000-0000-4000-8000-0000000005a2';
const C6A = 'e9000000-0000-4000-8000-0000000000c6';
const C6B = 'e9000000-0000-4000-8000-0000000000c7';
const E = (n: number) => `e9000000-0000-4000-8000-0000000002${n.toString().padStart(2, '0')}`;
const ACCOUNT = 'f9000000-0000-4000-8000-0000000000a1';
const CHILD = 'f9000000-0000-4000-8000-0000000000c1';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
let link = '';
let today = '';
const claims = { accountId: ACCOUNT, tokenVersion: 0 };
const q = async (sql: string, p: unknown[] = []) => (await db.pg.query(sql, p)).rows;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = (role: string, user: string, fn: (c: any) => Promise<any>): Promise<any> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (c: any) => {
    await c.query(`set local role app_user`);
    for (const [k, v] of Object.entries({ 'app.current_tenant_id': A, 'app.current_role': role, 'app.current_user_id': user })) await c.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(c);
  });
const plus = (days: number) => new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const school = () => import('@/lib/family/school');
const jobs: { type: string; runAt?: Date }[] = [];

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  today = (await import('@/lib/time/india')).indiaDate();
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction, is_test_fixture) values ('${A}', 'School A', 'IN-HR', false);
    insert into users (user_id, school_id, email, role, display_name, is_active) values
      ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Priya Principal', true),
      ('${TEACHER}', '${A}', 't@a.invalid', 'teacher', 'Tara Teacher', true),
      ('${TEACHER_6B}', '${A}', 't6b@a.invalid', 'teacher', 'Tanvi Teacher', true),
      ('${P2}', '${A}', 'p2@login.netcyberai.com', 'parent', 'Meera Shah', true);
    insert into memberships (user_id, school_id, role, is_active) values ('${PRINCIPAL}', '${A}', 'principal', true), ('${TEACHER}', '${A}', 'teacher', true), ('${TEACHER_6B}', '${A}', 'teacher', true), ('${P2}', '${A}', 'parent', true);
    insert into classes (class_id, school_id, name, grade, section, class_teacher_id) values ('${C6A}', '${A}', '6-A', '6', 'A', '${TEACHER}'), ('${C6B}', '${A}', '6-B', '6', 'B', '${TEACHER_6B}');
    insert into students (student_id, school_id, admission_no, name, class_id, status) values ('${S1}', '${A}', 'A-1', 'Aarav Kumar', '${C6A}', 'active'), ('${S2}', '${A}', 'A-2', 'Bina Shah', '${C6B}', 'active');
    insert into parents (parent_id, school_id, name, phone, relation) values ('${P1}', '${A}', 'Rajesh Kumar', '9800000001', 'Father'), ('${P2}', '${A}', 'Meera Shah', '9800000002', 'Mother');
    insert into parent_student_map (school_id, parent_id, student_id) values ('${A}', '${P1}', '${S1}'), ('${A}', '${P2}', '${S2}');
    insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version) select '${A}', s, 'core_records', true, 'school_attested', 'v1' from unnest(array['${S1}', '${S2}']::uuid[]) s;
    insert into school_module_entitlements (school_id, module_id, enabled, source) select '${A}', m, true, 'plan' from unnest(array['attendance', 'complaints', 'events']) m on conflict (school_id, module_id) do update set enabled = true;
    insert into school_events (event_id, school_id, title, held_on, details, class_ids, status, created_by, invited_by, invited_at, cancelled_by, cancelled_at) values
      ('${E(1)}', '${A}', 'Science fair', current_date + 5, 'x', array['${C6A}']::uuid[], 'invited', '${PRINCIPAL}', '${PRINCIPAL}', now(), null, null),
      ('${E(2)}', '${A}', 'Annual day', current_date + 10, 'x', '{}', 'invited', '${PRINCIPAL}', '${PRINCIPAL}', now(), null, null),
      ('${E(3)}', '${A}', 'Only 6-B', current_date + 4, 'x', array['${C6B}']::uuid[], 'invited', '${PRINCIPAL}', '${PRINCIPAL}', now(), null, null),
      ('${E(4)}', '${A}', 'Called off', current_date + 7, 'x', '{}', 'cancelled', '${PRINCIPAL}', '${PRINCIPAL}', now(), '${PRINCIPAL}', now()),
      ('${E(5)}', '${A}', 'Last week', current_date - 7, 'x', '{}', 'invited', '${PRINCIPAL}', '${PRINCIPAL}', now(), null, null);
    insert into family.accounts (account_id, email) values ('${ACCOUNT}', 'parent@example.org');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values ('${CHILD}', '${ACCOUNT}', 'Aarav', 6, 'CBSE', 'en', 'en', 'IN-HR');
  `);
  const { issueConnectCode, redeemConnectCode } = await import('@/lib/school-link');
  const { withFamilyContext } = await import('@/lib/auth/db');
  const { setChildLinks } = await school();
  const issued = await as('principal', PRINCIPAL, (c) => issueConnectCode(c, { userId: PRINCIPAL, role: 'principal', schoolId: A }, P1));
  link = (await withFamilyContext(claims, (c) => redeemConnectCode(c, ACCOUNT, issued.code)))!.linkId;
  await withFamilyContext(claims, (c) => setChildLinks(c, ACCOUNT, link, [S1], [{ studentId: S1, childId: CHILD }]));
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

describe('a parent tells the school about leave (C689)', () => {
  const tell = async (from: string, to = from, studentId = S1, reason: 'sick' | 'family' | 'other' = 'sick') => (await school()).tellSchoolLeave(claims, link, { studentId, from, to, reason });
  const told = async () => (await school()).toldSchool(claims, link, S1);
  const roster = async (user: string, role: string, classId: string) => {
    const { getAttendanceRoster } = await import('@/lib/attendance/attendance');
    return as(role, user, async (c) => (await getAttendanceRoster(c, { schoolId: A, classId, date: today, today })) as { student_id: string; leave_told: string | null }[]);
  };

  it('takes days from today for the guardian’s own child, once a day', async () => {
    expect(await tell(plus(-1))).toBe('bad_days');
    expect(await tell(plus(61))).toBe('bad_days');
    expect(await tell(plus(3), plus(1))).toBe('bad_days');
    expect(await tell(today, plus(31))).toBe('bad_days');
    expect(await tell(today, today, S2)).toBe('not_found');
    expect(await tell(today, plus(1))).toBe('recorded');
    expect(await tell(plus(1), plus(2), S1, 'family')).toBe('already');
    expect(await told()).toMatchObject({ leave: [{ from: today, to: plus(1), reason: 'sick' }], complaints: [] });
    expect(await q(`select actor_user_id, actor_role::text as role, after_state from audit_log where event_action = 'student_leave.told'`)).toEqual([{ actor_user_id: null, role: 'parent', after_state: { student_id: S1, parent_id: P1 } }]);
  });

  it('is seen by the class’s own teacher and the office, never by another class’s teacher or a parent’s login', async () => {
    const seen = (user: string, role: string) => as(role, user, async (c) => (await c.query(`select student_id from student_leave_notes`)).rows.length);
    expect(await seen(TEACHER, 'teacher')).toBe(1);
    expect(await seen(PRINCIPAL, 'principal')).toBe(1);
    expect(await seen(TEACHER_6B, 'teacher')).toBe(0);
    expect(await seen(PRINCIPAL, 'accountant')).toBe(0);
    expect(await seen(P1, 'parent')).toBe(0);
    expect((await roster(TEACHER, 'teacher', C6A)).map((r: { student_id: string; leave_told: string | null }) => [r.student_id, r.leave_told])).toEqual([[S1, 'sick']]);
    // Telling is not marking.
    expect(await q(`select count(*)::int as n from attendance`)).toEqual([{ n: 0 }]);
  });

  it('is taken back by the same guardian, and then the teacher no longer sees it', async () => {
    const t = await told();
    const id = t === 'not_found' ? '' : t.leave![0].leaveId;
    expect(await (await school()).takeBackSchoolLeave(claims, link, E(9))).toBe('not_found');
    expect(await (await school()).takeBackSchoolLeave(claims, link, id)).toBe('withdrawn');
    expect(await (await school()).takeBackSchoolLeave(claims, link, id)).toBe('not_found');
    expect((await roster(TEACHER, 'teacher', C6A))[0].leave_told).toBeNull();
    expect(await tell(today)).toBe('recorded');
  });
});

describe('a parent raises a complaint (C689)', () => {
  const queue = { enqueue: async (_db: unknown, j: { type: string; runAt?: Date }) => void jobs.push(j) };
  const say = async (text: string, studentId = S1) => {
    const { raiseComplaint } = await import('@/lib/school-link');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return raiseComplaint(claims, link, { studentId, text }, queue as any);
  };

  it('goes to the principal with a time to answer by; never twice, never more than three open', async () => {
    expect(await say('The bus came late.', S2)).toBe('not_found');
    expect(await say('  ')).toBe('words');
    expect(await say('x'.repeat(601))).toBe('words');
    expect(await say(' The bus came late. ')).toBe('recorded');
    expect(await say('The bus came late.')).toBe('already');
    // Sent again after a first try that stopped half way: its own reminder is asked for again, by the same key.
    expect(new Set(jobs.splice(1).concat(jobs).map((j) => (j as unknown as { idempotencyKey: string }).idempotencyKey)).size).toBe(1);
    expect(await say('Two')).toBe('recorded');
    expect(await say('Three')).toBe('recorded');
    expect(await say('Four')).toBe('too_many');
    expect(jobs.map((j) => j.type)).toEqual(['complaint.escalate', 'complaint.escalate', 'complaint.escalate']);
    const { listComplaints } = await import('@/lib/complaints/complaints');
    const rows = await as('principal', PRINCIPAL, (c) => listComplaints(c, { userId: PRINCIPAL, role: 'principal', schoolId: A }));
    const bus = rows.find((r: { summary: string }) => r.summary === 'The bus came late.');
    expect(bus).toMatchObject({ source: 'family', owner: 'Priya Principal', guardian: 'Rajesh Kumar', child: 'Aarav Kumar', overdue: false, mayChange: true });
    expect(bus.events.map((e: { kind: string; by: string | null }) => [e.kind, e.by])).toEqual([['opened', null]]);
    // On the principal's day until somebody takes a step, though none is overdue.
    const { TODAY_PROVIDERS } = await import('@/lib/today/cards');
    const card = (type: string) => as('principal', PRINCIPAL, (c) => TODAY_PROVIDERS.find((p) => p.type === type)!.load(c, { schoolId: A, userId: PRINCIPAL, role: 'principal' } as never)) as Promise<{ count: number }[]>;
    expect([(await card('complaints-new'))[0]?.count, await card('complaints-overdue')]).toEqual([3, []]);
    // The words a parent typed stay out of the audit log.
    expect(JSON.stringify(await q(`select after_state from audit_log where event_action = 'complaint.opened'`))).not.toContain('bus');
  });

  it('shows the parent the school’s answer, never its own notes', async () => {
    const { closeComplaint, addNote } = (await import('@/lib/complaints/complaints')) as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>;
    const id = (await q(`select complaint_id from complaints where summary = 'Two'`))[0].complaint_id;
    const actor = { userId: PRINCIPAL, role: 'principal', schoolId: A };
    if (addNote) await as('principal', PRINCIPAL, (c) => addNote(c, actor, id, 'Inside note'));
    await as('principal', PRINCIPAL, (c) => closeComplaint(c, queue, actor, id, 'We have spoken to the driver.'));
    const t = await (await school()).toldSchool(claims, link, S1);
    const two = t === 'not_found' ? undefined : t.complaints!.find((c) => c.text === 'Two');
    expect(two).toMatchObject({ status: 'closed', answer: 'We have spoken to the driver.', closedOn: today });
    expect(JSON.stringify(t)).not.toMatch(/Inside note|Priya/);
  });
});

describe('a parent answers an invitation (C689)', () => {
  const say = async (eventId: string, a: 'yes' | 'no', studentId = S1) => (await school()).answerSchoolEvent(claims, link, { studentId, eventId, answer: a });

  it('for an event the child was invited to and still to come; the newest answer is kept', async () => {
    expect([await say(E(1), 'yes'), await say(E(1), 'no'), await say(E(2), 'yes')]).toEqual(['recorded', 'recorded', 'recorded']);
    expect([await say(E(3), 'yes'), await say(E(4), 'yes'), await say(E(5), 'yes'), await say(E(1), 'yes', S2)]).toEqual(['not_found', 'not_found', 'not_found', 'not_found']);
    expect(await q(`select event_id, answer from event_replies order by event_id`)).toEqual([{ event_id: E(1), answer: 'no' }, { event_id: E(2), answer: 'yes' }]);
    const child = (await (await school()).linkedSchool(claims, link, [S1]))!.children.find((c) => c.studentId === S1)!;
    expect(child.events!.map((e) => [e.eventId, e.answer])).toEqual([[E(1), 'no'], [E(4), null], [E(2), 'yes']]);
  });
});

describe('what is refused (C689)', () => {
  it('a part the school switched off is not drawn and takes nothing', async () => {
    await q(`update school_module_entitlements set enabled = false where school_id = $1`, [A]);
    const s = await school();
    expect(await s.toldSchool(claims, link, S1)).toEqual({ leave: null, complaints: null });
    expect(await s.tellSchoolLeave(claims, link, { studentId: S1, from: plus(5), to: plus(5), reason: 'sick' })).toBe('not_found');
    expect(await s.raiseSchoolComplaint(claims, link, { studentId: S1, text: 'Off' })).toBe('not_found');
    expect(await s.answerSchoolEvent(claims, link, { studentId: S1, eventId: E(1), answer: 'yes' })).toBe('not_found');
    const event = async () => (await s.linkedSchool(claims, link, [S1]))!.children.find((c) => c.studentId === S1)!.events![0].canAnswer;
    expect(await event()).toBe(false);
    await q(`update school_module_entitlements set enabled = true where school_id = $1`, [A]);
    expect(await event()).toBe(true);
  });

  it('a school that is paused, read-only or past its grace is told nothing, since nobody there could answer', async () => {
    const s = await school();
    for (const [mode, ends, open] of [['suspended', null, false], ['read_only', null, false], ['grace', '-1 day', false], ['grace', '5 days', true], ['full', null, true]] as const) {
      await q(`insert into school_entitlements (school_id, access_mode, grace_ends_at) values ($1, $2, now() + $3::interval) on conflict (school_id) do update set access_mode = excluded.access_mode, grace_ends_at = excluded.grace_ends_at`, [A, mode, ends]);
      const t = await s.toldSchool(claims, link, S1);
      expect([mode, t !== 'not_found' && t.complaints !== null]).toEqual([mode, open]);
    }
  });

  it('an open complaint stays on the parent’s list, however many closed ones are newer', async () => {
    const [{ parent_id: parent }] = await q(`select parent_id from complaints where summary = 'The bus came late.'`);
    await q(`insert into complaints (school_id, parent_id, student_id, source, summary, owner_id, due_at, created_at, status, closed_at, closed_by, closing_note)
             select $1, $2, $3, 'family', 'Later ' || n, $4, now(), now() + n * interval '1 minute', 'closed', now() + interval '1 hour', $4, 'Done' from generate_series(1, 6) n`, [A, parent, S1, PRINCIPAL]);
    const t = await (await school()).toldSchool(claims, link, S1);
    expect(t !== 'not_found' && t.complaints!.filter((c) => c.status === 'open').map((c) => c.text).sort()).toEqual(['The bus came late.', 'Three']);
  });

  it('a staff session cannot speak for a parent, and nobody writes the notes by hand', async () => {
    for (const sql of [`select public.guardian_leave_tell('${S1}', current_date, current_date, 'sick')`, `select * from public.guardian_complaint_open('${S1}', 'x')`, `select public.guardian_event_answer('${E(1)}', '${S1}', 'yes')`])
      await expect(as('principal', PRINCIPAL, (c) => c.query(sql))).rejects.toThrow(/guardian/);
    await expect(as('principal', PRINCIPAL, (c) => c.query(`update student_leave_notes set reason = 'other'`))).rejects.toThrow(/permission denied/);
  });

});

describe('an old parent login moves itself (C689)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const make = (role: string, user: string, hash: string, account?: string) => as(role, user, async (c: any) => {
    if (account) await c.query(`select set_config('app.current_account_id', $1, true)`, [account]);
    return (await c.query(`select public.parent_own_connect_code($1) as made`, [hash])).rows[0].made;
  });

  it('makes one code for its own guardian, good for a day, and the newest is the one that works', async () => {
    const { hashConnectCode, makeConnectCode, normalizeConnectCode, redeemConnectCode } = await import('@/lib/school-link');
    const { withFamilyContext } = await import('@/lib/auth/db');
    const first = makeConnectCode();
    const second = makeConnectCode();
    expect(await make('parent', P2, hashConnectCode(normalizeConnectCode(first) as string))).toBe(true);
    expect(await make('parent', P2, hashConnectCode(normalizeConnectCode(second) as string))).toBe(true);
    const open = await q(`select parent_id, created_by, expires_at <= now() + interval '1 day' as a_day from family_connect_codes where used_at is null and expires_at > now()`);
    expect(open).toEqual([{ parent_id: P2, created_by: P2, a_day: true }]);
    expect(await withFamilyContext(claims, (c) => redeemConnectCode(c, ACCOUNT, first))).toBeNull();
    expect((await withFamilyContext(claims, (c) => redeemConnectCode(c, ACCOUNT, second)))?.linkId).toBeTruthy();
  });

  it('is refused to staff, to the app’s own guardian session and to a guardian with no old login', async () => {
    await expect(make('principal', PRINCIPAL, 'h')).rejects.toThrow(/own login/);
    await expect(make('parent', P2, 'h', ACCOUNT)).rejects.toThrow(/own login/);
    expect(await make('parent', P1, 'h')).toBe(false);
  });
});

describe('a closed link (C689)', () => {
  it('tells the school nothing more', async () => {
    const s = await school();
    await q(`update family.school_links set revoked_at = now(), revoked_by = 'family' where link_id = $1`, [link]);
    expect(await s.toldSchool(claims, link, S1)).toBe('not_found');
    expect(await s.tellSchoolLeave(claims, link, { studentId: S1, from: plus(9), to: plus(9), reason: 'sick' })).toBe('not_found');
    expect(await s.raiseSchoolComplaint(claims, link, { studentId: S1, text: 'After' })).toBe('not_found');
  });
});
