import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { schoolJobContextStatements } from '@/lib/auth/db';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { renderEmail } from '@/lib/email/templates';
import { jobQueue } from '@/lib/jobs/pg-queue';
import { assistantDay, eveningSummaryHandler, EVENING_JOB } from '@/lib/summary/job';
import { buildEveningSummary, isEmptySummary } from '@/lib/summary/evening';
import { dateWords, summarySections } from '@/lib/summary/words';
import { en } from '@/lib/i18n/messages/en';
import { hi } from '@/lib/i18n/messages/hi';

// The evening summary (C626): real counts for a seeded school, no student named, another school never counted, one email a
// principal a day, none when switched off, when the school is suspended or when there is nothing to say. Every name is made up.

const u = (n: number) => `c6260000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, S, C, E] = [u(1), u(2), u(3), u(4), u(5)];
const [P1, P2, P3, PB, PS, PC, PE] = [u(11), u(12), u(13), u(14), u(15), u(16), u(17)];
const [CL5A, CL6B, CLB] = [u(21), u(22), u(23)];
const DATE = '2026-12-15'; // a Tuesday
const NOW = new Date('2026-12-15T13:30:00Z'); // 19:00 in India
const SECRET = 'Zubin Secretname';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asSchool = <T>(schoolId: string, job: any, fn: (c: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    for (const s of schoolJobContextStatements(schoolId, job)) await tx.query(s.sql, s.params);
    return fn(tx);
  });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const platform = <T>(fn: (c: any) => Promise<T>): Promise<T> => db.pg.transaction(async (tx: any) => { await tx.query('set local role nca_super'); return fn(tx); });
const emails = async (school?: string) => (await db.pg.query(`select school_id, payload, idempotency_key from jobs where type = 'email.send' and payload ->> 'template' = 'evening_summary' ${school ? `and school_id = '${school}'` : ''} order by idempotency_key`)).rows;
const handler = () => eveningSummaryHandler({ asSchool, platform, queue: jobQueue, assistants: (s, now) => assistantDay(db.pg, s, now), now: () => NOW });
const job = (school: string) => ({ jobId: 'j', type: EVENING_JOB, payload: { date: DATE }, attempts: 1, maxAttempts: 5, schoolId: school, idempotencyKey: `summary.evening:${school}:${DATE}` });

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    set session_replication_role = replica;
    insert into schools (school_id, name, jurisdiction, is_test_fixture) values ('${A}', 'Asha Vidyalaya', 'IN-HR', true), ('${B}', 'Bela Public School', 'IN-HR', true), ('${S}', 'Suman School', 'IN-HR', true), ('${C}', 'Chitra School', 'IN-HR', true), ('${E}', 'Esha School', 'IN-HR', true);
    insert into school_entitlements (school_id, plan, access_mode) values ('${A}', 'standard', 'full'), ('${B}', 'standard', 'full'), ('${S}', 'standard', 'suspended'), ('${C}', 'standard', 'full'), ('${E}', 'standard', 'full')
      on conflict (school_id) do update set access_mode = excluded.access_mode;
    insert into users (user_id, school_id, email, role, display_name, is_active, ui_language, evening_summary_email) values
      ('${P1}', '${A}', 'p1@summary.invalid', 'principal', 'Priya One', true, null, true),
      ('${P2}', '${A}', 'p2@summary.invalid', 'principal', 'Pooja Two', true, 'hi', true),
      ('${P3}', '${A}', 'p3@summary.invalid', 'principal', 'Preeti Three', true, null, false),
      ('${u(18)}', '${A}', 'demo@demo-school.example.com', 'principal', 'Demo Four', true, null, true),
      ('${PB}', '${B}', 'pb@summary.invalid', 'principal', 'Bela Principal', true, null, true),
      ('${PS}', '${S}', 'ps@summary.invalid', 'principal', 'Suman Principal', true, null, true),
      ('${PC}', '${C}', 'pc@summary.invalid', 'principal', 'Chitra Principal', true, null, false),
      ('${PE}', '${E}', 'pe@summary.invalid', 'principal', 'Esha Principal', true, null, true);
    insert into classes (class_id, school_id, name, grade, section) values ('${CL5A}', '${A}', '5-A', '5', 'A'), ('${CL6B}', '${A}', '6-B', '6', 'B'), ('${CLB}', '${B}', '7-A', '7', 'A');
    insert into students (student_id, school_id, admission_no, name, class_id, status) values
      ('${u(31)}', '${A}', 'A1', '${SECRET}', '${CL5A}', 'active'), ('${u(32)}', '${A}', 'A2', 'Yamini Hidden', '${CL5A}', 'active'), ('${u(33)}', '${A}', 'A3', 'Xavier Hidden', '${CL5A}', 'active'),
      ('${u(34)}', '${A}', 'A4', 'Wasim Hidden', '${CL6B}', 'active'), ('${u(35)}', '${A}', 'A5', 'Vimla Hidden', '${CL6B}', 'active');
    insert into students (school_id, admission_no, name, class_id, status) select '${B}', 'B' || g, 'Other School Child ' || g, '${CLB}', 'active' from generate_series(1, 40) g;
    insert into attendance (school_id, student_id, class_id, date, status) values
      ('${A}', '${u(31)}', '${CL5A}', '${DATE}', 'absent'), ('${A}', '${u(32)}', '${CL5A}', '${DATE}', 'present'), ('${A}', '${u(33)}', '${CL5A}', '${DATE}', 'absent');
    insert into attendance (school_id, student_id, class_id, date, status) select '${B}', student_id, class_id, '${DATE}', 'present' from students where school_id = '${B}';
    insert into classes (class_id, school_id, name, grade, section) values ('${u(24)}', '${S}', '8-A', '8', 'A'), ('${u(25)}', '${C}', '9-A', '9', 'A');
    insert into students (student_id, school_id, admission_no, name, class_id, status) values ('${u(36)}', '${S}', 'S1', 'Sameer Hidden', '${u(24)}', 'active'), ('${u(37)}', '${C}', 'C1', 'Chetan Hidden', '${u(25)}', 'active');
    insert into attendance (school_id, student_id, class_id, date, status) values ('${S}', '${u(36)}', '${u(24)}', '${DATE}', 'present'), ('${C}', '${u(37)}', '${u(25)}', '${DATE}', 'absent');
    insert into subjects (subject_id, school_id, name) values ('${u(41)}', '${A}', 'Maths');
    insert into homework (school_id, subject_id, title, due_date, created_by, created_at) values ('${A}', '${u(41)}', 'Chapter one sums', '2026-12-16', '${P1}', '2026-12-15T05:00:00Z'), ('${A}', '${u(41)}', 'Older work', '2026-12-16', '${P1}', '2026-12-14T05:00:00Z');
    insert into memberships (membership_id, user_id, school_id, role) values ('${u(51)}', '${P1}', '${A}', 'principal'), ('${u(52)}', '${PB}', '${B}', 'principal');
    insert into mcp_clients (client_id, client_name, redirect_uris, first_used_at) values ('mcp_${'C'.repeat(32)}', 'Claude', array['https://claude.ai/api/mcp/auth_callback'], now());
    insert into mcp_grants (grant_id, user_id, membership_id, school_id, role, client_id, client_name, scope, expires_at) values
      ('${u(61)}', '${P1}', '${u(51)}', '${A}', 'principal', 'mcp_${'C'.repeat(32)}', 'Claude', 'read', now() + interval '90 days'),
      ('${u(62)}', '${PB}', '${u(52)}', '${B}', 'principal', 'mcp_${'C'.repeat(32)}', 'Claude', 'read', now() + interval '90 days');
    insert into mcp_calls (grant_id, school_id, tool, routes, outcome, created_at) values
      ('${u(61)}', '${A}', 'read', array['GET fees/overdue'], 'ok', '2026-12-15T10:00:00Z'), ('${u(61)}', '${A}', 'list', array['GET students'], 'ok', '2026-12-15T11:00:00Z'),
      ('${u(61)}', '${A}', 'find', '{}', 'refused', '2026-12-15T12:00:00Z'), ('${u(61)}', '${A}', 'read', array['GET fees/x'], 'ok', '2026-12-10T12:00:00Z'),
      ('${u(62)}', '${B}', 'read', array['GET exams/z'], 'ok', '2026-12-15T10:00:00Z');
    set session_replication_role = origin;
  `);
}, 120_000);
afterAll(async () => db?.stop());

const summaryOf = async (school: string) => {
  const assistants = await assistantDay(db.pg, school, NOW); // read before the school's session opens: the test database serves one session at a time
  return asSchool(school, EVENING_JOB, async (c) => buildEveningSummary(c, school, DATE, { userId: '00000000-0000-0000-0000-000000000000', entitlements: await loadEntitlements(c, school), assistants, now: NOW }));
};

describe('what the summary counts', () => {
  it('real counts of the seeded school, by class label, never another school’s', async () => {
    const s = await summaryOf(A);
    expect(s.attendance).toEqual({ classes: 2, classesSaved: 1, students: 5, marked: 3, present: 1, absent: 2 });
    expect(s.classes.unsaved).toEqual(['6-B']);
    expect(s.classes.low).toEqual([{ label: '5-A', percent: 33 }]);
    expect(s.homeworkSet).toBe(1);
    expect(s.staff).toBeNull();
    expect(s.assistants).toMatchObject({ lookups: 3, refused: 1 });
    expect(s.assistants?.areas.map((a) => a.area).sort()).toEqual(['fees', 'students']);
    // School B has 40 students all present; none of that is in A's numbers.
    const b = await summaryOf(B);
    expect(b.attendance).toMatchObject({ classes: 1, students: 40, marked: 40, absent: 0 });
    expect(b.assistants).toMatchObject({ lookups: 1 });
  });

  it('names no student, in either language', async () => {
    const s = await summaryOf(A);
    for (const lang of ['en', 'hi'] as const) {
      const text = JSON.stringify(summarySections(lang, s)) + JSON.stringify(s);
      for (const name of [SECRET, 'Yamini', 'Xavier', 'Wasim', 'Vimla', 'Other School Child']) expect(text).not.toContain(name);
    }
  });

  it('leaves out what it cannot count and says nothing when there is nothing', async () => {
    const s = await summaryOf(E);
    expect(s.attendance).toBeNull();
    expect(isEmptySummary(s)).toBe(true);
    expect(summarySections('en', s)).toEqual([]);
  });

  it('every summary word has an English and a Hindi line', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('summary.'));
    expect(keys.length).toBeGreaterThan(20);
    for (const k of keys) expect((hi as Record<string, string>)[k], k).toBeTruthy();
  });
});

describe('the evening email', () => {
  it('one email a principal, in their language, with the links; none for a person who switched it off or has a made-up example.com address; counts only', async () => {
    await handler()(job(A));
    const rows = await emails(A);
    expect(rows.map((r: { idempotency_key: string }) => r.idempotency_key)).toEqual([`email.send:evening_summary:${A}:${DATE}:${P1}`, `email.send:evening_summary:${A}:${DATE}:${P2}`]);
    const [p1, p2] = rows.map((r: { payload: { to: string[]; data: Record<string, unknown> } }) => r.payload);
    expect(p1.to).toEqual(['p1@summary.invalid']);
    expect(p2.to).toEqual(['p2@summary.invalid']);
    expect(p1.data.lang).toBe('en');
    expect(p2.data.lang).toBe('hi');
    const one = renderEmail('evening_summary', p1.data, {});
    expect(one.subject).toContain('Asha Vidyalaya');
    expect(one.html).toContain('/app/my-day');
    expect(one.html).toContain('/app/summary');
    expect(one.text).toContain('Attendance saved for 1 of 2 classes');
    expect(one.text).toContain('6-B');
    expect(renderEmail('evening_summary', p2.data, {}).text).toContain('शाम का सारांश');
    for (const body of [one.html, one.text, JSON.stringify(rows)]) {
      for (const name of [SECRET, 'Yamini', 'Xavier', 'Wasim', 'Vimla']) expect(body).not.toContain(name);
    }
  });

  it('a second run the same day queues nothing new', async () => {
    await handler()(job(A));
    expect(await emails(A)).toHaveLength(2);
  });

  it('another school’s principal gets only that school’s own', async () => {
    await handler()(job(B));
    const rows = await emails(B);
    expect(rows).toHaveLength(1);
    expect(rows[0].payload.to).toEqual(['pb@summary.invalid']);
    expect(JSON.stringify(rows[0].payload)).not.toContain('6-B');
  });

  it('a suspended school, a school whose only principal switched it off and a school with nothing to say get none', async () => {
    // S and C do have a day to report (a class marked), so only the rule keeps their email back.
    expect((await summaryOf(S)).attendance).toMatchObject({ marked: 1 });
    expect((await summaryOf(C)).attendance).toMatchObject({ marked: 1 });
    for (const school of [S, C, E]) await handler()(job(school));
    expect(await emails(S)).toHaveLength(0);
    expect(await emails(C)).toHaveLength(0);
    expect(await emails(E)).toHaveLength(0);
  });

  it('refuses a day that has not begun in India', async () => {
    await expect(handler()({ ...job(A), payload: { date: '2026-12-16' } })).rejects.toThrow(/not begun/);
    expect(dateWords('en', DATE)).toContain('2026');
  });
});
