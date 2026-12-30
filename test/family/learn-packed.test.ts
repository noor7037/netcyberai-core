import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { NextRequest } from 'next/server';
import { tmpdir } from 'os';
import path from 'path';
import { gzipSync } from 'zlib';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// C660: on a deployment the reader's chapter data is there only as packed/<file>.gz. The reader route must still serve
// it, byte for byte, and must still refuse a path whose real file leaves the reader or labs folders.
const asked = vi.hoisted(() => ({ held: false as boolean | 'down', chapters: [] as unknown[] }));
vi.mock('@/lib/family/db', () => ({
  familyClaims: (s: unknown) => s,
  withFamilyContext: async (_: unknown, fn: (db: unknown) => unknown) => {
    if (asked.held === 'down') throw new Error('no database');
    return fn({ query: async (_sql: string, args: unknown[]) => (asked.chapters.push(args[0]), { rows: [{ held: asked.held }] }) });
  },
}));
vi.mock('@/lib/family/request', () => ({ requireFamily: async () => ({ session: { accountId: 'acc' } }) }));

const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'learn-packed-')));
const chapter = JSON.stringify({ chapter_key: 'u.c10.science.jesc1.ch10', title: { en: 'Light', hi: 'प्रकाश' } });
const question = (n: number) => ({ id: `q${n}`, type: 'mcq', bloom: 'recall', q: { en: `Question ${n}`, hi: `सवाल ${n}` }, options: ['a', 'b', 'c', 'd'], answer: 0 });
const tested = JSON.stringify({ chapter_key: 'u.c10.science.jesc1.ch12', topics: [{ id: 't01', check: { draw: 5, pass: 4, items: [1, 2, 3, 4, 5, 6, 7, 8].map(question) } }] });
let GET: (req: never, ctx: { params: { path: string[] } }) => Promise<Response>;

beforeAll(async () => {
  mkdirSync(path.join(root, 'reader', 'content', 'c10', 'science'), { recursive: true });
  mkdirSync(path.join(root, 'labs'), { recursive: true });
  mkdirSync(path.join(root, 'packed', 'reader', 'content', 'c10', 'science'), { recursive: true });
  mkdirSync(path.join(root, 'packed', 'labs'), { recursive: true });
  writeFileSync(path.join(root, 'packed', 'reader', 'content', 'c10', 'science', 'jesc1-ch10.json.gz'), gzipSync(chapter));
  writeFileSync(path.join(root, 'packed', 'reader', 'content', 'c10', 'science', 'u.c10.science.jesc1.ch12.json.gz'), gzipSync(tested));
  vi.spyOn(process, 'cwd').mockReturnValue(root);
  ({ GET } = (await import('@/app/(family)/family/(app)/learn/[...path]/route')) as unknown as { GET: typeof GET });
});
afterAll(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

const get = (parts: string[]) => {
  return GET(new NextRequest(`http://x/family/learn/${parts.join('/')}`) as never, { params: { path: parts } });
};

describe('the reader route on a deployment (packed data only)', () => {
  it('serves a chapter from its packed copy with the same bytes and the data cache rule', async () => {
    const res = await get(['reader', 'content', 'c10', 'science', 'jesc1-ch10.json']);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(chapter);
    expect(res.headers.get('content-type')).toMatch(/json/);
    expect(res.headers.get('cache-control')).toBe('private, max-age=300, stale-while-revalidate=86400');
  });

  it('leaves the kept questions out while a school tests on the chapter, and when the database cannot say (C679)', async () => {
    const items = async () => JSON.parse(await (await get(['reader', 'content', 'c10', 'science', 'u.c10.science.jesc1.ch12.json'])).text()).topics[0].check.items.map((i: { id: string }) => i.id);
    asked.held = false;
    expect(await items()).toHaveLength(8);
    expect(asked.chapters.at(-1)).toBe('u.c10.science.jesc1.ch12');
    asked.held = true;
    const left = await items();
    expect(left).toHaveLength(5);
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    asked.held = 'down';
    expect(await items()).toEqual(left);
    quiet.mockRestore();
    asked.held = false;
  });

  it('answers not found when neither the file nor its packed copy is there', async () => {
    expect((await get(['reader', 'content', 'c10', 'science', 'jesc1-ch99.json'])).status).toBe(404);
  });

  it('refuses a packed copy whose real path leaves the packed reader folder', async () => {
    const outside = path.join(root, 'elsewhere.json.gz');
    writeFileSync(outside, gzipSync('{"secret":true}'));
    symlinkSync(outside, path.join(root, 'packed', 'reader', 'content', 'c10', 'science', 'jesc1-ch11.json.gz'));
    expect((await get(['reader', 'content', 'c10', 'science', 'jesc1-ch11.json'])).status).toBe(404);
  });
});
