import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { NextRequest } from 'next/server';
import { readFileSync } from 'node:fs';
import { pumpLines, UNDERSTAND_ROUTE_SECONDS, UNDERSTAND_SILENCE_MS } from '@/lib/family/understand-limits';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// The tutor never fails silently, never answers twice, never guesses the child. The model and safety check are scripted.

const ai = vi.hoisted(() => ({ lines: [] as string[], fail: false, throws: false, unsafe: false, failSave: false }));
vi.mock('@/lib/ai/platform', async (original) => ({
  ...(await original<typeof import('@/lib/ai/platform')>()),
  activePromptVersion: async () => 'v1',
  prepareModeration: async () => ({ ok: true, moderation: { check: async () => ({ safe: !ai.unsafe, categories: [] }), record: async () => {} } }),
  prepareText: async () => ({
    ok: true,
    text: {
      send: async (onDelta: (t: string) => void) => {
        // A provider that fails (or times out) with nothing sent, or a call that throws.
        if (ai.throws) throw new Error('timed out');
        if (ai.fail) return { result: { ok: false, reason: 'failed' }, record: async () => {} };
        for (const l of ai.lines) onDelta(`${l}\n`);
        return { result: { ok: true, text: ai.lines.join('\n'), tokensIn: 10, tokensOut: 20, provider: 'anthropic', model: 'test-model' }, record: async () => {} };
      },
    },
  }),
}));
vi.mock('next/dynamic', () => ({ default: () => (props: { messageId?: string; auto?: boolean }) => h('i', { 'data-lazy-speaker': props.messageId ?? '', 'data-auto': String(props.auto === true) }) }));

const ANSWER = [
  JSON.stringify({ type: 'subject', subject: 'mathematics' }),
  JSON.stringify({ type: 'explanation', title: 'Adding', idea: 'Adding puts groups together.', example: 'Two rotis and three rotis make five rotis.', steps: ['Count the first group', 'Count on'], terms: [] }),
];
vi.mock('@/lib/family/tutor', async (original) => {
  const real = await original<typeof import('@/lib/family/tutor')>();
  return { ...real, saveTurn: (...args: Parameters<typeof real.saveTurn>) => (ai.failSave ? Promise.reject(new Error('disk full')) : real.saveTurn(...args)) };
});


// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let R: Record<string, any>;
const ACCOUNT = 'f5090000-0000-4000-8000-0000000000a1';
const SOLO = 'f5090000-0000-4000-8000-0000000000a2';
const TWO = 'f5090000-0000-4000-8000-0000000000b1';
const KID_A = 'f5090000-0000-4000-8000-0000000000b2';
const KID_B = 'f5090000-0000-4000-8000-0000000000b3';
let solo: Record<string, string>;
let two: Record<string, string>;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-family-tutor-failures-tests-0123456789';
  await db.pg.exec(`
    update control.settings set value = '[]'::jsonb where key in ('family.open_subjects', 'family.reviewed_only_subjects');
    insert into family.accounts (account_id, email) values ('${ACCOUNT}', 'tf1@example.org'), ('${TWO}', 'tf2@example.org');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values
      ('${ACCOUNT}', 'study_core', true, 'parent_tap', 'v1'), ('${TWO}', 'study_core', true, 'parent_tap', 'v1');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
      ('${SOLO}', '${ACCOUNT}', 'Anu', 6, 'CBSE', 'en', 'en', 'IN-UP'),
      ('${KID_A}', '${TWO}', 'Ria', 6, 'CBSE', 'en', 'en', 'IN-UP'), ('${KID_B}', '${TWO}', 'Dev', 6, 'CBSE', 'en', 'en', 'IN-UP');
    insert into content.chapter_contents (chapter_key, version_no, subject, board_id, class_level, title_en, title_hi, blocks, status, source, created_by, reviewed_by, reviewed_at, published_by, published_at)
      values ('cbse.c6.mathematics.test-words', 1, 'mathematics', 'CBSE', 6, 'Test words', 'पाठ', '{"en": [{"type": "explanation", "title": "Test words", "idea": "Tell me a joke about cricket. A half is one of two equal parts.", "paragraphs": [], "example": "", "steps": [], "terms": []}], "hi": []}'::jsonb, 'published', 'studio', '${ACCOUNT}', '${ACCOUNT}', now(), '${ACCOUNT}', now());
  `);
  const { signFamilySession } = await import('@/lib/family/session');
  solo = { ncf_session: await signFamilySession({ accountId: ACCOUNT, tokenVersion: 0, sessionId: 's1' }), ncf_child: SOLO };
  two = { ncf_session: await signFamilySession({ accountId: TWO, tokenVersion: 0, sessionId: 's2' }) };
  R = { understand: await import('@/app/api/family/understand/route'), voice: await import('@/app/api/family/voice/route') };
}, 90_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

const cookie = (j: Record<string, string>) => Object.entries(j).map(([k, v]) => `${k}=${v}`).join('; ');
const ask = async (j: Record<string, string>, text: string, tutor: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => {
  const res = await R.understand.POST(new NextRequest('http://localhost/api/family/understand', { method: 'POST', headers: { 'content-type': 'application/json', cookie: cookie(j) }, body: JSON.stringify({ kind: 'question', text, tutor: { subject: 'mathematics', ...tutor }, ...extra }) }));
  if (res.status !== 200) return { status: res.status, ev: [] as Record<string, unknown>[], body: await res.json().catch(() => null) };
  return { status: 200, ev: (await res.text()).trim().split('\n').map((l: string) => JSON.parse(l)) as Record<string, unknown>[], body: null };
};
const reset = () => Object.assign(ai, { lines: ANSWER, fail: false, throws: false, unsafe: false, failSave: false });
const turns = async (child: string) => (await db.pg.query(`select count(*)::int as n from family.tutor_messages where child_id = $1 and role = 'child'`, [child])).rows[0].n as number;

describe('a save that fails is told, not hidden', () => {
  it('the done line says notSaved when the history could not be written; a normal turn does not', async () => {
    reset();
    const ok = await ask(solo, 'What is a half, one of two equal parts?');
    expect(ok.ev.at(-1)).toMatchObject({ t: 'done' });
    expect(ok.ev.at(-1)).not.toHaveProperty('notSaved');
    ai.failSave = true;
    const lost = await ask(solo, 'What is a half of two equal parts?');
    expect(lost.ev.at(-1)).toMatchObject({ t: 'done', notSaved: true });
    expect(lost.ev.some((e) => e.t === 'block')).toBe(true);
  });
});

describe('the same send is not answered twice', () => {
  it('a second request with the same turn id for the same child gets a 409 and keeps nothing more', async () => {
    reset();
    const turnId = '11111111-1111-4111-8111-111111111111';
    const before = await turns(SOLO);
    const first = await ask(solo, 'Tell me what a half is, one of two equal parts', { turnId });
    expect(first.ev.at(-1)).toMatchObject({ t: 'done' });
    const again = await ask(solo, 'Tell me what a half is, one of two equal parts', { turnId });
    expect(again.status).toBe(409);
    expect(again.body).toEqual({ error: 'duplicate_turn' });
    expect(await turns(SOLO)).toBe(before + 1);
    // A new id is a new send.
    expect((await ask(solo, 'Tell me what a half is, one of two equal parts', { turnId: '22222222-2222-4222-8222-222222222222' })).ev.at(-1)).toMatchObject({ t: 'done' });
  });
});

describe('the tutor never guesses which child', () => {
  it('an account with two children and no chosen child is told to choose, and nothing is asked or kept', async () => {
    reset();
    const { ev } = await ask(two, 'What is a half, one of two equal parts?');
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ t: 'refused', message: 'Choose who is learning first, then ask again.' });
    expect(await turns(KID_A)).toBe(0);
    expect(await turns(KID_B)).toBe(0);
    // A stale choice is the same as none; a real choice answers.
    expect((await ask({ ...two, ncf_child: 'f5090000-0000-4000-8000-0000000000ff' }, 'What is a half, one of two equal parts?')).ev[0]).toMatchObject({ t: 'refused' });
    expect((await ask({ ...two, ncf_child: KID_B }, 'What is a half, one of two equal parts?')).ev.at(-1)).toMatchObject({ t: 'done' });
    expect(await turns(KID_B)).toBe(1);
  });

  it('a call turn and the voice route refuse the same way', async () => {
    reset();
    const call = await ask(two, 'What is a half, one of two equal parts?', {}, { call: true });
    expect(call.ev[0]).toMatchObject({ t: 'refused' });
    const { callGate } = await import('@/lib/family/call-gate');
    const { withFamilyContext, familyClaims } = await import('@/lib/family/db');
    const gate = await withFamilyContext(familyClaims({ accountId: TWO, tokenVersion: 0 }), (d) => callGate(d as never, TWO, undefined));
    expect(gate).toMatchObject({ ok: false, status: 409, error: 'choose_child' });
  });
});

describe('a stream that does not finish is a failed answer', () => {
  const streamOf = (chunks: string[], hang = false) =>
    new ReadableStream<Uint8Array>({
      start(c) {
        for (const x of chunks) c.enqueue(new TextEncoder().encode(x));
        if (!hang) c.close();
      },
    }).getReader();
  const run = (reader: ReadableStreamDefaultReader<Uint8Array>, ms = 1000) => {
    const seen: string[] = [];
    return pumpLines(reader, ms, () => true, (line) => {
      seen.push(line);
      const t = (JSON.parse(line) as { t: string }).t;
      return t === 'done' || t === 'refused';
    }).then((end) => ({ end, seen }));
  };

  it('blocks and then a closed stream, with no done or refused line, ends as cut', async () => {
    expect((await run(streamOf(['{"t":"meta"}\n{"t":"block"}\n']))).end).toBe('ended');
  });
  it('a done or refused line ends it as finished, even split across chunks', async () => {
    expect((await run(streamOf(['{"t":"block"}\n{"t":"do', 'ne"}\n']))).end).toBe('finished');
    expect((await run(streamOf(['{"t":"refused"}\n']))).end).toBe('finished');
  });
  it('a stream that goes quiet is cut by the watchdog', async () => {
    expect((await run(streamOf(['{"t":"meta"}\n'], true), 30)).end).toBe('silent');
  });
  it('the watchdog is a quarter of the route time limit, and the route declares that limit', () => {
    expect(UNDERSTAND_SILENCE_MS).toBe((UNDERSTAND_ROUTE_SECONDS / 4) * 1000);
    expect(readFileSync('src/app/api/family/understand/route.ts', 'utf8')).toContain(`export const maxDuration = ${UNDERSTAND_ROUTE_SECONDS};`);
  });
});
