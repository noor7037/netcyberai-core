import { randomUUID } from 'crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { cleanWrong } from '@/components/family/book/messages';
import { ACCESS_COOKIE } from '@/lib/auth/cookies';
import { signAccessToken } from '@/lib/auth/jwt';
import { closeContentReport, loadContentReports, readCloseTarget, readContentReports, REPORT_CLOSED_ACTION, REPORTS_VIEWED_ACTION } from '@/lib/control/content-reports';
import { MARKS_A_DAY, readTarget } from '@/lib/family/content-reports';

// "This is wrong" (C649): a child marks an answer or a lesson with one tap, and staff read only what was marked, through
// two functions that name no child. On the real migrations (PGlite). Made-up people only.

const LESSON = 'u.c10.science.jesc1.ch09';
const A = 'f6490000-0000-4000-8000-0000000000a1';
const B = 'f6490000-0000-4000-8000-0000000000b1';
const K10 = 'f6490000-0000-4000-8000-0000000000c1';
const K9 = 'f6490000-0000-4000-8000-0000000000c2';
const KB = 'f6490000-0000-4000-8000-0000000000c3';
const CHAT = 'f6490000-0000-4000-8000-0000000000d1';
const CHAT_B = 'f6490000-0000-4000-8000-0000000000d2';
const ASKED = 'f6490000-0000-4000-8000-0000000000e1';
const ANSWER = 'f6490000-0000-4000-8000-0000000000e2';
const ANSWER_B = 'f6490000-0000-4000-8000-0000000000e3';
const FOUNDER = randomUUID();
const actor = { userId: FOUNDER, role: 'super_admin' as const };

type Tx = { query: (s: string, p?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, p: unknown[] = []) => (await db.pg.query(sql, p)).rows;
const as = <T>(role: string, fn: (tx: Tx) => Promise<T>, account?: string, child?: string): Promise<T> =>
  db.pg.transaction(async (tx: Tx) => {
    if (account) await tx.query(`select set_config('app.current_account_id', $1, true)`, [account]);
    if (child) await tx.query(`select set_config('app.current_child_id', $1, true)`, [child]);
    await tx.query(`set local role ${role}`);
    return fn(tx);
  });
const mark = async (account: string, child: string, body: unknown) => {
  const { signFamilySession } = await import('@/lib/family/session');
  const cookie = `ncf_session=${await signFamilySession({ accountId: account, tokenVersion: 0, sessionId: 's1' })}; ncf_child=${child}`;
  const { POST } = await import('@/app/api/family/report/route');
  return POST(new NextRequest('http://localhost/api/family/report', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) }));
};

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-content-reports-0123456789abcd';
  await db.pg.exec(`
    insert into users (user_id, school_id, email, role, display_name, is_active) values ('${FOUNDER}', null, 'founder@example.invalid', 'super_admin', 'Farid Founder', true);
    insert into family.accounts (account_id, email) values ('${A}', 'marks.a@example.org'), ('${B}', 'marks.b@example.org');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${A}', 'study_core', true, 'parent_tap', 'v1'), ('${B}', 'study_core', true, 'parent_tap', 'v1');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
      ('${K10}', '${A}', 'Meera', 10, 'CBSE', 'en', 'en', 'IN-UP'), ('${K9}', '${A}', 'Neel', 9, 'CBSE', 'hi', 'hi', 'IN-UP'), ('${KB}', '${B}', 'Kabir', 10, 'CBSE', 'en', 'en', 'IN-RJ');
    insert into family.tutor_conversations (conversation_id, account_id, child_id, subject, title, turn_count) values
      ('${CHAT}', '${A}', '${K10}', 'science', 'Why is the sky blue?', 1), ('${CHAT_B}', '${B}', '${KB}', 'science', 'What is a lens?', 1);
    insert into family.tutor_messages (message_id, conversation_id, account_id, child_id, role, body) values ('${ASKED}', '${CHAT}', '${A}', '${K10}', 'child', 'Meera asks: why is the sky blue?');
    insert into family.tutor_messages (message_id, conversation_id, account_id, child_id, role, blocks) values
      ('${ANSWER}', '${CHAT}', '${A}', '${K10}', 'tutor', '[{"type":"explanation","title":"The sky","idea":"The sky is blue because of the sea.","paragraphs":["[CHILD], look up."]}]'),
      ('${ANSWER_B}', '${CHAT_B}', '${B}', '${KB}', 'tutor', '[{"type":"explanation","title":"A lens","idea":"A lens bends light.","paragraphs":[]}]');
  `);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

describe('what the phone may send', () => {
  it('an answer by its id, or a lesson by its chapter and id; never both, and nothing else', () => {
    expect(readTarget({ messageId: ANSWER })).toEqual({ messageId: ANSWER });
    expect(readTarget({ chapterKey: LESSON, topicId: 't01' })).toEqual({ topicKey: `${LESSON}.t01` });
    for (const bad of [{}, { messageId: 'x' }, { messageId: ANSWER, chapterKey: LESSON, topicId: 't01' }, { chapterKey: LESSON }, { chapterKey: 'cbse.c10.science', topicId: 't01' }, { chapterKey: LESSON, topicId: 't1' }]) expect(readTarget(bad), JSON.stringify(bad)).toBeNull();
    expect(cleanWrong({ chapter: LESSON, topic: 't02' })).toEqual({ chapterKey: LESSON, topicId: 't02' });
    for (const bad of [{ chapter: '<b>', topic: 't02' }, { chapter: LESSON, topic: 'overview' }]) expect(cleanWrong(bad)).toBeNull();
  });
  it('the lesson reader shows the button only where the app can send it, and says what happened', () => {
    const reader = readFileSync(path.join(process.cwd(), 'reader/reader.js'), 'utf8');
    expect(reader).toContain("if (!S.host || !S.canReport) return '';");
    expect(reader).toContain("post({ type: 'wrong', chapter: S.ch.chapter_key, topic: id })");
    expect(reader).toContain("setWrong(m.chapter, m.topic, m.ok === true ? 'sent' : 'failed')");
    // Kept by chapter as well as lesson: every chapter has a t01.
    expect(reader).toContain("(S.wrong || {})[`${S.ch.chapter_key}.${tp.id}`]");
  });
});

describe('a child marks something wrong', () => {
  it('once for an answer and once for a lesson; a second tap adds nothing', async () => {
    for (const body of [{ messageId: ANSWER }, { messageId: ANSWER }, { chapterKey: LESSON, topicId: 't01' }, { chapterKey: LESSON, topicId: 't01' }]) expect((await mark(A, K10, body)).status).toBe(200);
    expect((await mark(B, KB, { chapterKey: LESSON, topicId: 't01' })).status).toBe(200);
    expect((await mark(B, KB, { messageId: ANSWER_B })).status).toBe(200);
    expect(await q(`select message_id, topic_key, lang from family.content_reports where child_id = $1 order by message_id nulls last`, [K10])).toEqual([
      { message_id: ANSWER, topic_key: null, lang: 'en' },
      { message_id: null, topic_key: `${LESSON}.t01`, lang: 'en' },
    ]);
  });

  it('refuses another child’s answer, the child’s own question, another class’s lesson, a lesson that is not there, and nonsense', async () => {
    const before = await q(`select count(*)::int n from family.content_reports`);
    expect((await mark(A, K10, { messageId: ANSWER_B })).status).toBe(404);
    expect((await mark(A, K9, { messageId: ANSWER })).status).toBe(404);
    expect((await mark(A, K10, { messageId: ASKED })).status).toBe(404);
    expect((await mark(A, K9, { chapterKey: LESSON, topicId: 't01' })).status).toBe(404);
    expect((await mark(A, K10, { chapterKey: LESSON, topicId: 't99' })).status).toBe(404);
    expect((await mark(A, K10, { note: 'it is wrong' })).status).toBe(400);
    expect(await q(`select count(*)::int n from family.content_reports`)).toEqual(before);
  });

  it('needs the parent’s study consent, and stops at the day’s limit', async () => {
    await db.pg.query(`insert into family.consents (account_id, purpose, granted, verification_method, notice_version, created_at) values ($1, 'study_core', false, 'parent_tap', 'v1', now() + interval '1 second')`, [B]);
    expect((await mark(B, KB, { chapterKey: LESSON, topicId: 't02' })).status).toBe(403);
    await db.pg.query(`insert into family.content_reports (account_id, child_id, topic_key, lang) select $1, $2, 'u.c9.science.fill.ch' || lpad(i::text, 2, '0') || '.t01', 'hi' from generate_series(1, $3::int) i`, [A, K9, MARKS_A_DAY]);
    const full = await as('family_app', async (tx) => (await import('@/lib/family/content-reports')).markWrong(tx as never, { accountId: A, childId: K9, child: { board: 'CBSE', stateCode: 'IN-UP', classLevel: 10 }, lang: 'hi' }, { topicKey: `${LESSON}.t01` }), A);
    expect(full).toBe('report_limit');
    await db.pg.query(`delete from family.content_reports where child_id = $1`, [K9]);
  });
});

describe('who can reach the marks', () => {
  it('a family sees its own only, adds its own only, and changes or removes none; a child’s own phone that child only', async () => {
    expect((await as('family_app', (tx) => tx.query(`select distinct account_id from family.content_reports`), A)).rows).toEqual([{ account_id: A }]);
    expect((await as('family_app', (tx) => tx.query(`select 1 from family.content_reports`), A, K9)).rows).toEqual([]);
    await expect(as('family_app', (tx) => tx.query(`insert into family.content_reports (account_id, child_id, topic_key, lang) values ($1, $2, $3, 'en')`, [B, KB, `${LESSON}.t05`]), A)).rejects.toThrow(/row-level security/);
    await expect(as('family_app', (tx) => tx.query(`insert into family.content_reports (account_id, child_id, message_id, lang) values ($1, $2, $3, 'en')`, [A, K10, ANSWER_B]), A)).rejects.toThrow(/foreign key/);
    for (const sql of [`update family.content_reports set lang = 'hi'`, `delete from family.content_reports`]) await expect(as('family_app', (tx) => tx.query(sql), A), sql).rejects.toThrow(/permission denied/);
    await expect(as('family_app', (tx) => tx.query(`select family.control_content_reports()`), A)).rejects.toThrow(/permission denied/);
  });

  it('no other role reads the table; only the platform role may call the two functions', async () => {
    for (const role of ['app_user', 'nca_super', 'anon', 'authenticated', 'service_role']) await expect(as(role, (tx) => tx.query(`select 1 from family.content_reports`)), role).rejects.toThrow(/permission denied/);
    for (const role of ['app_user', 'anon', 'authenticated', 'service_role', 'family_app']) {
      await expect(as(role, (tx) => tx.query(`select family.control_content_reports()`)), role).rejects.toThrow(/permission denied/);
      await expect(as(role, (tx) => tx.query(`select family.control_close_content_report(null, 'x')`)), role).rejects.toThrow(/permission denied/);
    }
  });
});

describe('what a teacher sees in Control', () => {
  it('the lesson with how many children, and the answer; no name, email, account, child or question; the look is audited', async () => {
    const r = await as('nca_super', (tx) => loadContentReports(tx as never, actor, 'en'));
    expect(r.lessons).toEqual([expect.objectContaining({ topicKey: `${LESSON}.t01`, children: 2, classLevel: 10, subject: 'science', title: expect.any(String) })]);
    expect(r.answers.map((a) => [a.subject, a.classLevel, a.blocks[0].title]).sort()).toEqual([['science', 10, 'A lens'], ['science', 10, 'The sky']]);
    expect(r.answersTotal).toBe(2);
    const raw = JSON.stringify((await as('nca_super', (tx) => tx.query(`select family.control_content_reports() r`))).rows);
    expect(raw).not.toMatch(/Meera|Kabir|example\.org|why is the sky/i);
    for (const id of [A, B, K10, KB, ANSWER, CHAT]) expect(raw).not.toContain(id);
    const [seen] = await q(`select actor_user_id, school_id, after_state from audit_log where event_action = $1`, [REPORTS_VIEWED_ACTION]);
    expect(seen).toMatchObject({ actor_user_id: FOUNDER, school_id: null, after_state: { lessons: 1, answers: expect.any(Array) } });
  });

  it('keeps only well formed rows', () => {
    expect(readContentReports(null, 'en')).toEqual({ lessons: [], answers: [], answersTotal: 0 });
    expect(readContentReports({ lessons: [{ topic_key: '<b>', children: 1, last_at: '2026-12-20' }], answers: [{ report_id: 'x', subject: 'science', created_at: '2026-12-20' }] }, 'en')).toEqual({ lessons: [], answers: [], answersTotal: 0 });
    for (const bad of [null, {}, { topicKey: 'x' }, { reportId: 'x' }, { reportId: ANSWER, topicKey: `${LESSON}.t01` }]) expect(readCloseTarget(bad)).toBeNull();
  });

  it('dealt with: one answer goes, or every mark on one lesson; nothing else; each is audited; a second tap finds none', async () => {
    const [{ report_id: id }] = await q(`select report_id from family.content_reports where message_id = $1`, [ANSWER]);
    expect(await as('nca_super', (tx) => closeContentReport(tx as never, actor, { reportId: id }))).toBe(true);
    expect(await as('nca_super', (tx) => closeContentReport(tx as never, actor, { reportId: id }))).toBe(false);
    expect((await q(`select count(*)::int n from family.content_reports`))[0].n).toBe(3);
    expect(await as('nca_super', (tx) => closeContentReport(tx as never, actor, { topicKey: `${LESSON}.t01` }))).toBe(true);
    expect(await q(`select message_id from family.content_reports`)).toEqual([{ message_id: ANSWER_B }]);
    // With neither, nothing goes.
    expect((await as('nca_super', (tx) => tx.query(`select family.control_close_content_report(null, null) n`))).rows).toEqual([{ n: 0 }]);
    expect((await q(`select after_state->>'marks' m from audit_log where event_action = $1 order by 1`, [REPORT_CLOSED_ACTION])).map((r: { m: string }) => r.m)).toEqual(['1', '2']);
    // It may be marked again if it is still wrong.
    expect((await mark(A, K10, { messageId: ANSWER })).status).toBe(200);
  });

  it('when the chat is deleted, its mark goes with it; when the child is removed, so do theirs', async () => {
    await as('family_app', (tx) => tx.query(`delete from family.tutor_conversations where conversation_id = $1`, [CHAT]), A);
    expect(await q(`select 1 from family.content_reports where child_id = $1`, [K10])).toEqual([]);
    await db.pg.query(`delete from family.children where child_id = $1`, [KB]);
    expect(await q(`select 1 from family.content_reports`)).toEqual([]);
  });

  it('the route: staff with the authenticator only', async () => {
    const { POST } = await import('@/app/api/control/content/reports/route');
    const send = async (aal: 'aal1' | 'aal2' | null, body: unknown, role = 'super_admin') => {
      const cookie = aal ? `${ACCESS_COOKIE}=${await signAccessToken({ sub: FOUNDER, role: role as never, schoolId: null, membershipId: null, tokenVersion: 0, aal, sessionId: randomUUID() })}` : '';
      return (await POST(new NextRequest('https://www.netcyberai.test/api/control/content/reports', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) }))).status;
    };
    expect(await send(null, { topicKey: `${LESSON}.t01` })).toBe(401);
    expect(await send('aal1', { topicKey: `${LESSON}.t01` })).toBe(403);
    expect(await send('aal2', { topicKey: `${LESSON}.t01` }, 'principal')).toBe(403);
    expect(await send('aal2', { topicKey: 'nope' })).toBe(400);
  });
});
