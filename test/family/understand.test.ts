import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { calc, checkBlock, completeResponse, parseBlockLine, plain, allowedSource, type Block } from '@/lib/family/blocks';

// These tests drive the path for a class with no NCERT book on disk, where the syllabus comes from the database only.
// Class 9 now has its books in reader/content, so they are hidden here to keep that path covered.
vi.mock('@/lib/contracts/reader-books', async (original) => {
  const m = await original<typeof import('@/lib/contracts/reader-books')>();
  const BOOKS = m.BOOKS.filter((b) => b.classLevel !== 9);
  return { ...m, BOOKS, bookFor: (q: Parameters<typeof m.bookFor>[0], books: readonly import('@/lib/contracts/reader-books').Book[] = BOOKS) => m.bookFor(q, books) };
});

// M1-5 (C251): Understand. The blocks are data checked against their shapes (script in every field is taken out,
// arithmetic is recomputed, links come from the allowlist); answers never reach the phone; a topic's complete response
// is kept in the shared library and served from it next time; a typed question is never kept; the request carries no
// child's name. The model is replaced by a scripted stream: the AI platform itself is tested in test/ai.

const ai = vi.hoisted(() => ({ lines: [] as string[], calls: [] as { system: string; user: string }[], refuse: null as null | string, duringCall: null as null | (() => Promise<void>) }));
vi.mock('@/lib/ai/platform', async (original) => ({
  ...(await original<typeof import('@/lib/ai/platform')>()),
  activePromptVersion: async () => 'v1',
  // The safety check (C314) passes everything here; test/w2/moderation.test.ts covers it.
  prepareModeration: async () => ({ ok: true, moderation: { check: async () => ({ safe: true, categories: [] }), record: async () => {} } }),
  prepareText: async (_db: unknown, _ctx: unknown, _p: unknown, req: { system: string; messages: { content: string }[] }) => {
    ai.calls.push({ system: req.system, user: req.messages[0].content });
    if (ai.refuse) return { ok: false, reason: ai.refuse };
    const lines = [...ai.lines];
    return {
      ok: true,
      text: {
        send: async (onDelta: (t: string) => void) => {
          // Something another request does while this call is out (no connection is held now).
          if (ai.duringCall) await ai.duringCall();
          for (const l of lines) onDelta(`${l}\n`);
          return { result: { ok: true, text: lines.join('\n'), tokensIn: 10, tokensOut: 20, provider: 'anthropic', model: 'test-model' }, record: async () => {} };
        },
      },
    };
  },
}));
// The line a typed question's answer starts with: the subject the model names (prompt v2, F1-3).
const named = (subject: string) => JSON.stringify({ type: 'subject', subject });

const item = (id: string, extra: Record<string, unknown> = {}) => ({ id, question: `Question ${id}?`, options: ['10', '12', '14', '16'], answer: 1, hint: 'Think of pairs.', why: 'Because 6 + 6 = 12.', wrong: ['Counted one pair', '', 'Added two', 'Doubled twice'], ...extra });
const GOOD = [
  { type: 'explanation', title: 'Adding', idea: 'Adding puts groups together.', example: 'Two rotis and three rotis make five rotis.', steps: ['Count the first group', 'Count on'], terms: [{ en: 'sum', local: 'jod' }] },
  { type: 'worked_example', problem: 'What is 6 + 6?', steps: [{ text: 'Add', expression: '6+6', result: '12' }], answer: '12' },
  { type: 'check', items: [item('c1'), item('c2')] },
  { type: 'practice', items: [item('p1', { expression: '3*4' })] },
  { type: 'english_moment', words: [{ en: 'sum', meaning: 'jod' }], sentence: 'The sum is twelve.', pattern: 'The sum of A and B is C.', sayIt: 'The sum is twelve.' },
];

describe('blocks', () => {
  it('takes markup out of every text field, and drops unknown types', () => {
    const evil = '<script>alert(1)</script>**bold** <img src=x onerror=alert(1)>';
    const b = checkBlock({ ...GOOD[0], title: evil, idea: evil, example: evil, steps: [evil, evil], terms: [{ en: evil, local: evil }] }) as Extract<Block, { type: 'explanation' }>;
    expect(JSON.stringify(b)).not.toMatch(/<|>|\*\*/);
    expect(checkBlock({ type: 'html', html: '<b>x</b>' })).toBeNull();
    expect(checkBlock({ type: 'code', code: 'alert(1)' })).toBeNull();
    expect(plain('# Heading\n`code` [link](https://x)', 100)).toBe('Heading code link');
  });

  it('recomputes arithmetic: one wrong step drops the worked example; a wrong key drops the item', () => {
    expect(checkBlock(GOOD[1])).not.toBeNull();
    expect(checkBlock({ ...GOOD[1], steps: [{ text: 'Add', expression: '6+6', result: '13' }] })).toBeNull();
    expect(checkBlock({ type: 'check', items: [item('c1', { expression: '5*3' })] })).toBeNull();
    expect(calc('(12+8)*3')).toBe(60);
    expect(calc('2^3+10%')).toBeCloseTo(8.1);
    expect(calc('1/0')).toBeNull();
    expect(calc('process.exit(1)')).toBeNull();
    expect(calc('alert(1)')).toBeNull();
  });

  it('keeps links only to official https pages', () => {
    expect(allowedSource('https://ncert.nic.in/textbook.php')).toBe(true);
    expect(allowedSource('http://ncert.nic.in/')).toBe(false);
    expect(allowedSource('https://ncert.nic.in.evil.example/')).toBe(false);
    expect(allowedSource('javascript:alert(1)')).toBe(false);
    expect(checkBlock({ type: 'sources', links: [{ label: 'x', url: 'https://example.org/' }] })).toBeNull();
  });

  it('a response needs an explanation, a check and practice', () => {
    const parsed = GOOD.map((g) => parseBlockLine(JSON.stringify(g))).filter((b): b is Block => b !== null);
    expect(completeResponse(parsed)?.map((b) => b.type)).toEqual(['explanation', 'worked_example', 'check', 'practice', 'english_moment']);
    expect(completeResponse(parsed.filter((b) => b.type !== 'practice'))).toBeNull();
  });
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let R: Record<string, any>;
const ACCOUNT = 'f5000000-0000-4000-8000-0000000000a1';
const OTHER = 'f5000000-0000-4000-8000-0000000000b1';
const CHILD = 'f5000000-0000-4000-8000-0000000000a2';
const OTHER_CHILD = 'f5000000-0000-4000-8000-0000000000b2';
const VERSION = 'f5000000-0000-4000-8000-0000000000c1';
const TOPIC = 'cbse.c9.mathematics.u1.ch01.t01';
let jar: Record<string, string>;
let otherJar: Record<string, string>;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-family-understand-tests-0123456789';
  await db.pg.exec(`
    -- These tests are about the free-subject rule and live answers, not a pilot's lists (C298, C300, C313).
    update control.settings set value = '[]'::jsonb where key in ('family.open_subjects', 'family.reviewed_only_subjects');
    insert into family.accounts (account_id, email) values ('${ACCOUNT}', 'understand@example.org'), ('${OTHER}', 'other@example.org');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${ACCOUNT}', 'study_core', true, 'parent_tap', 'v1'), ('${OTHER}', 'study_core', true, 'parent_tap', 'v1');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
      ('${CHILD}', '${ACCOUNT}', 'Meera', 9, 'CBSE', 'en', 'hinglish', 'IN-UP'), ('${OTHER_CHILD}', '${OTHER}', 'Ravi', 9, 'CBSE', 'en', 'en', 'IN-HR');
    insert into content.syllabus_versions (version_id, board_id, class_level, subject, academic_year, version_no, status, audience, import_source, import_ref, approved_by, approved_at)
      values ('${VERSION}', 'CBSE', 9, 'mathematics', '2026-27', 1, 'published', 'everyone', 'repository', 'test', 'f5000000-0000-4000-8000-0000000000f1', now());
    insert into content.chapters (chapter_id, version_id, chapter_key, position, title_en, source_url, source_page, checked_on)
      values ('f5000000-0000-4000-8000-0000000000d1', '${VERSION}', 'cbse.c9.mathematics.u1.ch01', 1, 'Number System', 'https://cbseacademic.nic.in/', '4', '2026-10-21');
    insert into content.topics (version_id, chapter_id, topic_key, position, title_en, source_url, source_page, checked_on)
      values ('${VERSION}', 'f5000000-0000-4000-8000-0000000000d1', '${TOPIC}', 1, 'Rational numbers', 'https://cbseacademic.nic.in/', '4', '2026-10-21');
    -- A published lesson text (made up): the tutor answers only where the library has something to answer from.
    insert into content.chapter_contents (chapter_key, version_no, subject, board_id, class_level, title_en, title_hi, blocks, status, source, created_by, reviewed_by, reviewed_at, published_by, published_at)
      values ('cbse.c9.mathematics.u1.ch01', 1, 'mathematics', 'CBSE', 9, 'Number System', 'संख्या पद्धति', '{"en": [{"type": "explanation", "title": "Number System", "idea": "Rational numbers are numbers that can be written as a fraction. A prime number has exactly two factors. Adding six and six gives twelve, and equal sums are equal. A circle is the set of points at one distance from a centre. Rational numbers, primes, sums, sets, circles and equal values are the words of this chapter.", "paragraphs": ["Rational numbers, prime numbers, sums, sets, circles, fractions and equal values."], "example": "6 + 6 = 12", "steps": ["Add"], "terms": []}], "hi": []}'::jsonb, 'published', 'studio', 'f5000000-0000-4000-8000-0000000000f1', 'f5000000-0000-4000-8000-0000000000f1', now(), 'f5000000-0000-4000-8000-0000000000f1', now());
    -- Made-up lesson text holding the words the subject tests ask about, so those questions reach the subject rules.
    insert into content.chapter_contents (chapter_key, version_no, subject, board_id, class_level, title_en, title_hi, blocks, status, source, created_by, reviewed_by, reviewed_at, published_by, published_at)
      values ('cbse.c9.science.u9.ch99', 1, 'science', 'CBSE', 9, 'Test words', 'परीक्षा', '{"en": [{"type": "explanation", "title": "Test words", "idea": "Momentum is mass times velocity. Ice floats on water. A ledger and a balance sheet are accountancy words. Tell me a joke about cricket. Ramayana kisne likhi? Barf paani par kyon tairti hai? 6 aur 6 kitne hote hain?", "paragraphs": [], "example": "", "steps": [], "terms": []}], "hi": []}'::jsonb, 'published', 'studio', 'f5000000-0000-4000-8000-0000000000f1', 'f5000000-0000-4000-8000-0000000000f1', now(), 'f5000000-0000-4000-8000-0000000000f1', now());
  `);
  const { signFamilySession } = await import('@/lib/family/session');
  jar = { ncf_session: await signFamilySession({ accountId: ACCOUNT, tokenVersion: 0, sessionId: 's1' }), ncf_child: CHILD };
  otherJar = { ncf_session: await signFamilySession({ accountId: OTHER, tokenVersion: 0, sessionId: 's2' }), ncf_child: OTHER_CHILD };
  R = { understand: await import('@/app/api/family/understand/route'), check: await import('@/app/api/family/check/route') };
}, 90_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

const post = (path: string, body: unknown, j: Record<string, string>) =>
  new NextRequest(`http://localhost${path}`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: Object.entries(j).map(([k, v]) => `${k}=${v}`).join('; ') }, body: JSON.stringify(body) });
const events = async (res: Response) => (await res.text()).trim().split('\n').map((l) => JSON.parse(l));

describe('no lesson text, no lesson', () => {
  it('a question the library cannot answer from is refused, and the model is not asked', async () => {
    const before = ai.calls.length;
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'Who won the cricket match yesterday?', subject: 'mathematics' }, jar)));
    expect(ev.filter((e) => e.t === 'block')).toEqual([]);
    expect(ev.at(-1)).toMatchObject({ t: 'refused', reason: 'not_found' });
    expect(ai.calls.length).toBe(before);
  });
});

describe('Understand, end to end', () => {
  it('streams checked blocks, never an answer, and keeps a complete topic response as AI-made', async () => {
    ai.lines = [...GOOD.map((g) => JSON.stringify(g)), '{"type":"explanation","title":"second","idea":"x","example":"y","steps":["a","b"],"terms":[]}', 'not json', '{"type":"html","html":"<b>"}'];
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'topic', key: TOPIC }, jar)));
    expect(ev[0]).toMatchObject({ t: 'meta', label: 'ai_made', cached: false });
    const blocks = ev.filter((e) => e.t === 'block').map((e) => e.block);
    expect(blocks.map((b) => b.type)).toEqual(['explanation', 'worked_example', 'check', 'practice', 'english_moment']);
    const check = blocks.find((b) => b.type === 'check');
    expect(Object.keys(check.items[0]).sort()).toEqual(['id', 'options', 'question', 'token']);
    expect(JSON.stringify(blocks)).not.toContain('Think of pairs');
    expect(ev.at(-1)).toEqual({ t: 'done', complete: true, missing: [], cut: false });
    const kept = (await db.pg.query(`select status, topic_key, language, style, prompt_version from content.responses`)).rows;
    expect(kept).toEqual([{ status: 'ai_made', topic_key: TOPIC, language: 'en', style: 'hinglish', prompt_version: 'v1' }]);
    // The request names no child, and asks in the child's explanation style.
    expect(JSON.stringify(ai.calls)).not.toContain('Meera');
    expect(ai.calls[0].system).toMatch(/Hinglish/);
  });

  it('serves a topic from the library only once it is checked; an AI-made one is never served to the next child', async () => {
    const before = ai.calls.length;
    ai.lines = [...GOOD.map((g) => JSON.stringify(g))];
    const next = await events(await R.understand.POST(post('/api/family/understand', { kind: 'topic', key: TOPIC }, jar)));
    expect(next[0]).toMatchObject({ t: 'meta', cached: false });
    expect(ai.calls.length).toBeGreaterThan(before);
    await db.pg.query(`update content.responses set status = 'checked', checked_by = 'f5000000-0000-4000-8000-0000000000f1', checked_at = now()`);
    const checked = await events(await R.understand.POST(post('/api/family/understand', { kind: 'topic', key: TOPIC }, jar)));
    expect(checked[0]).toMatchObject({ t: 'meta', label: 'checked' });
  });

  it('the page draws a library response only for the child’s free subject, sealed, without asking the AI (C255)', async () => {
    const { libraryResponse, syllabusLine } = await import('@/lib/family/resolver');
    const { withFamilyContext } = await import('@/lib/family/db');
    const { listChildren } = await import('@/lib/family/children');
    const before = ai.calls.length;
    await withFamilyContext({ accountId: ACCOUNT, tokenVersion: 0 }, async (c) => {
      const child = (await listChildren(c, ACCOUNT)).find((x) => x.childId === CHILD)!;
      const line = (await syllabusLine(c, child, { kind: 'topic', key: TOPIC }))!;
      const ev = (await libraryResponse(c, { accountId: ACCOUNT, child }, line))!;
      expect(ev[0]).toMatchObject({ t: 'meta', cached: true });
      expect(ev.at(-1)).toEqual({ t: 'done', complete: true, missing: [], cut: false });
      expect(JSON.stringify(ev)).not.toContain('Think of pairs');
      // A subject not yet claimed (drawing a page never claims one), or another subject: the phone asks.
      expect(await libraryResponse(c, { accountId: ACCOUNT, child: { ...child, freeSubject: null } }, line)).toBeNull();
      expect(await libraryResponse(c, { accountId: ACCOUNT, child: { ...child, freeSubject: 'science' } }, line)).toBeNull();
      // Slice 0: only checked responses are served, so a checked one of another style is served (the child's own style
      // first), as a "checked explanations only" subject always did (C300), rather than nothing.
      expect((await libraryResponse(c, { accountId: ACCOUNT, child: { ...child, style: 'en' } }, line))?.[0]).toMatchObject({ t: 'meta', label: 'checked' });
    });
    expect(ai.calls.length).toBe(before);
  });

  it('a typed question and a follow-up are never kept in the library', async () => {
    ai.lines = [named('mathematics'), ...GOOD.map((g) => JSON.stringify(g))];
    await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'Meera asks: why is 6+6 twelve?', subject: 'mathematics' }, jar)));
    await events(await R.understand.POST(post('/api/family/understand', { kind: 'topic', key: TOPIC, followUp: 'simpler' }, jar)));
    expect((await db.pg.query(`select count(*)::int n from content.responses`)).rows[0].n).toBe(1);
    expect(ai.calls.at(-1)!.system).toMatch(/SIMPLER/);
  });

  it('says plainly when explanations are not switched on', async () => {
    ai.refuse = 'not_switched_on';
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'What is a prime number?', subject: 'mathematics' }, jar)));
    ai.refuse = null;
    expect(ev).toEqual([{ t: 'refused', reason: 'not_switched_on', message: 'Explanations are not switched on yet' }]);
  });

  it('checks answers on the server: hint first, then why or the exact misunderstanding; another child’s token is refused', async () => {
    ai.lines = [named('mathematics'), ...GOOD.map((g) => JSON.stringify(g))];
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'What is 6 + 6?', subject: 'mathematics' }, jar)));
    const token = ev.find((e) => e.t === 'block' && e.block.type === 'check').block.items[0].token;
    expect(await (await R.check.POST(post('/api/family/check', { token, hint: true }, jar))).json()).toEqual({ hint: 'Think of pairs.' });
    expect(await (await R.check.POST(post('/api/family/check', { token, choice: 0 }, jar))).json()).toMatchObject({ correct: false, explanation: 'Counted one pair', answer: null });
    expect(await (await R.check.POST(post('/api/family/check', { token, choice: 1 }, jar))).json()).toEqual({ correct: true, explanation: 'Because 6 + 6 = 12.', answer: 1, revisitOn: null, revisitDay: null });
    expect((await R.check.POST(post('/api/family/check', { token, choice: 1 }, otherJar))).status).toBe(404);
    expect((await R.check.POST(post('/api/family/check', { token: token.slice(0, -2) + 'AA', choice: 1 }, jar))).status).toBe(404);
  });

  it('a wrong answer brings a different explanation of that exact misunderstanding', async () => {
    ai.lines = GOOD.map((g) => JSON.stringify(g));
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'topic', key: TOPIC, followUp: 'practise_more' }, jar)));
    const token = ev.find((e) => e.t === 'block' && e.block.type === 'check').block.items[0].token;
    await events(await R.understand.POST(post('/api/family/understand', { retry: { token, choice: 3 } }, jar)));
    expect(ai.calls.at(-1)!.system).toContain('Doubled twice');
    expect(ai.calls.at(-1)!.user).toContain('Rational numbers');
  });

  it('Nursery to UKG: nothing is explained, the plain note is shown, the AI is not asked (C263)', async () => {
    const tiny = 'f5000000-0000-4000-8000-0000000000a3';
    await db.pg.query(`insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values ($1, $2, 'Tiya', -1, 'CBSE', 'en', 'en', 'IN-UP')`, [tiny, ACCOUNT]);
    const before = ai.calls.length;
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'What is a circle?' }, { ...jar, ncf_child: tiny })));
    expect(ev).toEqual([{ t: 'refused', reason: 'not_found', message: expect.stringMatching(/Nursery, LKG and UKG/) }]);
    expect(ai.calls.length).toBe(before);
    await db.pg.query(`delete from family.children where child_id = $1`, [tiny]);
  });

  it('"our state\u2019s board" reads that state\u2019s own syllabus (ST-<state>), and names the state board to the AI (C263)', async () => {
    const kid = 'f5000000-0000-4000-8000-0000000000a4';
    const v = 'f5000000-0000-4000-8000-0000000000c9';
    await db.pg.exec(`
      insert into content.boards (board_id, name_en) values ('ST-MH', 'Maharashtra board (test)');
      insert into content.syllabus_versions (version_id, board_id, class_level, subject, academic_year, version_no, status, audience, import_source, import_ref, approved_by, approved_at)
        values ('${v}', 'ST-MH', 9, 'mathematics', '2026-27', 1, 'published', 'everyone', 'repository', 'test', 'f5000000-0000-4000-8000-0000000000f1', now());
      insert into content.chapters (chapter_id, version_id, chapter_key, position, title_en, source_url, source_page, checked_on)
        values ('f5000000-0000-4000-8000-0000000000d9', '${v}', 'st-mh.c9.mathematics.ch01', 1, 'Sets', 'https://example.org/', '1', '2026-10-22');
      insert into content.chapter_contents (chapter_key, version_no, subject, board_id, class_level, title_en, title_hi, blocks, status, source, created_by, reviewed_by, reviewed_at, published_by, published_at)
        values ('st-mh.c9.mathematics.ch01', 1, 'mathematics', 'ST-MH', 9, 'Sets', 'समुच्चय', '{"en": [{"type": "explanation", "title": "Sets", "idea": "A set is a well defined collection of objects. Sets are written in braces.", "paragraphs": [], "example": "", "steps": [], "terms": []}], "hi": []}'::jsonb, 'published', 'studio', 'f5000000-0000-4000-8000-0000000000f1', 'f5000000-0000-4000-8000-0000000000f1', now(), 'f5000000-0000-4000-8000-0000000000f1', now());
      insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code, free_subject)
        values ('${kid}', '${ACCOUNT}', 'Sai', 9, 'STATE', 'en', 'en', 'IN-MH', 'mathematics');
    `);
    ai.lines = GOOD.map((g) => JSON.stringify(g));
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'chapter', key: 'st-mh.c9.mathematics.ch01' }, { ...jar, ncf_child: kid })));
    expect(ev[0]).toMatchObject({ t: 'meta', title: 'Sets' });
    expect(ai.calls.at(-1)!.system).toContain('Maharashtra state board');
    // The same chapter is not found for a CBSE child.
    const cbse = await events(await R.understand.POST(post('/api/family/understand', { kind: 'chapter', key: 'st-mh.c9.mathematics.ch01' }, jar)));
    expect(cbse[0]).toMatchObject({ t: 'refused', reason: 'not_found' });
    await db.pg.query(`delete from family.children where child_id = $1`, [kid]);
  });
});

// F1-3: the server decides a typed question's subject. The model names it on its first line (prompt v2); nothing is
// shown before that line, and only a subject the child may use is answered. The screen's `subject` is never read.
describe('a typed question’s subject, decided on the server', () => {
  const answer = (subject: string) => [named(subject), ...GOOD.map((g) => JSON.stringify(g))];
  const ask = async (text: string, j: Record<string, string>, screenSubject: string) => events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text, subject: screenSubject }, j)));
  const freeSubject = async (child: string) => (await db.pg.query(`select free_subject from family.children where child_id = $1`, [child])).rows[0].free_subject;

  it('the prompt names the subject first under the default version (v10 since W18-P2), whatever Control chose; a topic keeps v1, word for word', async () => {
    const { resolverPrompt } = await import('@/lib/ai/prompts/family.resolver');
    const v1 = await import('@/lib/ai/prompts/family.resolver/v1');
    expect(resolverPrompt('v1', true).version).toBe('v10');
    expect(resolverPrompt('v1', false).version).toBe('v1');
    expect(resolverPrompt('v2', true).version).toBe('v2');
    expect(resolverPrompt('v99', false).version).toBe('v10');
    expect(resolverPrompt(null, true).version).toBe('v10');
    const topic = { board: 'CBSE', classLevel: 9, subject: 'mathematics', openSubjects: ['mathematics'], classSubjects: ['mathematics', 'science'], chapter: 'Number System', topic: 'Rational numbers', question: null, language: 'en' as const, style: 'en' as const, followUp: null, misconception: null };
    expect(resolverPrompt('v2', false).system(topic)).toBe(v1.resolverSystem({ ...topic, subject: 'mathematics' }));
    expect(resolverPrompt('v3', false).user(topic)).toBe(v1.resolverUser({ ...topic, subject: 'mathematics' }));
    expect(() => resolverPrompt('v1', false).system({ ...topic, subject: null })).toThrow();
    // v3 names the subject from the class's own list (C264).
    const question = { ...topic, subject: null, topic: null, chapter: null, question: 'Who wrote the Ramayana?', classSubjects: ['mathematics', 'science', 'social_science', 'english', 'hindi'] };
    expect(resolverPrompt('v3', true).system(question)).toContain('one of mathematics, science, social_science, english, hindi');
  });

  it('reads the subject line only when it is one', async () => {
    const { namedSubject } = await import('@/lib/family/resolver');
    expect(namedSubject('{"type":"subject","subject":"science"}')).toBe('science');
    // A subject the app knows is read as itself (whether it is in the child's class is checked later); anything else is "other".
    expect(namedSubject(' {"type": "subject", "subject": "history"} ')).toBe('history');
    expect(namedSubject('{"type":"subject","subject":"astrology"}')).toBe('other');
    expect(namedSubject('{"type":"explanation","subject":"science"}')).toBeNull();
    expect(namedSubject('{"type":"subject","subject":"science"')).toBeNull();
    expect(namedSubject('{"type":"subject","subject":7}')).toBeNull();
  });

  it('a subject outside the child\u2019s class is read as the nearest one the class has (C503): Physics for a Class 9 child is Science', async () => {
    ai.lines = answer('physics');
    const ev = await ask('What is momentum?', jar, 'mathematics');
    // Science, which this child has not opened: sent there, not told "another subject" (C264 said that until C503).
    expect(ev).toEqual([{ t: 'refused', reason: 'not_open', message: expect.any(String), goTo: { subject: 'science', label: 'Go to Science' } }]);
    ai.lines = answer('accountancy');
    expect(await ask('What is a ledger?', jar, 'mathematics')).toEqual([{ t: 'refused', reason: 'other_subject', message: expect.any(String) }]);
  });

  it('answers in the detected subject, not the one the screen sent', async () => {
    ai.lines = answer('mathematics');
    const ev = await ask('Why is 6 + 6 twelve?', jar, 'science');
    expect(ev[0]).toMatchObject({ t: 'meta', subject: 'mathematics', topicKey: null });
    expect(ev.at(-1)).toEqual({ t: 'done', complete: true, missing: [], cut: false });
    const call = ai.calls.at(-1)!;
    expect(call.system).toContain('{"type":"subject"');
    expect(call.system).toContain('may be answered only in: mathematics.');
    expect(call.user).not.toMatch(/science|mathematics/);
    // The sealed items are kept against the detected subject.
    const token = ev.find((e) => e.t === 'block' && e.block.type === 'check').block.items[0].token;
    const { openItem } = await import('@/lib/family/items');
    expect(openItem(token, { accountId: ACCOUNT, childId: CHILD })).toMatchObject({ s: 'mathematics', k: 'cbse.c9.mathematics.question' });
  });

  it('a question in a subject the child may not use is refused plainly, with a link to that subject: no block, no claim', async () => {
    expect(await freeSubject(CHILD)).toBe('mathematics');
    ai.lines = answer('science');
    const ev = await ask('Why does ice float?', jar, 'mathematics');
    expect(ev).toEqual([
      { t: 'refused', reason: 'not_open', message: 'This question is about Science. Science opens with Family Plus, which is not ready yet.', goTo: { subject: 'science', label: 'Go to Science' } },
    ]);
    expect(await freeSubject(CHILD)).toBe('mathematics');
  });

  it('another school subject, not school study, or no subject named: said plainly, nothing shown', async () => {
    const { en } = await import('@/lib/i18n/messages/en');
    ai.lines = [named('accountancy'), ...GOOD.map((g) => JSON.stringify(g))];
    // The refusal names the class's own subjects (2 Nov), never "Mathematics or Science" alone.
    const other = await ask('What is a balance sheet?', jar, 'mathematics');
    expect(other).toEqual([{ t: 'refused', reason: 'other_subject', message: expect.stringMatching(/^This question is not about a subject your tutor teaches in your class \(.+\)\. Ask about one of those\.$/) }]);
    expect((other[0] as { message: string }).message).toContain(en['fam.subject.mathematics']);
    ai.lines = ['{"type":"refuse"}'];
    expect(await ask('Tell me a joke about cricket', jar, 'mathematics')).toEqual([{ t: 'refused', reason: 'not_school_study', message: en['fam.understand.notStudy'] }]);
    // Blocks without the subject line first are never shown.
    ai.lines = GOOD.map((g) => JSON.stringify(g));
    expect(await ask('What is 6 + 6?', jar, 'mathematics')).toEqual([{ t: 'refused', reason: 'failed', message: en['ai.failed'] }]);
  });

  it('a child with no free subject claims the subject detected, never the screen’s; a refused question claims nothing (in Hindi)', async () => {
    const { hi } = await import('@/lib/i18n/messages/hi');
    await db.pg.query(`update family.children set language = 'hi' where child_id = $1`, [OTHER_CHILD]);
    expect(await freeSubject(OTHER_CHILD)).toBeNull();
    ai.lines = [named('other')];
    const otherHi = await ask('Ramayana kisne likhi?', otherJar, 'mathematics');
    expect(otherHi).toEqual([{ t: 'refused', reason: 'other_subject', message: expect.stringMatching(/^यह सवाल आपकी कक्षा के किसी विषय \(.+\) का नहीं है।/) }]);
    expect((otherHi[0] as { message: string }).message).toContain(hi['fam.subject.mathematics']);
    // Before a free subject is claimed, every subject of the class is open (C264: Class 9's school subjects, and Sanskrit, whose book is written).
    expect(ai.calls.at(-1)!.system).toContain('may be answered only in: mathematics or science or social_science or english or hindi or sanskrit.');
    expect(await freeSubject(OTHER_CHILD)).toBeNull();
    ai.lines = answer('science');
    const ev = await ask('Barf paani par kyon tairti hai?', otherJar, 'mathematics');
    expect(ev[0]).toMatchObject({ t: 'meta', subject: 'science' });
    expect(await freeSubject(OTHER_CHILD)).toBe('science');
    ai.lines = answer('mathematics');
    expect(await ask('6 aur 6 kitne hote hain?', otherJar, 'science')).toEqual([
      { t: 'refused', reason: 'not_open', message: 'यह सवाल गणित का है। गणित Family Plus के साथ खुलेगा, जो अभी तैयार नहीं है।', goTo: { subject: 'mathematics', label: 'गणित पर जाएँ' } },
    ]);
    expect(await freeSubject(OTHER_CHILD)).toBe('science');
  });

  it('two first questions at once: the subject claimed first stands, and the other answer is refused, not shown', async () => {
    await db.pg.query(`update family.children set free_subject = null, free_subject_set_at = null, language = 'en' where child_id = $1`, [OTHER_CHILD]);
    ai.lines = answer('mathematics');
    // While this mathematics question is with the model, another request claims science for the same child.
    ai.duringCall = async () => {
      await db.pg.query(`update family.children set free_subject = 'science', free_subject_set_at = now() where child_id = $1`, [OTHER_CHILD]);
    };
    try {
      expect(await ask('What is 6 + 6?', otherJar, 'mathematics')).toEqual([
        { t: 'refused', reason: 'not_open', message: 'This question is about Mathematics. Mathematics opens with Family Plus, which is not ready yet.', goTo: { subject: 'mathematics', label: 'Go to Mathematics' } },
      ]);
    } finally {
      ai.duringCall = null;
    }
    expect(await freeSubject(OTHER_CHILD)).toBe('science');
  });
});

// S2 (C375): the shared tutor window asks through this same route, and an answered question is kept in the child's
// conversation: always the child this phone chose, never one the body names; a follow-up is not kept again.
describe('the tutor window’s questions (C375)', () => {
  const SIBLING = 'f5000000-0000-4000-8000-0000000000a4';
  const turns = async (child: string) => (await db.pg.query(`select role, body, chapter_key, block_id from family.tutor_messages where child_id = $1 order by created_at, role`, [child])).rows;
  it('keeps the answered question for the chosen child, with the reader’s chapter and block, and tells the tutor where it was asked', async () => {
    await db.pg.query(`insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values ($1, $2, 'Isha', 9, 'CBSE', 'en', 'en', 'IN-UP')`, [SIBLING, ACCOUNT]);
    const { chapterView, showcaseChapter } = await import('@/lib/family/chapters');
    const v = chapterView(showcaseChapter('nc.showcase.equal-fractions')!, 'en');
    ai.lines = [named('mathematics'), ...GOOD.map((g) => JSON.stringify(g))];
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'Why are these equal?', childId: SIBLING, tutor: { subject: 'mathematics', chapterKey: v.key, blockId: v.ids[0], childId: SIBLING } }, jar)));
    expect(ev.at(-1)).toEqual({ t: 'done', complete: true, missing: [], cut: false, chat: { chatId: expect.any(String), subject: 'mathematics' }, messageId: expect.any(String) });
    expect(ai.calls.at(-1)!.user).toContain(`asked while reading: ${v.title}`);
    const kept = await turns(CHILD);
    expect(kept).toEqual([
      { role: 'child', body: 'Why are these equal?', chapter_key: v.key, block_id: v.ids[0] },
      { role: 'tutor', body: null, chapter_key: null, block_id: null },
    ]);
    // W18-P1: the done line names the kept answer: this family's own tutor message for the chosen child, never the
    // sibling's the body named, never another family's.
    const named_ = (ev.at(-1) as { messageId: string }).messageId;
    expect((await db.pg.query(`select account_id, child_id, role from family.tutor_messages where message_id = $1`, [named_])).rows).toEqual([{ account_id: ACCOUNT, child_id: CHILD, role: 'tutor' }]);
    expect(named_).not.toBe(String((await db.pg.query(`select message_id from family.tutor_messages where child_id = $1 and role = 'child'`, [CHILD])).rows[0].message_id));
    expect((await db.pg.query(`select 1 from family.tutor_messages where message_id = $1 and account_id = $2`, [named_, OTHER])).rows).toEqual([]);
    expect(JSON.stringify((await db.pg.query(`select blocks from family.tutor_messages where child_id = $1 and role = 'tutor'`, [CHILD])).rows)).not.toMatch(/"type":"(check|practice)"|"options"/);
    expect(await turns(SIBLING)).toEqual([]);
    // A follow-up is answered but not kept again, so its done line names no message.
    const again = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'Why are these equal?', followUp: 'simpler', tutor: { subject: 'mathematics' } }, jar)));
    expect(again.filter((e: { t: string }) => e.t === 'done' && 'messageId' in e)).toEqual([]);
    expect((await turns(CHILD)).length).toBe(2);
  });
  it('a reader context that is not ours, or a file that is not this child’s, is refused before the tutor is asked', async () => {
    const before = ai.calls.length;
    const bad = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'Why are these equal?', tutor: { subject: 'mathematics', chapterKey: 'nc.showcase.equal-fractions', blockId: 'no-such-block' } }, jar)));
    expect(bad).toMatchObject([{ t: 'refused', reason: 'not_found' }]);
    const file = 'f5000000-0000-4000-8000-0000000000e1';
    const conv = (await db.pg.query(`insert into family.tutor_conversations (account_id, child_id, subject) values ($1, $2, 'mathematics') returning conversation_id`, [ACCOUNT, SIBLING])).rows[0].conversation_id;
    await db.pg.query(`insert into family.tutor_attachments (attachment_id, conversation_id, account_id, child_id, status, mime, size_bytes, storage_key) values ($1, $2, $3, $4, 'ready', 'image/png', 10, $5)`, [file, conv, ACCOUNT, SIBLING, `${ACCOUNT}/${SIBLING}/${file}.png`]);
    const sib = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'What is this?', tutor: { subject: 'mathematics', files: [file] } }, jar)));
    expect(sib).toMatchObject([{ t: 'refused', reason: 'not_found' }]);
    expect(ai.calls.length).toBe(before);
    expect((await R.understand.POST(post('/api/family/understand', { kind: 'question', text: 'What is this?', tutor: { subject: 'cooking' } }, jar))).status).toBe(400);
  });
});

// Slice 0, the evidence gate, read at the resolver: what counts as something to teach from.
describe('the evidence gate', () => {
  const resolve = async (input: Record<string, unknown>) => {
    const { prepareResolve, isNoLesson, settleNoLesson } = await import('@/lib/family/resolver');
    const { withFamilyContext } = await import('@/lib/family/db');
    const { listChildren } = await import('@/lib/family/children');
    const emitted: { t: string; reason?: string }[] = [];
    const prepared = await withFamilyContext({ accountId: ACCOUNT, tokenVersion: 0 }, async (c) => {
      const child = (await listChildren(c, ACCOUNT)).find((x) => x.childId === CHILD)!;
      const ctx = { accountId: ACCOUNT, child, childFirstNames: [], parentEmail: 'understand@example.org', day: '2026-12-14', refusalWords: (k: string) => k };
      return prepareResolve(c, ctx as never, { kind: 'question', subject: null, ...input } as never, null, (e) => emitted.push(e as never));
    });
    // A refused question's safety check, made as the route makes it: after the transaction.
    if (isNoLesson(prepared)) {
      await settleNoLesson(prepared, (e) => emitted.push(e as never), (fn) => withFamilyContext({ accountId: ACCOUNT, tokenVersion: 0 }, fn as never));
      return { pending: null, emitted };
    }
    return { pending: prepared, emitted };
  };
  const NOTHING = 'Who won the cricket match yesterday?';

  it('a scope that only says where the window was opened is not evidence: refused, the model not asked', async () => {
    const before = ai.calls.length;
    const meta = await resolve({ text: NOTHING, scope: { about: 'mathematics (Class 9)', text: 'The child opened the tutor from the Study page of mathematics, Class 9.', labs: [], grounded: false } });
    expect(meta.pending).toBeNull();
    expect(meta.emitted).toEqual([{ t: 'refused', reason: 'not_found', message: 'fam.understand.noLesson' }]);
    // A scope with no flag at all is read the same way: only buildScope says a scope carries lesson text.
    const bare = await resolve({ text: NOTHING, scope: { about: 'x', text: 'Rational numbers are fractions.', labs: [] } });
    expect(bare.pending).toBeNull();
    expect(ai.calls.length).toBe(before);
  });

  it('the window, opened from the Study page, sends a scope that is not evidence (end to end)', async () => {
    const before = ai.calls.length;
    const { en } = await import('@/lib/i18n/messages/en');
    const asked = async () => Number((await db.pg.query(`select coalesce(sum(asks), 0)::int n from content.topic_asks where class_level = 9 and subject = 'mathematics' and topic_key = '*'`)).rows[0].n);
    const askedBefore = await asked();
    const ev = await events(await R.understand.POST(post('/api/family/understand', { kind: 'question', text: NOTHING, tutor: { subject: 'mathematics', where: { kind: 'study_subject', key: 'mathematics' } } }, jar)));
    expect(ev.filter((e) => e.t === 'block')).toEqual([]);
    expect(ev.at(-1)).toMatchObject({ t: 'refused', reason: 'not_found', message: en['fam.understand.noLesson'] });
    expect(ai.calls.length).toBe(before);
    // The refusal is counted for the content factory (C634): the subject, no topic, and nothing about the child.
    expect(await asked()).toBe(askedBefore + 1);
  });

  it('a scope carrying our own published lesson text (grounded) is answered from it', async () => {
    const r = await resolve({ text: NOTHING, scope: { about: 'Number System', text: 'Class 9 mathematics, chapter "Number System". Rational numbers are fractions.', labs: [], grounded: true } });
    expect(r.emitted.filter((e) => e.t === 'refused')).toEqual([]);
    expect(r.pending).not.toBeNull();
  });

  it('a follow-up after the child switched chapter is searched on the earlier question, so it still has its passages', async () => {
    const memory = { summary: null, turns: [{ role: 'child', text: 'What are rational numbers?' }, { role: 'tutor', text: 'Rational numbers can be written as a fraction.' }] };
    // The chapter now open (the made-up test chapter) has none of these words; the earlier question's chapter has.
    const r = await resolve({ text: 'samajh nahi aaya', chapterKey: 'cbse.c9.science.u9.ch99', memory });
    expect(r.emitted.filter((e) => e.t === 'refused')).toEqual([]);
    expect(r.pending?.teach?.passages.map((p) => p.chapterKey)).toContain('cbse.c9.mathematics.u1.ch01');
    // The same words with no earlier turn have nothing to teach from.
    const alone = await resolve({ text: 'samajh nahi aaya', chapterKey: 'cbse.c9.science.u9.ch99' });
    expect(alone.pending).toBeNull();
    expect(alone.emitted.at(-1)).toMatchObject({ t: 'refused', reason: 'not_found' });
    // A plain follow-up that points back ("and why is that?") is searched the same way.
    const back = await resolve({ text: 'and why is that?', chapterKey: 'cbse.c9.science.u9.ch99', memory });
    expect(back.pending?.teach?.passages.map((p) => p.chapterKey)).toContain('cbse.c9.mathematics.u1.ch01');
  });

  it('a new question typed in the same chat borrows no earlier lesson: it is refused', async () => {
    const memory = { summary: null, turns: [{ role: 'child', text: 'What are rational numbers?' }, { role: 'tutor', text: 'Rational numbers can be written as a fraction.' }] };
    for (const text of [NOTHING, 'Who won this match?', 'Is it raining today?', 'क्रिकेट मैच किसने जीता, वहाँ कौन था?']) {
      const r = await resolve({ text, memory });
      expect(r.pending, text).toBeNull();
      expect(r.emitted.at(-1), text).toMatchObject({ t: 'refused', reason: 'not_found' });
    }
    // A reply with no words of its own does borrow it.
    for (const text of ['can you show it with an example?', 'aur kyun?', 'इसका मतलब क्या है?']) expect((await resolve({ text, memory })).pending, text).not.toBeNull();
  });
});
