import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
// Switching a login off, on or deleting it asks for the step-up proof; the proof itself is proven in test/auth/step-up;
// here it is given.
vi.mock('@/lib/auth/step-up', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/auth/step-up')>()), requireStepUp: async () => null }));
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { NextRequest } from 'next/server';

// The school's own logins (C564), through the real routes on the real schema (PGlite). Only Supabase Auth's admin
// calls and "sign out everywhere" are replaced (the latter moves token_version on, as the real one does).

const h = vi.hoisted(() => ({
  db: null as unknown as import('../db/pglite-harness').TestDb,
  made: [] as { email: string; password: string }[],
  deleted: [] as string[],
  removed: [] as string[],
  signedOut: [] as string[],
}));

vi.mock('@/lib/auth/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/db')>()),
  withTenantContext: (claims: never, fn: (db: unknown) => Promise<unknown>) => h.db.tenant(claims, fn as never),
  withPlatformService: (fn: (db: unknown) => Promise<unknown>) => h.db.platform(fn as never),
}));
vi.mock('@/lib/frameworks/write-guard', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/frameworks/write-guard')>()), guardWrite: async () => null }));
vi.mock('@/lib/auth/admin-actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/admin-actions')>()),
  createLoginAccount: async (email: string, password: string) => {
    h.made.push({ email, password });
    return { ok: true, userId: randomUUID() };
  },
  deleteLoginAccount: async (userId: string) => void h.deleted.push(userId),
  removeLoginAccount: async (userId: string) => {
    h.removed.push(userId);
    return true;
  },
}));
vi.mock('@/lib/auth/account', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/account')>()),
  signOutEverywhere: async (userId: string) => {
    h.signedOut.push(userId);
    await h.db.platform((db) => db.query(`update users set token_version = token_version + 1 where user_id = $1`, [userId]));
    return 1;
  },
}));

import { createTestDb } from '../db/pglite-harness';
import { signAccessToken } from '@/lib/auth/jwt';
import { ACCESS_COOKIE } from '@/lib/auth/cookies';
import { POST as createLogin } from '@/app/api/app/staff/logins/route';
import { DELETE as deleteLogin, PATCH as switchLogin } from '@/app/api/app/users/[userId]/route';
import { DELETE as withdrawInvite } from '@/app/api/app/staff/invitations/[invitationId]/route';
import { loginActionRefusal, parseSchoolLogin, schoolLoginRoles } from '@/lib/auth/school-logins';

const A = randomUUID();
const B = randomUUID();
const P1 = randomUUID(); // A's principal
const SA = randomUUID(); // A's school admin
const OTHER_B = randomUUID(); // a teacher of school B only
let cookies: Record<string, string> = {};

async function cookieFor(sub: string, role: string, schoolId: string) {
  const token = await signAccessToken({ sub, role: role as never, schoolId, membershipId: randomUUID(), tokenVersion: 0, aal: 'aal1', sessionId: randomUUID() });
  return `${ACCESS_COOKIE}=${token}`;
}
const q = async (sql: string, params: unknown[] = []) => (await h.db.platform((db) => db.query(sql, params))).rows;
async function person(id: string, school: string, role: string, name: string, email: string | null) {
  await q(`insert into users (user_id, school_id, email, role, display_name, is_active, token_version) values ($1, $2, $3, $4, $5, true, 0)`, [id, school, email, role, name]);
  await q(`insert into memberships (user_id, school_id, role) values ($1, $2, $3)`, [id, school, role]);
}
const url = (path: string) => `https://www.netcyberai.test${path}`;
const create = (body: unknown, cookie = cookies.principal) =>
  createLogin(new NextRequest(url('/api/app/staff/logins'), { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', cookie } }));
const patch = (userId: string, active: boolean, cookie = cookies.principal) =>
  switchLogin(new NextRequest(url(`/api/app/users/${userId}`), { method: 'PATCH', body: JSON.stringify({ active }), headers: { 'content-type': 'application/json', cookie } }), { params: { userId } });
const del = (userId: string, cookie = cookies.principal) => deleteLogin(new NextRequest(url(`/api/app/users/${userId}`), { method: 'DELETE', headers: { cookie } }), { params: { userId } });

beforeAll(async () => {
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-school-logins-tests-0123456789';
  h.db = await createTestDb();
  // Production lets a school read the users row of a person from another school who is also its member; the harness's
  // migration slice leaves that policy out, so it is applied here verbatim.
  await h.db.pg.exec(readFileSync('supabase/migrations/20260929120000_users_school_staff_read.sql', 'utf8'));
  await q(`insert into schools (school_id, name, jurisdiction) values ($1, 'School A', 'IN-HR'), ($2, 'School B', 'IN-DL')`, [A, B]);
  await person(P1, A, 'principal', 'Kavita Singh', 'kavita@school-a.in');
  await person(SA, A, 'school_admin', 'Ravi Das', 'ravi@school-a.in');
  await person(OTHER_B, B, 'teacher', 'Meena Rao', 'meena@school-b.in');
  cookies = { principal: await cookieFor(P1, 'principal', A), admin: await cookieFor(SA, 'school_admin', A), teacher: await cookieFor(randomUUID(), 'teacher', A) };
}, 60000);

beforeEach(() => {
  h.made.length = 0;
  h.deleted.length = 0;
  h.removed.length = 0;
  h.signedOut.length = 0;
});

describe('the rules', () => {
  it('a principal gives four roles, a school admin three; nobody here gives principal or parent', () => {
    expect(schoolLoginRoles('principal')).toEqual(['school_admin', 'teacher', 'accountant', 'academic_coordinator']);
    expect(schoolLoginRoles('school_admin')).toEqual(['teacher', 'accountant', 'academic_coordinator']);
    expect(schoolLoginRoles('teacher')).toEqual([]);
    const body = { name: 'Asha Verma', signIn: 'asha.verma' };
    expect(parseSchoolLogin('principal', { ...body, role: 'school_admin' }).ok).toBe(true);
    expect(parseSchoolLogin('school_admin', { ...body, role: 'school_admin' })).toEqual({ ok: false, problem: 'role' });
    expect(parseSchoolLogin('principal', { ...body, role: 'principal' })).toEqual({ ok: false, problem: 'role' });
    expect(parseSchoolLogin('principal', { ...body, role: 'parent', parentId: randomUUID() })).toEqual({ ok: false, problem: 'role' });
    expect(parseSchoolLogin('principal', { ...body, role: 'teacher', signIn: 'x' })).toEqual({ ok: false, problem: 'sign_in' });
    expect(parseSchoolLogin('teacher', { ...body, role: 'teacher' })).toEqual({ ok: false, problem: 'role' });
  });

  it('an existing person’s id or a guardian in the body is dropped', () => {
    const got = parseSchoolLogin('principal', { name: 'Asha Verma', signIn: 'asha.verma', role: 'teacher', userId: randomUUID(), parentId: randomUUID() });
    expect(got.ok && got.login.userId).toBe(null);
    expect(got.ok && got.login.parentId).toBe(null);
  });

  it('never yourself, never a principal by a school admin, never the last active principal', () => {
    const principal = { sub: 'p1', role: 'principal' as const };
    const admin = { sub: 'a1', role: 'school_admin' as const };
    const teacher = { userId: 't1', role: 'teacher', isActive: true };
    const p2 = { userId: 'p2', role: 'principal', isActive: true };
    expect(loginActionRefusal(principal, { ...teacher, userId: 'p1' }, 'off', 2)).toBe('own_account');
    expect(loginActionRefusal(admin, p2, 'off', 2)).toBe('not_allowed');
    expect(loginActionRefusal(admin, { ...p2, isActive: false }, 'on', 2)).toBe('not_allowed');
    expect(loginActionRefusal(principal, p2, 'off', 1)).toBe('last_principal');
    expect(loginActionRefusal(principal, p2, 'delete', 1)).toBe('last_principal');
    expect(loginActionRefusal(principal, p2, 'off', 2)).toBe(null);
    expect(loginActionRefusal(principal, { ...p2, isActive: false }, 'on', 1)).toBe(null);
    expect(loginActionRefusal(admin, teacher, 'delete', 1)).toBe(null);
    expect(loginActionRefusal(admin, { ...teacher, role: 'parent' }, 'off', 1)).toBe('not_allowed');
    expect(loginActionRefusal({ sub: 'x', role: 'teacher' }, teacher, 'off', 1)).toBe('not_allowed');
  });
});

describe('Create a login', () => {
  it('makes the account, users row and membership in the signed-in school; the password once; the audit row without it', async () => {
    const res = await create({ role: 'teacher', name: 'Asha  Verma', signIn: 'Asha.Verma', schoolId: B });
    expect(res.status).toBe(201);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.json();
    expect(body).toMatchObject({ role: 'teacher', name: 'Asha Verma', signIn: 'asha.verma' });
    expect(h.made).toEqual([{ email: 'asha.verma@login.netcyberai.com', password: body.password }]);
    const [u] = await q(`select school_id, role, is_active from users where user_id = $1`, [body.userId]);
    // The school is the session's, never the body's.
    expect(u).toEqual({ school_id: A, role: 'teacher', is_active: true });
    const [audit] = await q(`select event_action, after_state::text as after from audit_log where target_id = $1`, [body.membershipId]);
    expect(audit.event_action).toBe('membership.login_created');
    expect(audit.after).not.toContain(body.password);
    expect(audit.after).not.toContain('asha');
  });

  it('refuses the same sign-in name twice in one school, a role above the person, a teacher, and "View as"', async () => {
    expect((await create({ role: 'teacher', name: 'Asha Two', signIn: 'asha.verma' })).status).toBe(409);
    expect(h.made).toEqual([]);
    expect(await (await create({ role: 'school_admin', name: 'New Admin', signIn: 'new.admin' }, cookies.admin)).json()).toMatchObject({ code: 'role' });
    expect((await create({ role: 'teacher', name: 'New One', signIn: 'new.one' }, cookies.teacher)).status).toBe(403);
    const viewAs = `${ACCESS_COOKIE}=${await signAccessToken({ sub: P1, role: 'principal', schoolId: A, membershipId: randomUUID(), tokenVersion: 0, aal: 'aal1', sessionId: randomUUID(), impersonation: { impersonationId: randomUUID(), actorUserId: randomUUID() } } as never)}`;
    expect((await create({ role: 'teacher', name: 'New One', signIn: 'new.one' }, viewAs)).status).toBe(403);
  });
});

describe('Turn off, turn on, delete', () => {
  it('turn off: membership off and signed out (token_version moves on); turn on again', async () => {
    const t = randomUUID();
    await person(t, A, 'teacher', 'Neha Joshi', 'neha@school-a.in');
    const res = await patch(t, false);
    expect(res.status).toBe(200);
    expect(h.signedOut).toEqual([t]);
    expect((await q(`select is_active from memberships where user_id = $1`, [t]))[0].is_active).toBe(false);
    expect((await q(`select token_version from users where user_id = $1`, [t]))[0].token_version).toBe(1);
    expect((await patch(t, true)).status).toBe(200);
    expect((await q(`select is_active from memberships where user_id = $1`, [t]))[0].is_active).toBe(true);
    const audit = await q(`select event_action, after_state::text as after from audit_log where target_id = $1 order by occurred_at`, [t]);
    expect(audit.map((a) => a.event_action)).toEqual(['user.deactivated', 'user.reactivated']);
    expect(audit.map((a) => a.after).join()).not.toContain('Neha');
  });

  it('delete: the sign-in goes, the person’s rows stay, switched off, with no email', async () => {
    const t = randomUUID();
    await person(t, A, 'accountant', 'Sunil Rao', 'sunil@school-a.in');
    const res = await del(t, cookies.admin);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ accountDeleted: true });
    expect(h.removed).toEqual([t]);
    expect(h.signedOut).toEqual([t]);
    expect(await q(`select is_active, email from users where user_id = $1`, [t])).toEqual([{ is_active: false, email: null }]);
    expect((await q(`select is_active from memberships where user_id = $1`, [t]))[0].is_active).toBe(false);
  });

  it('a person of two schools: only this school’s membership goes; their sign-in stays', async () => {
    const t = randomUUID();
    await person(t, B, 'teacher', 'Dual Person', 'dual@school-b.in');
    await q(`insert into memberships (user_id, school_id, role) values ($1, $2, 'teacher')`, [t, A]);
    const res = await del(t);
    expect(await res.json()).toMatchObject({ accountDeleted: false });
    expect(h.removed).toEqual([]);
    expect(await q(`select school_id, is_active from memberships where user_id = $1 order by school_id = $2`, [t, A])).toEqual([
      { school_id: B, is_active: true },
      { school_id: A, is_active: false },
    ]);
    expect((await q(`select email from users where user_id = $1`, [t]))[0].email).toBe('dual@school-b.in');
  });

  it('refuses: yourself, a principal by a school admin, the last principal, another school’s person (not found)', async () => {
    expect(await (await patch(P1, false)).json()).toEqual({ error: 'own_account' });
    expect((await patch(P1, false, cookies.admin)).status).toBe(403);
    const p2 = randomUUID();
    await person(p2, A, 'principal', 'Second Principal', 'second@school-a.in');
    // Two principals: one may switch the other off; then the one left is the last. (The mocked database does not
    // check token_version, so p2's old cookie still reaches the guard, as a second principal's would.)
    expect((await patch(p2, false)).status).toBe(200);
    expect(await (await patch(P1, false, await cookieFor(p2, 'principal', A))).json()).toEqual({ error: 'last_principal' });
    expect(await (await del(P1, await cookieFor(p2, 'principal', A))).json()).toEqual({ error: 'last_principal' });
    // Another school's person, and an id that does not exist, answer the same.
    const other = await del(OTHER_B);
    expect(other.status).toBe(404);
    expect(await other.json()).toEqual({ error: 'not_found' });
    expect(await (await del(randomUUID())).json()).toEqual({ error: 'not_found' });
    expect(h.removed).toEqual([]);
    expect((await q(`select is_active from memberships where user_id = $1`, [OTHER_B]))[0].is_active).toBe(true);
    // A teacher may do none of it.
    expect((await patch(OTHER_B, false, cookies.teacher)).status).toBe(403);
  });
});

describe('Withdraw an invitation', () => {
  it('withdraws one not sent yet; not one already sent, not another school’s, not a principal’s by a school admin', async () => {
    const inv = async (school: string, status: string, role = 'teacher') =>
      (
        await q(
          `insert into staff_invitations (school_id, email, email_key, display_name, role, source, invited_by, status) values ($1, $2, $2, 'Someone', $3, 'staff', $4, $5) returning invitation_id`,
          [school, `${randomUUID()}@example.com`, role, P1, status]
        )
      )[0].invitation_id as string;
    const go = (id: string, cookie = cookies.principal) => withdrawInvite(new NextRequest(url(`/api/app/staff/invitations/${id}`), { method: 'DELETE', headers: { cookie } }), { params: { invitationId: id } });
    const waiting = await inv(A, 'pending');
    expect((await go(waiting)).status).toBe(200);
    expect((await q(`select status from staff_invitations where invitation_id = $1`, [waiting]))[0].status).toBe('revoked');
    expect((await go(await inv(A, 'sent'))).status).toBe(404);
    expect((await go(await inv(B, 'pending'))).status).toBe(404);
    expect((await go(await inv(A, 'pending', 'principal'), cookies.admin)).status).toBe(404);
    expect((await go(await inv(A, 'pending'), cookies.teacher)).status).toBe(403);
  });
});
