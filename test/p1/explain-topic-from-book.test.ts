import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// C644 follow-up: a child's tap on a syllabus topic in a checked-only subject, with nothing in the library, is answered
// live from the child's own reader book (the book chapter that teaches the tapped catalog chapter first), kept as
// AI-made for review, and served again to the SAME child with no model call; another child's tap is made afresh until a
// reviewer checks it. A class with no book is "not ready yet" with no model call, and Control's switch still turns it off.
// On the real migrations (PGlite), the real route and resolver; the AI platform's calls are stood in for.

const ai = vi.hoisted(() => ({ lines: [] as string[], calls: [] as { system: string; user: string }[] }));
vi.mock('@/lib/ai/platform', async (original) => ({
  ...(await original<typeof import('@/lib/ai/platform')>()),
  activePromptVersion: async (_db: unknown, profile: string) => (profile === 'family.resolver' ? 'v9' : 'v1'),
  prepareModeration: async () => ({ ok: true, moderation: { check: async () => ({ safe: true, categories: [] }), record: async () => {} } }),
  prepareText: async (_db: unknown, _ctx: unknown, p: unknown, req: { system: string; messages: { content: string }[] }) => {
    if (p === 'family.plan') return { ok: false, reason: 'not_switched_on' };
    ai.calls.push({ system: req.system, user: req.messages[0].content });
    const lines = [...ai.lines];
    return {
      ok: true,
      text: {
        send: async (onDelta: (t: string) => void) => {
          for (const l of lines) onDelta(`${l}\n`);
          return { result: { ok: true, text: lines.join('\n'), tokensIn: 10, tokensOut: 20, provider: 'anthropic', model: 'test-model' }, record: async () => {} };
        },
      },
    };
  },
}));

const item = (id: string) => ({ id, question: `Question ${id}?`, options: ['10', '12', '14', '16'], answer: 1, hint: 'Think of pairs.', why: 'Because 6 + 6 = 12.', wrong: ['a', '', 'b', 'c'] });
const GOOD = [
  { type: 'explanation', title: 'Making food', idea: 'Plants make their food using light.', example: 'A leaf in the sun.', steps: ['Look', 'Tell'], terms: [{ en: 'leaf', local: 'patta' }] },
  { type: 'check', items: [item('c1'), item('c2')] },
  { type: 'practice', items: [item('p1')] },
].map((b) => JSON.stringify(b));

const ACCOUNT = 'fc640000-0000-4000-8000-0000000000a1';
const KID_A = 'fc640000-0000-4000-8000-0000000000a2';
const KID_B = 'fc640000-0000-4000-8000-0000000000a3';
const KID_5 = 'fc640000-0000-4000-8000-0000000000a4';
const STAFF = 'fc640000-0000-4000-8000-0000000000f1';
const V10 = 'fc640000-0000-4000-8000-0000000000b1';
const V5 = 'fc640000-0000-4000-8000-0000000000b2';
// The catalog chapter the Class 10 book's Life Processes chapter teaches (catalog_key in its book.json).
const CHAPTER = 'cbse.c10.science.u2.ch01';
const TOPIC = 'cbse.c10.science.u2.ch01.t01';
const TOPIC5 = 'p1t.c5.evs.ch01.t01';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let R: any;
let session = '';

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-c644-explain-topic-from-book-0123456789';
  await db.pg.exec(`
    insert into users (user_id, school_id, role, display_name) values ('${STAFF}', null, 'super_admin', 'Made-up Reviewer');
    insert into family.accounts (account_id, email) values ('${ACCOUNT}', 'explain-book@example.org');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${ACCOUNT}', 'study_core', true, 'parent_tap', 'v1');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code, free_subject) values
      ('${KID_A}', '${ACCOUNT}', 'Asha', 10, 'CBSE', 'en', 'en', 'IN-UP', 'science'),
      ('${KID_B}', '${ACCOUNT}', 'Bela', 10, 'CBSE', 'en', 'en', 'IN-UP', 'science'),
      ('${KID_5}', '${ACCOUNT}', 'Chitra', 5, 'CBSE', 'en', 'en', 'IN-UP', 'evs');
    insert into content.syllabus_versions (version_id, board_id, class_level, subject, academic_year, version_no, status, audience, import_source, import_ref, approved_by, approved_at) values
      ('${V10}', 'CBSE', 10, 'science', '2099-00', 1, 'published', 'everyone', 'repository', 'test', '${STAFF}', now()),
      ('${V5}', 'CBSE', 5, 'evs', '2099-00', 1, 'published', 'everyone', 'repository', 'test', '${STAFF}', now());
    insert into content.chapters (chapter_id, version_id, chapter_key, position, title_en, title_hi, source_url, source_page, checked_on) values
      ('fc640000-0000-4000-8000-0000000000d1', '${V10}', '${CHAPTER}', 1, 'Life Processes', 'जैव प्रक्रम', 'https://ncert.nic.in/', '1', '2026-10-22'),
      ('fc640000-0000-4000-8000-0000000000d2', '${V5}', 'p1t.c5.evs.ch01', 1, 'Water', 'पानी', 'https://ncert.nic.in/', '1', '2026-10-22');
    insert into content.topics (version_id, chapter_id, topic_key, position, title_en, title_hi, source_url, source_page, checked_on) values
      ('${V10}', 'fc640000-0000-4000-8000-0000000000d1', '${TOPIC}', 1, 'Photosynthesis: how plants make food', 'प्रकाश संश्लेषण', 'https://ncert.nic.in/', '1', '2026-10-22'),
      ('${V5}', 'fc640000-0000-4000-8000-0000000000d2', '${TOPIC5}', 1, 'Where water comes from', 'पानी कहाँ से आता है', 'https://ncert.nic.in/', '1', '2026-10-22');
    update control.settings set value = '["science", "evs"]'::jsonb where key = 'family.reviewed_only_subjects';
    update control.settings set value = '[]'::jsonb where key = 'family.open_subjects';
    insert into control.settings (key, value) values ('family.book_explain', '"on"'::jsonb) on conflict (key) do update set value = excluded.value;
  `);
  const { signFamilySession } = await import('@/lib/family/session');
  session = await signFamilySession({ accountId: ACCOUNT, tokenVersion: 0, sessionId: 's1' });
  R = { understand: await import('@/app/api/family/understand/route'), auth: await import('@/lib/auth/db') };
}, 120_000);
afterAll(async () => {
  await R?.auth.endPool();
  await db?.stop();
});

const tap = async (child: string, key: string) => {
  const res = await R.understand.POST(new NextRequest('http://localhost/api/family/understand', { method: 'POST', headers: { 'content-type': 'application/json', cookie: `ncf_session=${session}; ncf_child=${child}` }, body: JSON.stringify({ kind: 'topic', key }) }));
  return (await res.text()).trim().split('\n').map((l: string) => JSON.parse(l));
};
const rows = async () => (await db.pg.query(`select topic_key, status from content.responses order by topic_key`)).rows;
const shown = async (child: string) => (await db.pg.query(`select topic_key from family.child_topic_answers where child_id = $1`, [child])).rows;

describe('a topic tap with no library text is answered from the child\'s own book (C644 follow-up)', () => {
  it('teaches from the book chapter, saves the answer as AI-made, and remembers it for this child', async () => {
    ai.lines = GOOD;
    const ev = await tap(KID_A, TOPIC);
    expect(ev[0]).toMatchObject({ t: 'meta', label: 'ai_made', cached: false, subject: 'science' });
    expect(ev.at(-1)).toMatchObject({ t: 'done', complete: true });
    expect(ai.calls).toHaveLength(1);
    // The book's passage reaches the prompt, named by its chapter and topic.
    expect(ai.calls[0].system).toContain('[1] Chapter 5, Life Processes, topic: Photosynthesis');
    expect(await rows()).toEqual([{ topic_key: TOPIC, status: 'ai_made' }]);
    expect(await shown(KID_A)).toEqual([{ topic_key: TOPIC }]);
  });

  it('a repeat tap by the same child makes no model call and shows the same answer', async () => {
    const before = ai.calls.length;
    const ev = await tap(KID_A, TOPIC);
    expect(ai.calls.length).toBe(before);
    expect(ev[0]).toMatchObject({ t: 'meta', label: 'ai_made', cached: true });
    expect(ev.some((e: { t: string; block?: { type: string; title?: string } }) => e.t === 'block' && e.block?.title === 'Making food')).toBe(true);
    expect(ev.at(-1)).toMatchObject({ t: 'done', complete: true });
  });

  it('another child is not served it while unchecked: a fresh call is made', async () => {
    const before = ai.calls.length;
    const ev = await tap(KID_B, TOPIC);
    expect(ev[0]).toMatchObject({ t: 'meta', label: 'ai_made', cached: false });
    expect(ai.calls.length).toBe(before + 1);
    expect(await shown(KID_B)).toEqual([{ topic_key: TOPIC }]);
  });

  it('once a reviewer checks it, a child with no copy of their own gets the checked answer with no call', async () => {
    await db.pg.query(`delete from family.child_topic_answers where child_id = $1`, [KID_B]);
    await db.pg.query(`update content.responses set status = 'checked', checked_by = $1, checked_at = now() where topic_key = $2`, [STAFF, TOPIC]);
    const before = ai.calls.length;
    const ev = await tap(KID_B, TOPIC);
    expect(ev[0]).toMatchObject({ t: 'meta', label: 'checked', cached: true });
    expect(ai.calls.length).toBe(before);
  });

  it('a class with no book is "not ready yet" and nothing is asked of the model', async () => {
    const before = ai.calls.length;
    expect(await tap(KID_5, TOPIC5)).toEqual([{ t: 'refused', reason: 'not_ready', message: expect.any(String) }]);
    expect(ai.calls.length).toBe(before);
    expect(await shown(KID_5)).toEqual([]);
  });

  it('Control switching it off brings back the refusal, even for a child who would have a book', async () => {
    await db.pg.query(`delete from content.responses`);
    await db.pg.query(`delete from family.child_topic_answers`);
    await db.pg.query(`update control.settings set value = '"off"'::jsonb where key = 'family.book_explain'`);
    const before = ai.calls.length;
    expect((await tap(KID_A, TOPIC))[0]).toMatchObject({ t: 'refused', reason: 'not_ready' });
    expect(ai.calls.length).toBe(before);
  });
});
