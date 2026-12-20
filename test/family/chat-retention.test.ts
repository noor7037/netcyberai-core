import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { chatRetentionHandler, removeOldChats } from '@/lib/family/chat-retention';
import { MemoryFileStorage } from '@/lib/storage/file-storage';

// C652 (Decision Log C645): a child's raw tutor chat is kept 90 days, on the real migrations (PGlite). Turns older than
// that go, files first; the chat's summary, day and count stay; the title (the child's words) is cleared when its question
// goes. Made-up people only.

const A = 'c6520000-0000-4000-8000-0000000000a1';
const B = 'c6520000-0000-4000-8000-0000000000b1';
const KID_A = 'c6520000-0000-4000-8000-0000000000c1';
const KID_B = 'c6520000-0000-4000-8000-0000000000c2';
const NOW = new Date('2026-12-20T00:00:00Z');
const CUT = NOW.getTime() - 90 * 86_400_000; // a turn at exactly this moment is kept
const at = (ms: number) => new Date(ms).toISOString();
const LAST = '2026-06-01T00:00:00Z';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Tx = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> };
const asRole = <T>(role: string, fn: (tx: Tx) => Promise<T>): Promise<T> =>
  db.pg.transaction(async (tx: Tx) => {
    await tx.query(`set local role ${role}`);
    return fn(tx);
  });
const platform = <T>(fn: (tx: never) => Promise<T>) => asRole('nca_super', (tx) => fn(tx as never));
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const refused = async (fn: () => Promise<unknown>) => {
  try {
    await fn();
    return 'allowed';
  } catch (e) {
    return String((e as Error).message);
  }
};

// A chat with its summary and title; the owner is A's child unless said.
async function chat(o: { id?: string; account?: string; child?: string; title?: string | null; summary?: string | null; turns?: number; subject?: string } = {}) {
  const id = o.id ?? randomUUID();
  await q(
    `insert into family.tutor_conversations (conversation_id, account_id, child_id, subject, title, summary, summary_turns, turn_count, status, created_at, updated_at, last_at)
     values ($1, $2, $3, $4, $5, $6, 0, $7, 'open', $8, $8, $8)`,
    [id, o.account ?? A, o.child ?? KID_A, o.subject ?? 'mathematics', o.title === undefined ? 'Why is one half the same as two fourths' : o.title, o.summary === undefined ? 'Equal fractions, practised.' : o.summary, o.turns ?? 3, LAST]
  );
  return id;
}
async function turn(conv: string, ms: number, role: 'child' | 'tutor' = 'child', account = A, child = KID_A) {
  const id = randomUUID();
  await q(
    role === 'child'
      ? `insert into family.tutor_messages (message_id, conversation_id, account_id, child_id, role, body, created_at) values ($1, $2, $3, $4, 'child', 'a question', $5)`
      : `insert into family.tutor_messages (message_id, conversation_id, account_id, child_id, role, blocks, created_at) values ($1, $2, $3, $4, 'tutor', '[]'::jsonb, $5)`,
    [id, conv, account, child, at(ms)]
  );
  return id;
}
async function file(conv: string, msg: string | null, storage: MemoryFileStorage, o: { keptFor?: 'test'; account?: string; child?: string } = {}) {
  const account = o.account ?? A;
  const child = o.child ?? KID_A;
  const attachmentId = randomUUID();
  const key = `${account}/${child}/${attachmentId}.png`;
  await q(
    `insert into family.tutor_attachments (attachment_id, conversation_id, account_id, child_id, message_id, status, mime, size_bytes, storage_key, kept_for) values ($1, $2, $3, $4, $5, 'ready', 'image/png', 10, $6, $7)`,
    [attachmentId, conv, account, child, msg, key, o.keptFor ?? null]
  );
  await storage.put(key, new Uint8Array([1]), 'image/png');
  return { attachmentId, key };
}
const quiz = (conv: string) =>
  q(
    `insert into family.session_quizzes (account_id, child_id, conversation_id, session_day, subject, title, items, review_due_on)
     values ($1, $2, $3, '2026-06-01', 'mathematics', 'A quiz', '[{"q":1}]'::jsonb, array['2026-06-02','2026-06-08','2026-06-20']::date[])`,
    [A, KID_A, conv]
  );
const run = (storage: MemoryFileStorage, storageWorks?: () => Promise<boolean>) => removeOldChats({ platform: platform as never, storage, now: () => NOW, storageWorks });
const messages = async (conv: string) => (await q(`select message_id from family.tutor_messages where conversation_id = $1 order by created_at`, [conv])).map((r: { message_id: string }) => r.message_id);
const chatRow = async (conv: string) => (await q(`select * from family.tutor_conversations where conversation_id = $1`, [conv]))[0];

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into family.accounts (account_id, email) values ('${A}', 'retention-a@example.org'), ('${B}', 'retention-b@example.org');
    insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values
      ('${KID_A}', '${A}', 'Aarav', 6, 'CBSE', 'en', 'en', 'IN-HR'), ('${KID_B}', '${B}', 'Kabir', 6, 'CBSE', 'en', 'en', 'IN-HR');
  `);
}, 120_000);
afterAll(async () => db?.stop());
beforeEach(async () => {
  await db.pg.exec(`delete from family.session_quizzes; delete from family.tutor_attachments; delete from family.tutor_messages; delete from family.tutor_conversations`);
});

describe('which turns go', () => {
  it('a turn made exactly 90 days ago stays; one second older goes; one second newer stays', async () => {
    const c = await chat();
    const old = await turn(c, CUT - 1000);
    const edge = await turn(c, CUT);
    const fresh = await turn(c, CUT + 1000);
    const out = await run(new MemoryFileStorage());
    expect(out.turns).toBe(1);
    expect(await messages(c)).toEqual([edge, fresh]);
    expect(await messages(c)).not.toContain(old);
  });

  it('a chat with old and new turns keeps the new ones and its summary; the title goes with the question it came from', async () => {
    const c = await chat();
    const named = await chat({ title: 'a quest' });
    await turn(named, CUT - 5 * 86_400_000);
    await turn(named, NOW.getTime() - 86_400_000);
    await turn(c, CUT - 5 * 86_400_000);
    await turn(c, CUT - 5 * 86_400_000 + 1000, 'tutor');
    const fresh = await turn(c, NOW.getTime() - 86_400_000);
    await run(new MemoryFileStorage());
    expect(await messages(c)).toEqual([fresh]);
    expect(await chatRow(c)).toMatchObject({ title: null, summary: 'Equal fractions, practised.', turn_count: 3, status: 'open' });
    // This title is the start of a question that is still there.
    expect(await chatRow(named)).toMatchObject({ title: 'a quest' });
  });

  it('another family’s recent chat is untouched, and its old turns go as well', async () => {
    const mine = await chat({ account: B, child: KID_B });
    const keep = await turn(mine, NOW.getTime() - 86_400_000, 'child', B, KID_B);
    await turn(mine, CUT - 86_400_000, 'child', B, KID_B);
    const theirs = await chat();
    const gone = await turn(theirs, CUT - 86_400_000);
    await run(new MemoryFileStorage());
    expect(await messages(mine)).toEqual([keep]);
    expect(await messages(theirs)).not.toContain(gone);
  });
});

describe('files first, then rows', () => {
  it('removes every file of a turn (kept key and pending key) while its row still stands, then the turn and its file rows', async () => {
    const s = new MemoryFileStorage();
    const c = await chat();
    const m = await turn(c, CUT - 86_400_000);
    const f1 = await file(c, m, s);
    const f2 = await file(c, m, s);
    const seen: { key: string; rowStillThere: boolean }[] = [];
    const remove = s.remove.bind(s);
    s.remove = async (key: string) => {
      seen.push({ key, rowStillThere: (await q(`select 1 from family.tutor_messages where message_id = $1`, [m])).length === 1 });
      return remove(key);
    };
    const out = await run(s);
    expect(out).toMatchObject({ turns: 1, filesTurns: 1, deferred: false });
    expect(seen.filter((x) => x.key === f1.key || x.key === f2.key)).toHaveLength(2);
    expect(seen.every((x) => x.rowStillThere)).toBe(true);
    expect(seen.some((x) => x.key.startsWith(`pending/${A}/`))).toBe(true);
    expect(s.files.has(f1.key) || s.files.has(f2.key)).toBe(false);
    expect(await q(`select 1 from family.tutor_attachments`)).toEqual([]);
    expect(await messages(c)).toEqual([]);
  });

  it('when storage fails the turns with files stay, the turns without files go, and the next run finishes', async () => {
    const s = new MemoryFileStorage();
    const withFile = await chat({ title: 'with a photo' });
    const m1 = await turn(withFile, CUT - 86_400_000);
    const f = await file(withFile, m1, s);
    const plain = await chat({ title: 'no photo' });
    await turn(plain, CUT - 86_400_000);
    const remove = s.remove.bind(s);
    s.remove = async () => {
      throw new Error('storage down');
    };
    const first = await run(s);
    expect(first).toMatchObject({ turns: 1, deferred: true });
    expect(await messages(withFile)).toEqual([m1]);
    expect((await q(`select 1 from family.tutor_attachments where attachment_id = $1`, [f.attachmentId])).length).toBe(1);
    expect(s.files.has(f.key)).toBe(true);
    expect((await chatRow(withFile)).title).toBe('with a photo');
    expect(await messages(plain)).toEqual([]);
    expect((await chatRow(plain)).title).toBeNull();
    s.remove = remove;
    const second = await run(s);
    expect(second).toMatchObject({ turns: 1, deferred: false });
    expect(await messages(withFile)).toEqual([]);
    expect(s.files.has(f.key)).toBe(false);
  });

  it('a failure part way through a turn’s files keeps that turn; an earlier turn that finished is removed', async () => {
    const s = new MemoryFileStorage();
    const c = await chat();
    const first = await turn(c, CUT - 3 * 86_400_000);
    await file(c, first, s);
    const second = await turn(c, CUT - 2 * 86_400_000);
    const a = await file(c, second, s);
    await file(c, second, s);
    const remove = s.remove.bind(s);
    s.remove = async (key: string) => {
      if (key.includes(a.attachmentId)) throw new Error('refused');
      return remove(key);
    };
    await run(s);
    expect(await messages(c)).toEqual([second]);
    expect((await q(`select count(*)::int as n from family.tutor_attachments where message_id = $1`, [second]))[0].n).toBe(2);
  });

  it('when storage is reported down nothing with a file is touched, turns without files still go', async () => {
    const s = new MemoryFileStorage();
    const c = await chat();
    const m = await turn(c, CUT - 86_400_000);
    await file(c, m, s);
    const p = await turn(c, CUT - 86_400_000 + 1);
    const out = await run(s, async () => false);
    expect(out.deferred).toBe(true);
    expect(await messages(c)).toEqual([m]);
    expect(await messages(c)).not.toContain(p);
  });

  it('a chapter test photo has no turn and is never touched, nor is its chat row', async () => {
    const s = new MemoryFileStorage();
    const c = await chat({ summary: null });
    await turn(c, CUT - 86_400_000);
    const photo = await file(c, null, s, { keptFor: 'test' });
    await run(s);
    expect((await q(`select 1 from family.tutor_attachments where attachment_id = $1`, [photo.attachmentId])).length).toBe(1);
    expect(s.files.has(photo.key)).toBe(true);
    expect(await chatRow(c)).toMatchObject({ title: null });
  });
});

describe('the chat when its last turn is gone', () => {
  it('keeps the row, the summary, the count and the dates; clears the title; moves nothing up the list', async () => {
    const c = await chat();
    await turn(c, CUT - 86_400_000);
    const before = await chatRow(c);
    await run(new MemoryFileStorage());
    const after = await chatRow(c);
    expect(after.title).toBeNull();
    expect({ ...after, title: before.title }).toEqual(before);
  });

  it('removes a chat that has no turn, no summary, no quiz and no file; keeps one with a quiz', async () => {
    const empty = await chat({ summary: null });
    await turn(empty, CUT - 86_400_000);
    const withQuiz = await chat({ summary: null });
    await turn(withQuiz, CUT - 86_400_000);
    await quiz(withQuiz);
    await run(new MemoryFileStorage());
    expect(await chatRow(empty)).toBeUndefined();
    expect(await chatRow(withQuiz)).toMatchObject({ title: null });
    expect((await q(`select 1 from family.session_quizzes where conversation_id = $1`, [withQuiz])).length).toBe(1);
  });

  it('a new empty chat, with no turn yet, is not removed', async () => {
    const fresh = await chat({ title: null, summary: null, turns: 0 });
    const other = await chat();
    await turn(other, CUT - 86_400_000);
    await run(new MemoryFileStorage());
    expect(await chatRow(fresh)).toBeDefined();
  });

  it('the tables that point at a chat are exactly the three this job knows', async () => {
    const rows = await q(
      `select c.conrelid::regclass::text as t from pg_constraint c where c.contype = 'f' and c.confrelid = 'family.tutor_conversations'::regclass order by 1`
    );
    expect(rows.map((r: { t: string }) => r.t)).toEqual(['family.session_quizzes', 'family.tutor_attachments', 'family.tutor_messages']);
  });
});

describe('the job', () => {
  it('running twice changes nothing the second time', async () => {
    const s = new MemoryFileStorage();
    const c = await chat();
    const m = await turn(c, CUT - 86_400_000);
    await file(c, m, s);
    await turn(c, NOW.getTime() - 1000);
    const lone = await chat({ summary: null });
    await turn(lone, CUT - 86_400_000);
    await run(s);
    const snap = async () => JSON.stringify([await q(`select * from family.tutor_conversations order by conversation_id`), await q(`select message_id from family.tutor_messages order by message_id`), await q(`select attachment_id from family.tutor_attachments`), [...s.files.keys()]]);
    const one = await snap();
    const again = await run(s);
    expect(again).toMatchObject({ turns: 0, deferred: false });
    expect(await snap()).toBe(one);
  });

  it('the handler runs it and hands the counts to the log, which holds nothing of a child', async () => {
    const c = await chat();
    await turn(c, CUT - 86_400_000);
    const noted: unknown[] = [];
    await chatRetentionHandler({ platform: platform as never, storage: new MemoryFileStorage(), now: () => NOW, note: (x) => noted.push(x) })();
    expect(noted).toEqual([{ turns: 1, filesTurns: 0, deferred: false }]);
    expect(await messages(c)).toEqual([]);
  });

  it('is queued once a day, by the India day, and only when the deployed runner can run it', async () => {
    await q(`delete from jobs where type = $1`, ['family.chat_retention']);
    await q(`update platform_settings set value = '[]'::jsonb where key = 'jobs.handlers'`);
    await q(`select public.family_chat_retention_enqueue()`);
    expect(await q(`select 1 from jobs where type = $1`, ['family.chat_retention'])).toEqual([]);
    await q(`update platform_settings set value = $1::jsonb where key = 'jobs.handlers'`, [JSON.stringify(['family.chat_retention'])]);
    await q(`select public.family_chat_retention_enqueue()`);
    await q(`select public.family_chat_retention_enqueue()`);
    const rows = await q(`select idempotency_key, payload from jobs where type = $1`, ['family.chat_retention']);
    expect(rows).toHaveLength(1);
    expect(rows[0].idempotency_key).toBe(`family.chat_retention:${rows[0].payload.day}`);
    expect(rows[0].payload.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('who may call it', () => {
  const calls = [
    `select * from family.chat_retention_files(now(), 30, 10)`,
    `select family.chat_retention_remove_turns(now(), 30, array[]::uuid[])`,
    `select family.chat_retention_remove_plain(now(), 30, 10)`,
  ];
  it('refuses fewer than 90 days', async () => {
    for (const sql of calls) expect(await refused(() => asRole('nca_super', (tx) => tx.query(sql)))).toMatch(/keep at least 90 days/);
    for (const sql of calls) expect(await refused(() => asRole('nca_super', (tx) => tx.query(sql.replace('30', '89'))))).toMatch(/keep at least 90 days/);
  });

  it('family_app, app_user, anon and authenticated cannot run any of them; only nca_super runs three, and nobody the tidy', async () => {
    const live = [`select * from family.chat_retention_files(now(), 90, 10)`, `select family.chat_retention_remove_turns(now(), 90, array[]::uuid[])`, `select family.chat_retention_remove_plain(now(), 90, 10)`, `select family.chat_retention_tidy(array[]::uuid[])`];
    for (const role of ['family_app', 'app_user', 'anon', 'authenticated', 'service_role']) {
      for (const sql of live) expect(await refused(() => asRole(role, (tx) => tx.query(sql)))).toMatch(/permission denied/);
    }
    expect(await refused(() => asRole('nca_super', (tx) => tx.query(live[3])))).toMatch(/permission denied/);
    const held = await q(
      `select p.proname as f, string_agg(r.rolname, ',' order by r.rolname) as roles
         from pg_proc p cross join (select rolname from pg_roles where rolname in ('anon', 'authenticated', 'service_role', 'app_user', 'family_app', 'nca_super')) r
        where p.pronamespace = 'family'::regnamespace and p.proname like 'chat_retention%' and has_function_privilege(r.rolname, p.oid, 'EXECUTE')
        group by 1 order by 1`
    );
    expect(held).toEqual([
      { f: 'chat_retention_files', roles: 'nca_super' },
      { f: 'chat_retention_remove_plain', roles: 'nca_super' },
      { f: 'chat_retention_remove_turns', roles: 'nca_super' },
    ]);
    const enqueue = await q(
      `select r.rolname from pg_roles r where r.rolname in ('anon', 'authenticated', 'service_role', 'app_user', 'family_app', 'nca_super')
          and has_function_privilege(r.rolname, 'public.family_chat_retention_enqueue()', 'EXECUTE')`
    );
    expect(enqueue).toEqual([]);
  });
});

describe('what a reader meets afterwards', () => {
  it('the Vault lists an emptied chat with its day and summary, flagged as removed; the child’s list does not offer it', async () => {
    process.env.DATABASE_URL = db.url;
    process.env.DB_POOL_MAX = '1';
    const { vaultConversations } = await import('@/lib/family/tutor');
    const { listConversations } = await import('@/lib/family/tutor-conversations');
    const { withFamilyContext, endPool } = await import('@/lib/auth/db');
    const fam = <R,>(fn: (c: never) => Promise<R>) => withFamilyContext({ accountId: A, tokenVersion: 0, device: null }, fn as never) as Promise<R>;
    const emptied = await chat();
    await turn(emptied, CUT - 86_400_000);
    const live = await chat({ subject: 'science', title: 'Plants', summary: null, turns: 1 });
    await turn(live, NOW.getTime() - 86_400_000);
    await run(new MemoryFileStorage());
    const v = await fam((c) => vaultConversations(c, A));
    const gone = v.find((x) => x.conversationId === emptied)!;
    expect(gone).toMatchObject({ removed: true, turns: 0, summary: 'Equal fractions, practised.', subject: 'mathematics' });
    expect(gone.lastAt).toBe(new Date(LAST).toISOString());
    expect(v.find((x) => x.conversationId === live)).toMatchObject({ removed: false, turns: 1 });
    const list = await fam((c) => listConversations(c, A, KID_A));
    expect(list.map((x) => x.chatId)).toEqual([live]);
    await endPool();
  });
});
