import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { PAGE_LETTERS, isNoLesson, ownPage, prepareResolve, type ResolveInput, type ResolverContext } from '@/lib/family/resolver';

// C720: a page of the child's own book, photographed and sent with a question, is the lesson the tutor teaches from: a
// child of any board, in any language, is not told "no checked lesson" while holding the page. One short question in a
// photo is not a page. On the real migrations (PGlite) and the real resolver; the AI platform is stood in for.

const ai = vi.hoisted(() => ({ asked: [] as { profile: string; system: string }[] }));
vi.mock('@/lib/ai/platform', async (original) => ({
  ...(await original<typeof import('@/lib/ai/platform')>()),
  activePromptVersion: async (_db: unknown, profile: string) => (profile === 'family.resolver' ? 'v19' : 'v1'),
  prepareText: async (_db: unknown, _ctx: unknown, profile: string, request: { system: string }) => {
    ai.asked.push({ profile, system: request.system });
    return { ok: true, text: { send: async () => ({ result: { ok: true, text: '', tokensIn: 1, tokensOut: 1, provider: 'stand-in', model: 'm' }, record: async () => {} }) } };
  },
  dailyRequestsLeft: async () => 100,
  prepareModeration: async () => ({ ok: true, moderation: { check: async () => ({ safe: true, categories: [] }), record: async () => {} } }),
}));

const ACCOUNT = 'c7200000-0000-4000-8000-0000000000a1';
const CHILD = 'c7200000-0000-4000-8000-0000000000c1';
const MARATHI = 'छत्रपती शिवाजी महाराजांनी स्वराज्याची स्थापना केली. त्यांनी रायगड ही राजधानी निवडली. मावळे हे त्यांचे विश्वासू सैनिक होते. किल्ले बांधणे, आरमार उभारणे आणि शेतकऱ्यांचे रक्षण करणे ही त्यांची महत्त्वाची कामे होती. त्यांच्या राज्यकारभारात अष्टप्रधान मंडळ होते. प्रत्येक प्रधानाकडे एक खाते होते.';
const page = (text: string) => `[File 1, photo]\n${text}`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  await db.pg.exec(`
    insert into family.accounts (account_id, email) values ('${ACCOUNT}', 'own-page@example.org');
    insert into family.consents (account_id, purpose, granted, verification_method, notice_version) values ('${ACCOUNT}', 'study_core', true, 'parent_tap', 'fam-notice-3');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values ('${CHILD}', '${ACCOUNT}', 'Riya', 7, 'STATE', 'en', 'en', 'IN-MH');
  `);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});
beforeEach(() => {
  ai.asked = [];
});

async function ask(input: Partial<Extract<ResolveInput, { kind: 'question' }>>) {
  const { withFamilyContext } = await import('@/lib/family/db');
  const { listChildren } = await import('@/lib/family/children');
  const said: string[] = [];
  const pending = await withFamilyContext({ accountId: ACCOUNT, tokenVersion: 0 }, async (tx) => {
    const child = (await listChildren(tx, ACCOUNT))[0];
    const ctx: ResolverContext = { accountId: ACCOUNT, child, childFirstNames: ['Riya'], parentEmail: 'own-page@example.org', day: '2027-01-02', refusalWords: (key) => key };
    return prepareResolve(tx as never, ctx, { kind: 'question', text: 'Explain this page to me', subject: null, windowSubject: 'marathi', ...input }, null, (e) => said.push(JSON.stringify(e)));
  });
  return { refused: pending === null || isNoLesson(pending), system: ai.asked.find((a) => a.profile === 'family.resolver')?.system ?? '', said };
}

describe('a page of the child’s own book', () => {
  it('is taught from, named as the page they sent, in a subject of their own state', async () => {
    const r = await ask({ attached: page(MARATHI) });
    expect([r.refused, r.said]).toEqual([false, []]);
    expect(r.system).toContain('[1] fam.tutor.ownPage: छत्रपती शिवाजी महाराजांनी');
    expect(r.system).toContain('marathi');
    // Never said to be outside the child's book: it is their book.
    expect(r.system).not.toMatch(/not from their (book|chapter)/);
  });

  it('is not one short question, a drawing, or nothing at all: those still need a lesson', async () => {
    expect((await ask({ attached: page('What is the capital of the Maratha empire?') })).refused).toBe(true);
    expect((await ask({ attached: page(MARATHI), sketch: true })).refused).toBe(true);
    expect((await ask({})).refused).toBe(true);
    expect(ai.asked.filter((a) => a.profile === 'family.resolver')).toEqual([]);
  });

  it('is measured in letters of any script, without our own file headings', () => {
    expect(ownPage(page('a'.repeat(PAGE_LETTERS - 1)), 'T')).toBeNull();
    expect(ownPage(page('a'.repeat(PAGE_LETTERS)), 'T')).toEqual({ chapterKey: '', title: 'T', text: 'a'.repeat(PAGE_LETTERS), score: 1 });
    expect(ownPage(`[File 1, photo]\n${'1 + 2 = 3; '.repeat(60)}`, 'T')).toBeNull();
  });
});
