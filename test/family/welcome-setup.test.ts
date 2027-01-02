import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// C650: the parent's one screen after the email code, through its real route on the real migrations (PGlite over the
// Postgres wire protocol, as identity.test.ts). Made-up addresses only.

const mail = vi.hoisted(() => ({ sent: [] as { to: string[]; subject: string; text: string }[] }));
vi.mock('@/lib/email/sender', async (original) => ({
  ...(await original<typeof import('@/lib/email/sender')>()),
  emailSenderFromEnv: () => ({
    send: async (m: { to: string[]; subject: string; text: string }) => {
      mail.sent.push(m);
      return { providerId: `p${mail.sent.length}` };
    },
  }),
}));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let R: Record<string, any>;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  process.env.DATABASE_URL = db.url;
  process.env.DB_POOL_MAX = '1';
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-family-welcome-tests-0123456789';
  // Sign-up is left open here; who may join is invite-only.test.ts (C694).
  await db.pg.query(`insert into control.settings (key, value) values ('family.invite_only', 'false'::jsonb)`);
  R = {
    code: await import('@/app/api/family/auth/code/route'),
    verify: await import('@/app/api/family/auth/verify/route'),
    welcome: await import('@/app/api/family/welcome/route'),
    children: await import('@/app/api/family/children/route'),
    pin: await import('@/app/api/family/pin/route'),
    unlock: await import('@/app/api/family/pin/unlock/route'),
  };
}, 90_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

type Jar = Record<string, string>;
const req = (path: string, body: unknown, jar: Jar = {}) =>
  new NextRequest(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') },
    body: JSON.stringify(body ?? {}),
  });
const keep = (jar: Jar, res: Response): Jar => {
  const next = { ...jar };
  for (const c of (res as unknown as { cookies: { getAll(): { name: string; value: string }[] } }).cookies.getAll()) {
    if (c.value) next[c.name] = c.value;
    else delete next[c.name];
  }
  return next;
};
const lastCode = () => /\b(\d{6})\b/.exec(mail.sent[mail.sent.length - 1].text)![1];
let n = 0;
async function signIn(lang: 'en' | 'hi' = 'en'): Promise<Jar> {
  const email = `welcome${++n}@example.org`;
  let jar: Jar = {};
  jar = keep(jar, await R.code.POST(req('/api/family/auth/code', { email, lang }, jar)));
  const ok = await R.verify.POST(req('/api/family/auth/verify', { code: lastCode() }, jar));
  expect(ok.status).toBe(200);
  return keep(jar, ok);
}
const ALL = { tap: true, pin: '480371', firstName: 'Asha', classLevel: 7, board: 'CBSE' };
const welcome = (jar: Jar, body: Record<string, unknown>) => R.welcome.POST(req('/api/family/welcome', body, jar));
const count = async (table: string) => Number((await db.pg.query(`select count(*)::int as n from ${table}`)).rows[0].n);
const counts = async () => ({ consents: await count('family.consents'), children: await count('family.children'), pins: Number((await db.pg.query(`select count(*)::int as n from family.accounts where pin_hash is not null`)).rows[0].n) });

describe('the one welcome screen (C650)', () => {
  it('one call writes the consent, the PIN and the child together, and opens parent mode', async () => {
    const jar = await signIn();
    await db.pg.query(`update family.accounts set ui_language = 'hi' where email = $1`, [`welcome${n}@example.org`]);
    const before = await counts();
    const res = await welcome(jar, ALL);
    expect(res.status).toBe(201);
    const after = await counts();
    expect(after).toEqual({ consents: before.consents + 1, children: before.children + 1, pins: before.pins + 1 });
    const out = keep(jar, res);
    expect(out.ncf_parent).toBeTruthy();
    expect(out.ncf_child).toBeTruthy();
    const body = await res.json();
    // The language is the parent's own, the explanation style follows it, and no state was asked.
    expect(body.child).toMatchObject({ firstName: 'Asha', classLevel: 7, board: 'CBSE', language: 'hi', style: 'hinglish', stateCode: '' });
    // Parent mode really is open: the parent-only children route accepts the cookie.
    expect((await R.children.POST(req('/api/family/children', { firstName: 'Riya', classLevel: 4, board: 'CBSE', language: 'hi', style: 'hinglish' }, out))).status).toBe(201);
    // The PIN works at the unlock door.
    expect((await R.unlock.POST(req('/api/family/pin/unlock', { pin: '480371' }, out))).status).toBe(200);
  });

  it('English follows the parent: language en, style en', async () => {
    const jar = await signIn();
    const body = await (await welcome(jar, ALL)).json();
    expect(body.child).toMatchObject({ language: 'en', style: 'en' });
  });

  it('a bad field writes nothing at all, and every problem comes back together', async () => {
    const jar = await signIn();
    const before = await counts();
    const res = await welcome(jar, { tap: true, pin: '123456', firstName: 'Asha Kumar 2', classLevel: 99, board: 'NOPE' });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.problems).toEqual(expect.arrayContaining(['first_name', 'class', 'board', 'pin']));
    expect(body.pin).toBe('too_simple');
    expect(await counts()).toEqual(before);
    // A well formed board the database does not offer is a problem too, found before anything is written.
    const unknown = await welcome(jar, { ...ALL, board: 'ZZZ' });
    expect(unknown.status).toBe(400);
    expect((await unknown.json()).problems).toContain('board');
    expect(await counts()).toEqual(before);
    // The tap must be the literal true.
    expect((await welcome(jar, { ...ALL, tap: 'yes' })).status).toBe(400);
    expect((await welcome(jar, { ...ALL, tap: undefined })).status).toBe(400);
    expect(await counts()).toEqual(before);
  });

  it('a second call adds no second child, and gives no parent mode', async () => {
    const jar = await signIn();
    const first = await welcome(jar, ALL);
    expect(first.status).toBe(201);
    const again = await welcome(jar, ALL);
    expect(again.status).toBe(409);
    expect((await again.json()).error).toBe('pin_exists');
    expect(Object.keys(keep({}, again))).toEqual([]);
    const { rows } = await db.pg.query(`select count(*)::int as n from family.children c join family.accounts a using (account_id) where a.email = $1`, [`welcome${n}@example.org`]);
    expect(rows[0].n).toBe(1);
  });

  it('two taps at the same moment add one child', async () => {
    const jar = await signIn();
    const results = await Promise.all([welcome(jar, ALL), welcome(jar, ALL)]);
    expect(results.map((r: Response) => r.status).sort()).toEqual([201, 409]);
    const { rows } = await db.pg.query(`select count(*)::int as n from family.children c join family.accounts a using (account_id) where a.email = $1`, [`welcome${n}@example.org`]);
    expect(rows[0].n).toBe(1);
  });

  it('an account that already has a PIN is refused and gets no parent mode, whatever it sends', async () => {
    const jar = await signIn();
    const consent = await import('@/app/api/family/consent/route');
    // The older steps: the agree tap, then the PIN.
    expect((await consent.POST(req('/api/family/consent', { purpose: 'study_core', granted: true, tap: true }, jar))).status).toBe(200);
    expect((await R.pin.POST(req('/api/family/pin', { pin: '480371' }, jar))).status).toBe(200);
    const before = await counts();
    const res = await welcome(jar, { ...ALL, pin: '735192' });
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('pin_exists');
    expect(Object.keys(keep({}, res))).toEqual([]);
    expect(await counts()).toEqual(before);
  });

  it('a child’s own phone is refused', async () => {
    const jar = await signIn();
    const { signFamilySession, verifyFamilySession } = await import('@/lib/family/session');
    const s = (await verifyFamilySession(jar.ncf_session))!;
    const phone = await signFamilySession({ ...s, device: { deviceId: '11111111-1111-4111-8111-111111111111', childId: '22222222-2222-4222-8222-222222222222' } });
    const before = await counts();
    const res = await welcome({ ncf_session: phone }, ALL);
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('child_phone');
    expect(await counts()).toEqual(before);
  });

  it('needs a signed-in parent', async () => {
    expect((await welcome({}, ALL)).status).toBe(401);
  });

  it('the State board needs a state; with one it is stored', async () => {
    const jar = await signIn();
    const before = await counts();
    const none = await welcome(jar, { ...ALL, board: 'STATE' });
    expect(none.status).toBe(400);
    expect((await none.json()).problems).toContain('state');
    const wrong = await welcome(jar, { ...ALL, board: 'STATE', stateCode: 'IN-XX' });
    expect(wrong.status).toBe(400);
    expect(await counts()).toEqual(before);
    const ok = await welcome(jar, { ...ALL, board: 'STATE', stateCode: 'IN-UP' });
    expect(ok.status).toBe(201);
    expect((await ok.json()).child).toMatchObject({ board: 'STATE', stateCode: 'IN-UP' });
  });

  it('an empty state is stored as null and read as an empty string', async () => {
    const jar = await signIn();
    const res = await welcome(jar, { ...ALL, stateCode: '' });
    expect(res.status).toBe(201);
    const row = (await db.pg.query(`select c.state_code from family.children c join family.accounts a using (account_id) where a.email = $1`, [`welcome${n}@example.org`])).rows[0];
    expect(row.state_code).toBeNull();
    const { listChildren } = await import('@/lib/family/children');
    const { rows } = await db.pg.query(`select account_id from family.accounts where email = $1`, [`welcome${n}@example.org`]);
    expect((await listChildren(db.pg, rows[0].account_id))[0].stateCode).toBe('');
  });

  it('the database refuses a state board child without a state', async () => {
    const { rows } = await db.pg.query(`select account_id from family.accounts limit 1`);
    await expect(db.pg.query(`insert into family.children (account_id, first_name, class_level, board_id, language, style, state_code) values ($1, 'Zed', 5, 'STATE', 'en', 'en', null)`, [rows[0].account_id])).rejects.toThrow(/children_state_board_needs_state/);
  });
});

describe('checkChild: the state is optional (C650)', () => {
  it('is a problem only for the State board, or when a given value is not a state', async () => {
    const { checkChild } = await import('@/lib/family/children');
    const base = { firstName: 'Asha', classLevel: 5, board: 'CBSE', language: 'en', style: 'en' };
    expect(checkChild({ ...base }, 'shape').ok).toBe(true);
    expect(checkChild({ ...base, stateCode: '' }, 'shape')).toMatchObject({ ok: true, child: { stateCode: '' } });
    expect(checkChild({ ...base, stateCode: 'IN-XX' }, 'shape')).toEqual({ ok: false, problems: ['state'] });
    expect(checkChild({ ...base, board: 'STATE' }, 'shape')).toEqual({ ok: false, problems: ['state'] });
    expect(checkChild({ ...base, board: 'STATE', stateCode: 'IN-KA' }, 'shape').ok).toBe(true);
  });
});
