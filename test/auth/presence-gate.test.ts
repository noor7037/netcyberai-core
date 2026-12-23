import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// Staff presence at sign-in and sign-out (C572, part D): a Control session, a family sign-in and a school with the
// switch off behave exactly as before; a school with the gate on refuses a staff sign-in away from the school and ends
// the session it made; signing out is never blocked, whatever the place, and whatever goes wrong.

const state = vi.hoisted(() => ({
  tenant: null as unknown,
  tenantCalls: 0,
  tenantDown: false,
  revoked: [] as string[],
  session: null as unknown,
}));
vi.mock('@/lib/auth/db', async (original) => ({
  ...(await original<typeof import('@/lib/auth/db')>()),
  withTenantContext: (claims: unknown, fn: unknown) => {
    state.tenantCalls += 1;
    if (state.tenantDown) throw new Error('database down');
    return (state.tenant as (c: unknown, f: unknown) => unknown)(claims, fn);
  },
  withBackendConnection: (fn: (c: { query: (sql: string, params: string[]) => Promise<{ rows: unknown[] }> }) => Promise<unknown>) =>
    fn({ query: async (_sql, params) => { state.revoked.push(params[0]); return { rows: [] }; } }),
}));
vi.mock('@/lib/auth/surfaces', async (original) => ({ ...(await original<typeof import('@/lib/auth/surfaces')>()), sessionOf: async () => state.session }));
vi.mock('@/lib/auth/refresh', () => ({ markSessionNotPersistent: async () => undefined }));

import { POST as logout } from '@/app/api/auth/logout/route';
import { signInResponse } from '@/lib/auth/outcome-response';
import { checkIn, makeOverride, recordConsent, saveConfig } from '@/lib/staff/presence';

const A = 'c5730000-0000-4000-8000-000000000001';
const u = (n: number) => `c5730000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const [PRINCIPAL, TARA, TARUN, FAMILY] = [u(11), u(13), u(14), u(40)];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const P = { lat: 28.6139, lng: 77.209 };
const near = { lat: P.lat + 0.0002, lng: P.lng, accuracyM: 10, spoofed: false }; // about 22 m
const far = { lat: P.lat + 0.009, lng: P.lng, accuracyM: 10, spoofed: false }; // about 1 km
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: { role: string; user: string }, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', A], ['app.current_role', who.role], ['app.current_user_id', who.user]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
const claimsOf = (role: string, sub: string, extra: Record<string, unknown> = {}) => ({ sub, role: role as never, schoolId: A, membershipId: null, tokenVersion: 0, aal: 'aal1' as const, sessionId: `session-${sub}`, ...extra });
const outcomeOf = (claims: ReturnType<typeof claimsOf>) => ({ status: 'ok' as const, accessToken: 'access', refreshToken: 'refresh', claims });
const sql = async (text: string, params: unknown[] = []) => (await db.pg.query(text, params)).rows;
const TUESDAY_0830 = new Date('2026-12-08T03:00:00Z');
const wipe = () => db.pg.exec(`set session_replication_role = replica; delete from staff_presence_days; delete from staff_presence_events; delete from staff_presence_consents; delete from staff_presence_overrides; delete from staff_presence_config; set session_replication_role = origin;`);
const turnOn = async (loginGate: boolean) => {
  const principal = { role: 'principal', user: PRINCIPAL };
  await as(principal, (c) => saveConfig(c, { schoolId: A, userId: PRINCIPAL, role: 'principal' }, { lat: P.lat, lng: P.lng, radiusM: 100, enabled: true, loginGate }, '2026-12-01'));
  await as({ role: 'teacher', user: TARA }, (c) => recordConsent(c, { schoolId: A, userId: TARA, role: 'teacher' }, true));
};

describe('staff presence at sign-in and sign-out', () => {
  beforeAll(async () => {
    db = await startHarnessDb({ port: 0 });
    await db.pg.exec(`
      insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR');
      insert into users (user_id, school_id, email, role, display_name, is_active, created_at) values
        ('${PRINCIPAL}', '${A}', 'principal@school-a.example', 'principal', 'Priya Principal', true, '2026-11-01'),
        ('${TARA}', '${A}', 'tara@school-a.example', 'teacher', 'Tara Teacher', true, '2026-11-01'), ('${TARUN}', '${A}', 'tarun@school-a.example', 'teacher', 'Tarun Teacher', true, '2026-11-01'),
        ('${FAMILY}', '${A}', 'family@school-a.example', 'parent', 'Fatima Family', true, '2026-11-01');
    `);
    state.tenant = (claims: { role: string; sub: string }, fn: (c: unknown) => Promise<unknown>) => as({ role: claims.role, user: claims.sub }, fn);
  }, 120_000);
  afterAll(async () => db?.stop());
  beforeEach(() => {
    state.tenantCalls = 0;
    state.tenantDown = false;
    state.revoked = [];
    state.session = null;
  });

  describe('signing in', () => {
    it('a school with the switch off, a Control session and a family sign-in are signed in exactly as before, and the first two are not even looked at', async () => {
      await wipe();
      const teacher = await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, null);
      expect([teacher.status, (await teacher.json()).status]).toEqual([200, 'ok']);
      expect(state.revoked).toEqual([]);
      const control = await signInResponse(outcomeOf({ ...claimsOf('super_admin', PRINCIPAL), schoolId: null as never }), true, null);
      expect(control.status).toBe(200);
      const family = await signInResponse(outcomeOf(claimsOf('parent', FAMILY)), true, null);
      expect(family.status).toBe(200);
      expect(state.tenantCalls).toBe(1); // only the teacher's school was asked, and it said nothing is on
      expect(state.revoked).toEqual([]);
      // Even with a school that has the gate on, the Control and family sign-ins are never touched.
      await turnOn(true);
      state.tenantCalls = 0;
      expect((await signInResponse(outcomeOf({ ...claimsOf('super_admin', PRINCIPAL), schoolId: null as never }), true, null)).status).toBe(200);
      expect((await signInResponse(outcomeOf(claimsOf('parent', FAMILY)), true, null)).status).toBe(200);
      expect(state.tenantCalls).toBe(0);
    });

    it('with presence on but the gate off (its default), a staff sign-in from anywhere works', async () => {
      await wipe();
      await turnOn(false);
      expect((await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, far)).status).toBe(200);
      expect((await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, null)).status).toBe(200);
      expect(state.revoked).toEqual([]);
    });

    it('with the gate on, a staff sign-in away from the school, without a place, or with a weak one is refused and the session just made is ended', async () => {
      await wipe();
      await turnOn(true);
      const out = await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, far);
      expect([out.status, await out.json()]).toEqual([403, { status: 'location_refused', error: 'outside_school' }]);
      expect(out.cookies.getAll()).toEqual([]); // no session cookie reaches the browser
      expect(state.revoked).toEqual([`session-${TARA}`]);
      const none = await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, null);
      expect([none.status, (await none.json()).error]).toEqual([403, 'location_needed']);
      const weak = await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, { ...near, accuracyM: 200 });
      expect([weak.status, (await weak.json()).error]).toEqual([403, 'location_weak']);
      expect(state.revoked).toHaveLength(3);
      const inside = await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, near);
      expect([inside.status, (await inside.json()).status]).toEqual([200, 'ok']);
      expect(state.revoked).toHaveLength(3);
      // A teacher who has not accepted the notice is not gated; the principal's own sign-in is gated like any staff's, once they accept.
      expect((await signInResponse(outcomeOf(claimsOf('teacher', TARUN)), true, far)).status).toBe(200);
      // The refused try is kept as a sign-in event with the distance, and no place.
      const events = await sql(`select kind, outcome, inside, reason from staff_presence_events where user_id = $1 order by at, event_id`, [TARA]);
      expect(events.map((e: { outcome: string; reason: string | null }) => [e.outcome, e.reason])).toEqual([['fail', 'outside'], ['fail', 'accuracy'], ['pass', null]]);
    });

    it('a person the office let in off the site, and an impersonated session, are not refused; if the database cannot be asked the person is let in', async () => {
      await wipe();
      await turnOn(true);
      await as({ role: 'principal', user: PRINCIPAL }, (c) => makeOverride(c, { schoolId: A, userId: PRINCIPAL, role: 'principal' }, { userId: TARA, minutes: 30, reason: 'At the district office today.' }));
      expect((await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, far)).status).toBe(200);
      expect((await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, null)).status).toBe(200);
      await wipe();
      await turnOn(true);
      state.tenantCalls = 0;
      expect((await signInResponse(outcomeOf(claimsOf('teacher', TARA, { impersonation: { impersonationId: 'imp', actorUserId: PRINCIPAL } })), true, far)).status).toBe(200);
      expect(state.tenantCalls).toBe(0);
      state.tenantDown = true;
      expect((await signInResponse(outcomeOf(claimsOf('teacher', TARA)), true, far)).status).toBe(200);
      expect(state.revoked).toEqual([]);
    });
  });

  describe('signing out is never blocked', () => {
    const signOut = (geo?: unknown) =>
      logout(new NextRequest('http://school.example/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', referer: 'http://school.example/app' }, body: geo === undefined ? undefined : JSON.stringify({ geo }) }));
    const checkedIn = async (gate: boolean) => {
      await wipe();
      await turnOn(gate);
      await as({ role: 'teacher', user: TARA }, (c) => checkIn(c, { schoolId: A, userId: TARA, role: 'teacher' }, near, new Date()));
    };

    it('outside the school a checked-in person is signed out all the same, and it is not a check-out; inside, it is', async () => {
      await checkedIn(true);
      state.session = claimsOf('teacher', TARA);
      const out = await signOut(far);
      expect(out.status).toBe(200);
      expect(state.revoked).toEqual([`session-${TARA}`]);
      expect(await sql(`select last_out_at from staff_presence_days`)).toEqual([{ last_out_at: null }]);
      expect(await sql(`select kind, outcome, inside from staff_presence_events where kind = 'logout'`)).toEqual([{ kind: 'logout', outcome: 'fail', inside: false }]);
      const inside = await signOut(near);
      expect(inside.status).toBe(200);
      expect((await sql(`select last_out_at is not null as out from staff_presence_days`))[0].out).toBe(true);
    });

    it('with no place sent, nothing of presence is touched; and a failure in the note never stops the sign-out', async () => {
      await checkedIn(true);
      state.session = claimsOf('teacher', TARA);
      state.tenantCalls = 0;
      expect((await signOut()).status).toBe(200);
      expect(state.tenantCalls).toBe(0);
      expect(state.revoked).toEqual([`session-${TARA}`]);
      state.tenantDown = true;
      expect((await signOut(far)).status).toBe(200);
      expect((await signOut({ lat: 'x' })).status).toBe(200);
      expect(state.revoked).toHaveLength(3);
    });
  });
});
