import { randomUUID } from 'crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

// Control → Family → Who can join (C694): the pasted text, the list and the switch on the real schema (PGlite), who the
// route lets in, and that no audit row holds an email. Made-up addresses only.

const h = vi.hoisted(() => ({ db: null as unknown as { pg: any; stop: () => Promise<void> } }));

vi.mock('@/lib/auth/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/auth/db')>();
  const run = (fn: (db: unknown) => Promise<unknown>) =>
    h.db.pg.transaction(async (tx: any) => {
      await tx.query('set local role nca_super');
      return fn(tx);
    });
  return { ...real, withPlatformService: run, withTenantContext: (_c: unknown, fn: (db: unknown) => Promise<unknown>) => run(fn) };
});

// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { signAccessToken } from '@/lib/auth/jwt';
import { ACCESS_COOKIE } from '@/lib/auth/cookies';
import { GET, POST } from '@/app/api/control/family/route';
import { invitationEmail, inviteFamilies, listInvitations, parseInviteText, readInviteOnly, removeInvitation, setInviteOnly } from '@/lib/control/family-invitations';
import { listSystemSettings } from '@/lib/control/system-settings';
import { normalizeFamilyEmail } from '@/lib/family/sign-in';

const FOUNDER = randomUUID();
const PRINCIPAL = randomUUID();
const SCHOOL = randomUUID();
const q = async (sql: string, params: unknown[] = []) => (await h.db.pg.query(sql, params)).rows;
const su = <T>(fn: (db: any) => Promise<T>): Promise<T> =>
  h.db.pg.transaction(async (tx: any) => {
    await tx.query('set local role nca_super');
    return fn(tx);
  });
const by = { userId: FOUNDER };

async function cookieFor(sub: string, role: string, schoolId: string | null, aal: 'aal1' | 'aal2') {
  const token = await signAccessToken({ sub, role: role as never, schoolId, membershipId: schoolId ? randomUUID() : null, tokenVersion: 0, aal, sessionId: randomUUID() });
  return `${ACCESS_COOKIE}=${token}`;
}
const req = (method: 'GET' | 'POST', cookie: string | undefined, body?: unknown, search = '') =>
  new NextRequest(`https://www.netcyberai.test/api/control/family${search}`, {
    method,
    headers: { ...(cookie ? { cookie } : {}), origin: 'https://www.netcyberai.test', 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });

beforeAll(async () => {
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-invitation-tests-0123456789';
  h.db = await startHarnessDb({ port: 0 });
  await q(`insert into schools (school_id, name, jurisdiction) values ($1, 'Made-up School', 'IN-HR')`, [SCHOOL]);
  await q(`insert into users (user_id, school_id, role, display_name) values ($1, null, 'super_admin', 'Farid Founder'), ($2, $3, 'principal', 'Priya Principal')`, [FOUNDER, PRINCIPAL, SCHOOL]);
}, 120_000);
afterAll(async () => {
  await h.db?.stop();
});

describe('the pasted text', () => {
  it('splits, lowercases, de-duplicates, takes "Name <email>" and names what is not an email', () => {
    expect(parseInviteText('Asha Sharma <Asha@Example.org>, ravi@example.org;\n asha@example.org\tbad@x  meena.example.com mailto:m@example.org.')).toEqual({
      emails: ['asha@example.org', 'ravi@example.org', 'm@example.org'],
      notEmails: ['bad@x', 'meena.example.com'],
    });
    expect(parseInviteText(Array.from({ length: 30 }, (_, i) => `x${i}@`).join(' ')).notEmails).toHaveLength(20);
  });

  it('takes out the invisible marks a copied address can carry', () => {
    expect(parseInviteText('\u202aasha@example.org\u202c \u200bravi@example.org\ufeff')).toEqual({ emails: ['asha@example.org', 'ravi@example.org'], notEmails: [] });
  });

  it('judges an email as the Family sign-in does', () => {
    for (const raw of [' A@Example.Org ', 'a@b.c', 'a@b', 'a b@example.org', 'a@@example.org', 'a(b)@example.org', `${'a'.repeat(65)}@example.org`, 'parent+1@school.example.in']) {
      expect([raw, invitationEmail(raw)]).toEqual([raw, normalizeFamilyEmail(raw)]);
    }
  });
});

describe('invitations', () => {
  it('adds once, counts the ones already there, shows an existing account as joined', async () => {
    await q(`insert into family.accounts (email) values ('already.here@example.org')`);
    expect(await su((db) => inviteFamilies(db, by, 'one@example.org two@example.org already.here@example.org nope@'))).toEqual({ ok: true, added: 3, already: 0, notEmails: ['nope@'] });
    expect(await su((db) => inviteFamilies(db, by, 'ONE@example.org, three_%@example.org'))).toEqual({ ok: true, added: 1, already: 1, notEmails: [] });
    const all = await su((db) => listInvitations(db));
    expect(all).toMatchObject({ invited: 4, joined: 1, matching: 4 });
    expect(all.rows.find((r) => r.email === 'already.here@example.org')?.joinedAt).toMatch(/^\d{4}-/);
    expect((await su((db) => listInvitations(db, { query: '_%' }))).rows.map((r) => r.email)).toEqual(['three_%@example.org']);
    const page = await su((db) => listInvitations(db, { limit: 2, offset: 2 }));
    expect([page.rows.length, page.matching]).toEqual([2, 4]);
  });

  it('refuses more than 500 at a time and nothing at all', async () => {
    const many = Array.from({ length: 501 }, (_, i) => `many${i}@example.org`).join(' ');
    expect(await su((db) => inviteFamilies(db, by, many))).toEqual({ ok: false, code: 'too_many' });
    expect(await su((db) => inviteFamilies(db, by, '  '))).toEqual({ ok: false, code: 'bad_value' });
    expect((await su((db) => listInvitations(db))).invited).toBe(4);
  });

  it('removes from the list only: the account stays', async () => {
    expect(await su((db) => removeInvitation(db, by, 'Already.Here@example.org'))).toEqual({ ok: true, joined: true });
    expect(await su((db) => removeInvitation(db, by, 'already.here@example.org'))).toEqual({ ok: false, code: 'not_found' });
    expect(await q(`select 1 from family.accounts where email = 'already.here@example.org'`)).toHaveLength(1);
  });

  it('the switch is on until it is stored off, and System Settings says so', async () => {
    const setting = async () => (await su((db) => listSystemSettings(db))).find((s) => s.key === 'family.invite_only');
    expect(await su((db) => readInviteOnly(db))).toBe(true);
    expect(await setting()).toMatchObject({ screen: '/control/family', edit: { kind: 'switch', current: true } });
    expect(await su((db) => setInviteOnly(db, by, 'off'))).toEqual({ ok: false, code: 'bad_value' });
    await su((db) => setInviteOnly(db, by, false));
    expect(await su((db) => readInviteOnly(db))).toBe(false);
    expect(await setting()).toMatchObject({ edit: { current: false } });
  });

  it('audit rows hold counts only, never an email', async () => {
    const rows = await q(`select event_action, before_state, after_state, target_id from audit_log where event_action like 'family.invit%'`);
    expect(new Set(rows.map((r: any) => r.event_action))).toEqual(new Set(['family.invitations_added', 'family.invitation_removed', 'family.invite_only_set']));
    expect(JSON.stringify(rows)).not.toContain('@');
  });
});

describe('the route', () => {
  it('only the founder with the authenticator reads the emails or changes anything', async () => {
    const body = { action: 'invite_add', emails: 'route@example.org' };
    const principal = await cookieFor(PRINCIPAL, 'principal', SCHOOL, 'aal2');
    const weak = await cookieFor(FOUNDER, 'super_admin', null, 'aal1');
    for (const [cookie, status] of [[undefined, 401], [principal, 403], [weak, 403]] as const) {
      expect((await POST(req('POST', cookie, body))).status).toBe(status);
      expect((await GET(req('GET', cookie, undefined, '?list=invitations'))).status).toBe(status);
    }
    const founder = await cookieFor(FOUNDER, 'super_admin', null, 'aal2');
    const added = await POST(req('POST', founder, body));
    expect(await added.json()).toMatchObject({ added: 1, already: 0 });
    const listed = (await (await GET(req('GET', founder, undefined, '?list=invitations&q=route'))).json()) as { rows: { email: string }[] };
    expect(listed.rows.map((r) => r.email)).toEqual(['route@example.org']);
    expect((await POST(req('POST', founder, { action: 'invite_only', on: true }))).status).toBe(200);
    expect((await POST(req('POST', founder, { action: 'invite_remove', email: 'nobody@example.org' }))).status).toBe(404);
  });
});
