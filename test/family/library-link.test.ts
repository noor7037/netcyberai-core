import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { cleanChecked } from '@/components/family/book/messages';
import { NO_OFFERS, pickNextStep } from '@/lib/family/coach/pick';
import { readerTopicKey, scoreCheck, type ReaderChapter } from '@/lib/family/reader-library';

// The library link (docs/50 §1a): the chapter reader's books are the library. A finished topic check is scored on the
// server from the chapter file and kept as checked answers; the coach sees reader topics as approved content and a weak
// reader topic as weak. Class 10 Science chapter 9 end to end.

const CH = 'u.c10.science.jesc1.ch09';
const ch9 = JSON.parse(readFileSync(path.join(process.cwd(), 'reader/content/c10/science', `${CH}.json`), 'utf8')) as ReaderChapter;
const items = (topic: string) => ch9.topics.find((t) => t.id === topic)!.check!.items!;
// Every choice item answered right (or wrong: the next option), and each case part likewise.
const answersFor = (topic: string, right: boolean) =>
  items(topic).flatMap((it) =>
    it.type === 'case'
      ? (it.parts ?? []).map((p, i) => ({ id: `${it.id}#${i}`, choice: right ? p.answer : (p.answer + 1) % (p.options?.length ?? 4) }))
      : it.type === 'mcq' || it.type === 'ar'
        ? [{ id: it.id, choice: right ? it.answer! : (it.answer! + 1) % (it.options?.length ?? 4) }]
        : []
  );

describe('scoring a reader check', () => {
  it('keys a reader topic as chapter key and topic id, and refuses anything else', () => {
    expect(readerTopicKey(CH, 't01')).toBe(`${CH}.t01`);
    expect(readerTopicKey(CH, 't1')).toBeNull();
    expect(readerTopicKey(CH, '../t01')).toBeNull();
  });

  it('scores from the chapter file: right, wrong, case parts; unknown, repeated and out-of-range answers are left out', () => {
    const right = scoreCheck(ch9, 't01', answersFor('t01', true), 'en')!;
    expect(right.length).toBe(answersFor('t01', true).length);
    expect(right.every((s) => s.correct)).toBe(true);
    expect(right.some((s) => s.itemKey.includes('#'))).toBe(true);
    const wrong = scoreCheck(ch9, 't01', answersFor('t01', false), 'hi')!;
    expect(wrong.every((s) => !s.correct)).toBe(true);
    expect(wrong[0].shown).toMatch(/[ऀ-ॿ]/);
    const first = answersFor('t01', true)[0];
    const odd = scoreCheck(ch9, 't01', [first, first, { id: 'nope', choice: 0 }, { id: first.id.replace('q1', 'q2'), choice: 9 }, { id: 't02-q1', choice: 0 }], 'en')!;
    expect(odd.map((s) => s.itemKey)).toEqual([first.id]);
    expect(scoreCheck(ch9, 't99', [first], 'en')).toBeNull();
  });

  it('the app takes from the reader only a chapter key, a topic id and numbered choices', () => {
    expect(cleanChecked({ chapter: CH, topic: 't02', answers: [{ id: 't02-q1', choice: 1 }, { id: 't02-q8#2', choice: 0 }, { id: '<b>', choice: 1 }, { id: 't02-q3', choice: 1.5 }] })).toEqual({
      chapterKey: CH,
      topicId: 't02',
      answers: [{ id: 't02-q1', choice: 1 }, { id: 't02-q8#2', choice: 0 }],
    });
    expect(cleanChecked({ chapter: 'X Y', topic: 't02', answers: [{ id: 'a', choice: 1 }] })).toBeNull();
    expect(cleanChecked({ chapter: CH, topic: 't02', answers: [] })).toBeNull();
  });
});

// ---- end to end on the real schema -------------------------------------------------------------------------------

const A = 'f9700000-0000-4000-8000-0000000000a1';
const K10 = 'f9700000-0000-4000-8000-0000000000c1';
const K9 = 'f9700000-0000-4000-8000-0000000000c2';
const B = 'f9700000-0000-4000-8000-0000000000a2';
const KB = 'f9700000-0000-4000-8000-0000000000c3';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, p: unknown[] = []) => (await db.pg.query(sql, p)).rows;

const post = async (account: string, child: string, body: unknown) => {
  const { signFamilySession } = await import('@/lib/family/session');
  const cookie = `ncf_session=${await signFamilySession({ accountId: account, tokenVersion: 0, sessionId: 's1' })}; ncf_child=${child}`;
  const { POST } = await import('@/app/api/family/book/check/route');
  return POST(new NextRequest('http://localhost/api/family/book/check', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) }));
};

describe('chapter 9 end to end', () => {
  beforeAll(async () => {
    db = await startHarnessDb({ port: 0 });
    process.env.DATABASE_URL = db.url;
    process.env.DB_POOL_MAX = '1';
    process.env.APP_SESSION_SECRET = 'test-only-secret-for-family-library-link-0123456789';
    await db.pg.exec(`
      insert into family.accounts (account_id, email) values ('${A}', 'link.a@example.org'), ('${B}', 'link.b@example.org');
      insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${A}', 'study_core', true, 'parent_tap', 'v1');
      insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
        ('${K10}', '${A}', 'Meera', 10, 'CBSE', 'en', 'en', 'IN-UP'), ('${K9}', '${A}', 'Neel', 9, 'CBSE', 'en', 'en', 'IN-UP'), ('${KB}', '${B}', 'Kabir', 10, 'CBSE', 'en', 'en', 'IN-RJ');
    `);
  }, 120_000);
  afterAll(async () => {
    await (await import('@/lib/auth/db')).endPool();
    await db?.stop();
  });

  it('a finished check is scored on the server and kept as checked answers; progress moves', async () => {
    const r = await post(A, K10, { chapterKey: CH, topicId: 't01', answers: answersFor('t01', true) });
    expect(r.status).toBe(200);
    const n = answersFor('t01', true).length;
    expect(await r.json()).toEqual({ answered: n, correct: n });
    expect(await q(`select subject, answered, correct from family.topic_progress where child_id = $1 and topic_key = $2`, [K10, `${CH}.t01`])).toEqual([{ subject: 'science', answered: n, correct: n }]);
    const kept = await q(`select kind, answer from family.attempts where child_id = $1`, [K10]);
    expect(kept.every((a: { kind: string }) => a.kind === 'check')).toBe(true);
    expect(JSON.stringify(kept)).not.toMatch(/Meera|example\.org/);
  });

  it('a check the phone claims was right is still scored from the file', async () => {
    const r = await post(A, K10, { chapterKey: CH, topicId: 't02', answers: answersFor('t02', false) });
    expect(await r.json()).toMatchObject({ correct: 0 });
    // A failed check brings the topic back (the existing returns rule).
    expect((await q(`select count(*)::int as n from family.revisits where child_id = $1 and topic_key = $2`, [K10, `${CH}.t02`]))[0].n).toBeGreaterThan(0);
  });

  it('refuses another class’s book, a missing topic, no consent, and nonsense', async () => {
    expect((await post(A, K9, { chapterKey: CH, topicId: 't01', answers: answersFor('t01', true) })).status).toBe(404);
    expect((await post(A, K10, { chapterKey: CH, topicId: 't99', answers: answersFor('t01', true) })).status).toBe(400);
    expect((await post(A, K10, { chapterKey: 'u.c10.science.nope.ch01', topicId: 't01', answers: answersFor('t01', true) })).status).toBe(404);
    expect((await post(B, KB, { chapterKey: CH, topicId: 't01', answers: answersFor('t01', true) })).status).toBe(403);
    expect((await post(A, K10, { chapterKey: CH, topicId: 't01', answers: 'all right' })).status).toBe(400);
    // Another family's child named in the cookie is never that child: the signed-in family's own child is used, as on
    // every family route, and the other family's child gets nothing.
    await post(A, KB, { chapterKey: CH, topicId: 't03', answers: answersFor('t03', true) });
    expect((await q(`select count(*)::int as n from family.attempts where child_id = $1`, [KB]))[0].n).toBe(0);
    await q(`delete from family.attempts where child_id = $1 and topic_key = $2`, [K10, `${CH}.t03`]);
    await q(`delete from family.topic_progress where child_id = $1 and topic_key = $2`, [K10, `${CH}.t03`]);
  });

  it('the coach sees chapter 9 as approved content and picks the weak reader topic', async () => {
    // Two more wrong checks on t02 make it judged weak (3 answers at least, under the share).
    await post(A, K10, { chapterKey: CH, topicId: 't02', answers: answersFor('t02', false) });
    const { withFamilyContext } = await import('@/lib/auth/db');
    const { coachPack } = await import('@/lib/family/coach/pack');
    const { listChildren } = await import('@/lib/family/children');
    const today = (await import('@/lib/time/india')).indiaDate();
    const pack = await withFamilyContext({ accountId: A, tokenVersion: 0, device: null }, async (c) => {
      const child = (await listChildren(c as never, A)).find((x) => x.childId === K10)!;
      return coachPack(c as never, A, child, null, today);
    });
    expect(pack.approved.has(`${CH}.t09`)).toBe(true);
    expect(pickNextStep({ candidates: pack.candidates, approved: pack.approved, offers: NO_OFFERS, coachOn: true, credit: { parent: false, teacher: false } }).pick).toMatchObject({ kind: 'weak', topicKey: `${CH}.t02` });
  });

  it('after a mastered reader topic, the coach’s next step is the book’s next topic', async () => {
    await q(`delete from family.attempts where child_id = $1 and topic_key = $2`, [K10, `${CH}.t02`]);
    await q(`delete from family.topic_progress where child_id = $1 and topic_key = $2`, [K10, `${CH}.t02`]);
    await q(`delete from family.revisits where child_id = $1`, [K10]);
    await q(`update family.topic_progress set mastered_on = current_date where child_id = $1 and topic_key = $2`, [K10, `${CH}.t01`]);
    const { withFamilyContext } = await import('@/lib/auth/db');
    const { coachPack } = await import('@/lib/family/coach/pack');
    const { listChildren } = await import('@/lib/family/children');
    const today = (await import('@/lib/time/india')).indiaDate();
    const pack = await withFamilyContext({ accountId: A, tokenVersion: 0, device: null }, async (c) => {
      const child = (await listChildren(c as never, A)).find((x) => x.childId === K10)!;
      return coachPack(c as never, A, child, null, today);
    });
    expect(pickNextStep({ candidates: pack.candidates, approved: pack.approved, offers: NO_OFFERS, coachOn: true, credit: { parent: false, teacher: false } }).pick).toMatchObject({ kind: 'next', topicKey: `${CH}.t02` });
  });
});
