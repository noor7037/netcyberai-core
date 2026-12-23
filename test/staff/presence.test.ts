import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { staffPresenceCloseHandler } from '@/lib/jobs/school-checks';
import {
  ACCURACY_MAX_M, accuracyLimit, absentFrom, checkIn, checkOut, closeDays, correctDay, REGISTER_REASON, dayRules, distanceMetres, gateSignIn, hasConsent, judge, loadConfig, makeOverride, minutesOfHm, monthBounds, monthDays, myMonth, noteSignOut,
  parseGeo, presenceEnabled, recordConsent, registerMonth, registerOn, saveConfig, shownState, statusAt, todayFor, localParts, isWorkingDay, type Calendar, type Geo,
} from '@/lib/staff/presence';

// Staff presence (C572, FEAT-TCH-01), on the whole schema as the app's own database role: the server's distance and
// accuracy checks, the radius, consent, approved leave, the days the school is closed, the office's permission and
// corrections, signing out (never blocked), and that a person's coordinates are never stored.

const A = 'c5720000-0000-4000-8000-000000000001';
const B = 'c5720000-0000-4000-8000-000000000002';
const u = (n: number) => `c5720000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const [PRINCIPAL, ADMIN, TARA, TARUN, ACCOUNTANT, NEWBIE, B_PRINCIPAL] = [u(11), u(12), u(13), u(14), u(15), u(16), u(21)];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
type Who = { role: string; user: string; school?: string };
const principal: Who = { role: 'principal', user: PRINCIPAL };
const admin: Who = { role: 'school_admin', user: ADMIN };
const tara: Who = { role: 'teacher', user: TARA };
const tarun: Who = { role: 'teacher', user: TARUN };
const accountant: Who = { role: 'accountant', user: ACCOUNTANT };
const newbie: Who = { role: 'teacher', user: NEWBIE };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', who.school ?? A], ['app.current_role', who.role], ['app.current_user_id', who.user]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
// The nightly job's own session: the school's office as it sees it, no person, the job's name (withSchoolJobContext).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asSchool = <T>(schoolId: string, job: string, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', schoolId], ['app.current_role', 'principal'], ['app.current_user_id', '00000000-0000-0000-0000-000000000000'], ['app.current_job', job]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
const actor = (who: Who) => ({ schoolId: who.school ?? A, userId: who.user, role: who.role as never });
const sql = async (text: string, params: unknown[] = []) => (await db.pg.query(text, params)).rows;

// The school's point and readings around it. 0.000449 degrees of latitude is 50 m.
const P = { lat: 28.6139, lng: 77.209 };
const reading = (northM: number, more: Partial<Geo> = {}): Geo => ({ lat: P.lat + northM / 111_195, lng: P.lng, accuracyM: 10, spoofed: false, ...more });
// Tuesday 8 December 2026 in India: 08:00 (the start), 08:30 and 10:30.
const T0800 = new Date('2026-12-08T02:30:00Z');
const T0830 = new Date('2026-12-08T03:00:00Z');
const T1030 = new Date('2026-12-08T05:00:00Z');
const TUESDAY = '2026-12-08';
const wipe = () =>
  db.pg.exec(`set session_replication_role = replica;
    delete from staff_presence_days; delete from staff_presence_events; delete from staff_presence_consents; delete from staff_presence_overrides; delete from staff_presence_config;
    delete from staff_leave; delete from school_holidays; delete from audit_log where event_action like 'staff_presence.%';
    set session_replication_role = origin;`);
const turnOn = async (more: { radiusM?: number; loginGate?: boolean; today?: string } = {}) => {
  const r = await as(principal, (c) => saveConfig(c, actor(principal), { lat: P.lat, lng: P.lng, radiusM: more.radiusM ?? 100, enabled: true, loginGate: more.loginGate ?? false }, more.today ?? '2026-12-01'));
  expect(r).toEqual({ ok: true });
};
const consent = (who: Who) => as(who, (c) => recordConsent(c, actor(who), true));
const approvedLeave = (user: string, from: string, to: string) =>
  db.pg.query(`insert into staff_leave (school_id, user_id, from_date, to_date, kind, reason, status, recorded_by, decided_by, decided_at) values ($1, $2, $3, $4, 'casual', 'A family function.', 'approved', $2, $5, now())`, [A, user, from, to, PRINCIPAL]);

describe('the distance, the accuracy and the radius (no database)', () => {
  it('the haversine distance is in whole metres and symmetric', () => {
    expect(distanceMetres(P, P)).toBe(0);
    expect(distanceMetres(P, reading(50))).toBeGreaterThanOrEqual(49);
    expect(distanceMetres(P, reading(50))).toBeLessThanOrEqual(51);
    expect(distanceMetres(P, reading(150))).toBe(distanceMetres(reading(150), P));
    // One degree of latitude is about 111 km.
    expect(Math.abs(distanceMetres({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) - 111_195)).toBeLessThan(200);
    expect(Number.isInteger(distanceMetres(P, reading(73)))).toBe(true);
  });

  it('a reading inside the radius with good accuracy passes; outside, weak or marked as a spoofed location is refused, in that order', () => {
    expect(judge(P, 100, reading(50))).toMatchObject({ outcome: 'pass', inside: true, reason: null });
    expect(judge(P, 100, reading(150))).toMatchObject({ outcome: 'fail', inside: false, reason: 'outside' });
    expect(judge(P, 100, reading(50, { accuracyM: ACCURACY_MAX_M + 1 }))).toMatchObject({ outcome: 'fail', inside: true, reason: 'accuracy' });
    expect(judge(P, 100, reading(50, { accuracyM: ACCURACY_MAX_M }))).toMatchObject({ outcome: 'pass' });
    expect(judge(P, 100, reading(50, { spoofed: true }))).toMatchObject({ outcome: 'fail', reason: 'spoofed' });
    expect(judge(P, 100, reading(150, { spoofed: true, accuracyM: 500 }))).toMatchObject({ reason: 'spoofed' });
    expect(judge(P, 100, reading(150, { accuracyM: 500 }))).toMatchObject({ reason: 'accuracy' });
  });

  it('the accuracy limit is 50 m, or the radius when that is smaller; the radius itself is inside', () => {
    expect(accuracyLimit(100)).toBe(50);
    expect(accuracyLimit(30)).toBe(30);
    expect(judge(P, 30, reading(10, { accuracyM: 40 }))).toMatchObject({ reason: 'accuracy' });
    const edge = distanceMetres(P, reading(100));
    expect(judge(P, edge, reading(100))).toMatchObject({ outcome: 'pass', inside: true });
    expect(judge(P, edge - 1, reading(100))).toMatchObject({ outcome: 'fail', reason: 'outside' });
  });

  it('what a phone sends is read strictly: numbers in range, and nothing else is taken', () => {
    expect(parseGeo({ lat: 28.6, lng: 77.2, accuracyM: 12.4, spoofed: false })).toEqual({ lat: 28.6, lng: 77.2, accuracyM: 12, spoofed: false });
    expect(parseGeo({ lat: 28.6, lng: 77.2, accuracyM: 5 })).toMatchObject({ spoofed: false });
    for (const bad of [null, 'x', {}, { lat: 91, lng: 0, accuracyM: 1 }, { lat: 0, lng: 181, accuracyM: 1 }, { lat: '1', lng: 0, accuracyM: 1 }, { lat: 1, lng: 0, accuracyM: -1 }, { lat: 1, lng: 0, accuracyM: 1, spoofed: 'no' }, { lat: NaN, lng: 0, accuracyM: 1 }]) expect(parseGeo(bad), JSON.stringify(bad)).toBeNull();
  });

  it('late and absent are the school’s start time, its grace and its cut-off, in the school’s own time zone', () => {
    const rules = { startMin: 8 * 60, lateAfterMin: 10, absentAfterMin: 120 };
    expect(minutesOfHm('08:00')).toBe(480);
    expect(minutesOfHm('24:00')).toBeNull();
    expect([statusAt(480, rules), statusAt(490, rules), statusAt(491, rules)]).toEqual(['present', 'present', 'late']);
    expect(absentFrom(rules)).toBe(600);
    expect(localParts(new Date('2026-12-08T18:45:00Z'), 'Asia/Kolkata')).toEqual({ date: '2026-12-09', minutes: 15 }); // past midnight in India
    expect(localParts(new Date('2026-12-08T18:45:00Z'), 'America/New_York')).toEqual({ date: '2026-12-08', minutes: 13 * 60 + 45 });
  });

  it('a day the school is closed is never absent; a day before tracking is not tracked; approved leave is on leave; a stored day stands', () => {
    const cal: Calendar = { weekdays: new Set([1, 2, 3, 4, 5, 6]), holidays: new Set(['2026-12-03']) };
    const base = { calendar: cal, trackingFrom: '2026-12-01', today: '2026-12-08', minutes: 1000, rules: { startMin: 480, lateAfterMin: 0, absentAfterMin: 120 }, row: null, leave: false };
    expect(isWorkingDay(cal, '2026-12-06')).toBe(false); // a Sunday
    expect(shownState({ ...base, date: '2026-12-06' })).toBe('not_working');
    expect(shownState({ ...base, date: '2026-12-03' })).toBe('not_working'); // a holiday
    expect(shownState({ ...base, date: '2026-12-06', leave: true })).toBe('not_working');
    expect(shownState({ ...base, date: '2026-11-30' })).toBe('not_tracked');
    expect(shownState({ ...base, date: '2026-12-04', leave: true })).toBe('on_leave');
    expect(shownState({ ...base, date: '2026-12-04' })).toBe('absent');
    expect(shownState({ ...base, date: '2026-12-04', row: 'present' })).toBe('present');
    // Today: not marked until the cut-off, then absent.
    expect(shownState({ ...base, date: '2026-12-08', minutes: 599 })).toBe('not_marked');
    expect(shownState({ ...base, date: '2026-12-08', minutes: 600 })).toBe('absent');
    expect(monthBounds('2026-02')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });
});

describe('staff presence on the whole schema', () => {
  beforeAll(async () => {
    db = await startHarnessDb({ port: 0 });
    await db.pg.exec(`
      insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-DL');
      insert into users (user_id, school_id, email, role, display_name, is_active, created_at) values
        ('${PRINCIPAL}', '${A}', 'principal@school-a.example', 'principal', 'Priya Principal', true, '2026-11-01'), ('${ADMIN}', '${A}', 'admin@school-a.example', 'school_admin', 'Asif Admin', true, '2026-11-01'),
        ('${TARA}', '${A}', 'tara@school-a.example', 'teacher', 'Tara Teacher', true, '2026-11-01'), ('${TARUN}', '${A}', 'tarun@school-a.example', 'teacher', 'Tarun Teacher', true, '2026-11-01'),
        ('${ACCOUNTANT}', '${A}', 'accounts@school-a.example', 'accountant', 'Anil Accountant', true, '2026-11-01'), ('${NEWBIE}', '${A}', 'newbie@school-a.example', 'teacher', 'Nita Newbie', true, '2026-12-05'),
        ('${B_PRINCIPAL}', '${B}', 'principal@school-b.example', 'principal', 'Bela Principal', true, '2026-11-01');
      insert into school_entitlements (school_id, plan) values ('${A}', 'standard');
      insert into school_module_entitlements (school_id, module_id, enabled, source) values ('${A}', 'staff', true, 'plan');
    `);
  }, 120_000);
  afterAll(async () => db?.stop());

  describe('off by default', () => {
    it('with no switch nothing is asked and nobody is blocked: no check-in, no gate, no button', async () => {
      await wipe();
      expect(await presenceEnabled(db.pg, A)).toBe(false);
      expect(await as(tara, (c) => todayFor(c, actor(tara), T0830))).toMatchObject({ state: 'off' });
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0830))).toEqual({ ok: false, reason: 'not_active' });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), null, T0830))).toEqual({ allow: true });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(5000), T0830))).toEqual({ allow: true });
      expect(await sql(`select count(*)::int as n from staff_presence_events`)).toEqual([{ n: 0 }]);
    });

    it('the switch needs the school’s point, and the gate needs the switch; the radius is 20 to 1000, in the app and in the database', async () => {
      await wipe();
      expect(await as(principal, (c) => saveConfig(c, actor(principal), { enabled: true }, '2026-12-01'))).toEqual({ ok: false, reason: 'needs_point' });
      expect(await as(principal, (c) => saveConfig(c, actor(principal), { lat: 91, lng: 0 }, '2026-12-01'))).toEqual({ ok: false, reason: 'point' });
      for (const radiusM of [19, 1001, 100.5]) expect(await as(principal, (c) => saveConfig(c, actor(principal), { lat: P.lat, lng: P.lng, radiusM }, '2026-12-01')), String(radiusM)).toEqual({ ok: false, reason: 'radius' });
      expect(await as(tara, (c) => saveConfig(c, actor(tara), { lat: P.lat, lng: P.lng }, '2026-12-01'))).toEqual({ ok: false, reason: 'not_allowed' });
      // Pinned but not switched on: still nothing is asked of anyone.
      expect(await as(principal, (c) => saveConfig(c, actor(principal), { lat: P.lat, lng: P.lng }, '2026-12-01'))).toEqual({ ok: true });
      expect(await loadConfig(db.pg, A)).toMatchObject({ pinned: true, enabled: false, radiusM: 100 });
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0830))).toEqual({ ok: false, reason: 'not_active' });
      // The gate cannot be on while the switch is off; the database says the same.
      expect(await as(principal, (c) => saveConfig(c, actor(principal), { loginGate: true }, '2026-12-01'))).toEqual({ ok: true });
      expect((await loadConfig(db.pg, A)).loginGate).toBe(false);
      await expect(as(principal, (c) => c.query(`update staff_presence_config set radius_m = 10 where school_id = $1`, [A]))).rejects.toThrow(/staff_presence_config_radius/);
      await expect(db.pg.query(`update staff_presence_config set enabled = true, point_lat = null, point_lng = null where school_id = $1`, [A])).rejects.toThrow();
      // A teacher changes nothing of the school's switch: the update reaches no row.
      expect((await as(tara, (c): Promise<{ rowCount: number }> => c.query(`update staff_presence_config set radius_m = 500 where school_id = $1`, [A]))).rowCount).toBe(0);
      expect((await loadConfig(db.pg, A)).radiusM).toBe(100);
      // Turning it on starts tracking today and never reaches back before it.
      await turnOn({ today: '2026-12-03' });
      expect(await loadConfig(db.pg, A)).toMatchObject({ enabled: true, trackingFrom: '2026-12-03', closedThrough: '2026-12-02' });
      expect(await as(tara, (c) => c.query(`select count(*)::int as n from staff_presence_config`).then((r: { rows: { n: number }[] }) => r.rows[0].n))).toBe(1);
      expect(await as({ ...tara, school: B, user: B_PRINCIPAL }, (c) => c.query(`select count(*)::int as n from staff_presence_config`).then((r: { rows: { n: number }[] }) => r.rows[0].n))).toBe(0);
    });
  });

  describe('Control', () => {
    it('can move the school’s point and change its radius later, as the platform role, and the audit row says so', async () => {
      await wipe();
      await turnOn();
      const moved = await db.pg.transaction(async (tx: { query: (q: string, p?: unknown[]) => Promise<unknown> }) => {
        await tx.query('set local role nca_super');
        return saveConfig(tx as never, { schoolId: A, userId: PRINCIPAL, role: 'platform' }, { lat: P.lat + 0.001, lng: P.lng, radiusM: 250 }, TUESDAY);
      });
      expect(moved).toEqual({ ok: true });
      expect(await loadConfig(db.pg, A)).toMatchObject({ enabled: true, radiusM: 250, point: { lat: P.lat + 0.001, lng: P.lng }, trackingFrom: '2026-12-01' });
      const audit = await sql(`select actor_user_id, after_state from audit_log where event_action = 'staff_presence.config_changed' order by occurred_at desc, audit_id desc limit 1`);
      expect(audit[0].actor_user_id).toBeNull();
      expect(audit[0].after_state).toMatchObject({ by: 'platform', radiusM: 250, pointChanged: true });
    });
  });

  describe('check-in and check-out', () => {
    it('consent first: nobody is checked in until they accept the notice, and a withdrawal asks again', async () => {
      await wipe();
      await turnOn();
      expect(await as(tara, (c) => todayFor(c, actor(tara), T0830))).toMatchObject({ state: 'needs_consent' });
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0830))).toEqual({ ok: false, reason: 'no_consent' });
      await consent(tara);
      expect(await as(tara, (c) => hasConsent(c, A, TARA))).toBe(true);
      expect(await as(tara, (c) => todayFor(c, actor(tara), T0830))).toMatchObject({ state: 'not_in', radiusM: 100 });
      await as(tara, (c) => recordConsent(c, actor(tara), false));
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0830))).toEqual({ ok: false, reason: 'no_consent' });
      // Consent is the person's own, and kept as rows that never change.
      await expect(as(tara, (c) => c.query(`insert into staff_presence_consents (school_id, user_id, notice_version, granted) values ($1, $2, 1, true)`, [A, TARUN]))).rejects.toThrow(/row-level security/);
      await expect(as(tara, (c) => c.query(`update staff_presence_consents set granted = true`))).rejects.toThrow(/permission denied/);
      await expect(as(tara, (c) => c.query(`delete from staff_presence_consents`))).rejects.toThrow(/permission denied/);
    });

    it('inside the radius: present on time, late after the start and its grace; the day shows in the office’s count', async () => {
      await wipe();
      await turnOn();
      await consent(tara);
      await consent(tarun);
      const on = await as(tara, (c) => checkIn(c, actor(tara), reading(50), T0800));
      expect(on).toMatchObject({ ok: true, status: 'present', overridden: false });
      expect((on as { distanceM: number }).distanceM).toBeGreaterThanOrEqual(49);
      expect(await as(tarun, (c) => checkIn(c, actor(tarun), reading(20), T0830))).toMatchObject({ ok: true, status: 'late' });
      const days = await sql(`select user_id, status, source, first_in_at is not null as has_in, last_out_at from staff_presence_days order by user_id`);
      expect(days).toEqual([
        { user_id: TARA, status: 'present', source: 'self', has_in: true, last_out_at: null },
        { user_id: TARUN, status: 'late', source: 'self', has_in: true, last_out_at: null },
      ]);
      expect(await as(tara, (c) => todayFor(c, actor(tara), T0830))).toMatchObject({ state: 'in', status: 'present' });
      // Twice is refused; opening the app marks nothing (todayFor wrote nothing).
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(50), T0830))).toEqual({ ok: false, reason: 'already_in' });
      const register = await as(principal, (c) => registerOn(c, A, TUESDAY, T0830));
      expect(register.counts).toMatchObject({ present: 1, late: 1 });
    });

    it('outside the radius, or too weak, or marked as a spoofed location: refused, kept as a failed event with the distance and nothing of the place, and no day is written', async () => {
      await wipe();
      await turnOn();
      await consent(tara);
      const out = await as(tara, (c) => checkIn(c, actor(tara), reading(150, { lng: 77.209456 }), T0830));
      expect(out).toMatchObject({ ok: false, reason: 'outside', radiusM: 100 });
      expect((out as { distanceM: number }).distanceM).toBeGreaterThan(100);
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(10, { accuracyM: 80 }), T0830))).toMatchObject({ ok: false, reason: 'accuracy' });
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(10, { spoofed: true }), T0830))).toMatchObject({ ok: false, reason: 'spoofed' });
      expect(await sql(`select count(*)::int as n from staff_presence_days`)).toEqual([{ n: 0 }]);
      const events = await sql(`select kind, outcome, inside, distance_m, accuracy_m, reason, overridden_by from staff_presence_events order by at, event_id`);
      expect(events.map((e: { outcome: string; inside: boolean; reason: string }) => [e.outcome, e.inside, e.reason])).toEqual([['fail', false, 'outside'], ['fail', true, 'accuracy'], ['fail', true, 'spoofed']]);
      expect(events[0]).toMatchObject({ kind: 'in', overridden_by: null });
      expect(events[0].distance_m).toBeGreaterThan(100);
      // The refusals are audited (the mock hint too), by distance only.
      const audit = await sql(`select event_action, after_state from audit_log where event_action = 'staff_presence.refused' order by occurred_at, audit_id`);
      expect(audit.map((a: { event_action: string }) => a.event_action)).toEqual(['staff_presence.refused', 'staff_presence.refused', 'staff_presence.refused']);
      expect(audit.map((a: { after_state: { cause: string } }) => a.after_state.cause)).toEqual(['outside', 'accuracy', 'spoofed']);
    });

    it('no coordinates of a person are stored anywhere: no column of a coordinate type outside the school’s own row, and no row says them', async () => {
      await wipe();
      await turnOn();
      await consent(tara);
      const here = { lat: 28.614123, lng: 77.209456, accuracyM: 9, spoofed: false };
      await as(tara, (c) => checkIn(c, actor(tara), { ...here, lat: P.lat + 0.0002, lng: P.lng + 0.000211 }, T0830));
      await as(tara, (c) => checkOut(c, actor(tara), { ...here, lat: P.lat + 0.0003, lng: P.lng + 0.000333 }, T1030));
      await as(tara, (c) => checkIn(c, actor(tara), { ...here, lat: 12.3456789, lng: 45.6789012 }, T1030)); // refused, far away
      const columns = await sql(`select table_name, column_name from information_schema.columns where table_schema = 'public' and table_name like 'staff_presence_%' and data_type in ('double precision', 'real', 'numeric', 'point')`);
      expect(columns.map((c: { table_name: string; column_name: string }) => `${c.table_name}.${c.column_name}`).sort()).toEqual(['staff_presence_config.point_lat', 'staff_presence_config.point_lng']);
      const dump = JSON.stringify([
        await sql(`select * from staff_presence_events`), await sql(`select * from staff_presence_days`), await sql(`select * from staff_presence_consents`),
        await sql(`select event_action, before_state, after_state from audit_log where event_action like 'staff_presence.%'`),
      ]);
      for (const digits of ['28.6141', '28.6139', '12.3456', '45.6789', '77.2092', '77.2093', '77.2090']) expect(dump, digits).not.toContain(digits);
    });

    it('check-out: inside it records the time once; outside it is refused and nothing changes; checking out needs a check-in', async () => {
      await wipe();
      await turnOn();
      await consent(tara);
      expect(await as(tara, (c) => checkOut(c, actor(tara), reading(10), T1030))).toEqual({ ok: false, reason: 'not_in' });
      await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0800));
      expect(await as(tara, (c) => checkOut(c, actor(tara), reading(400), T1030))).toMatchObject({ ok: false, reason: 'outside' });
      expect(await sql(`select last_out_at from staff_presence_days`)).toEqual([{ last_out_at: null }]);
      expect(await as(tara, (c) => checkOut(c, actor(tara), reading(30), T1030))).toMatchObject({ ok: true });
      expect((await sql(`select last_out_at from staff_presence_days`))[0].last_out_at).toEqual(T1030);
      expect(await as(tara, (c) => checkOut(c, actor(tara), reading(30), T1030))).toEqual({ ok: false, reason: 'already_done' });
      expect(await as(tara, (c) => todayFor(c, actor(tara), T1030))).toMatchObject({ state: 'done' });
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(30), T1030))).toEqual({ ok: false, reason: 'already_done' });
    });
  });

  describe('signing out is never blocked', () => {
    it('outside the radius a checked-in person is signed out all the same: a failed event, and it does not count as a check-out', async () => {
      await wipe();
      await turnOn();
      await consent(tara);
      await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0800));
      // The sign-out answers (it never refuses or throws) for a reading outside, a weak one, a spoofed location, and none at all.
      expect(await as(tara, (c) => noteSignOut(c, actor(tara), reading(900), T1030))).toBe('not_counted');
      expect(await as(tara, (c) => noteSignOut(c, actor(tara), reading(10, { accuracyM: 300 }), T1030))).toBe('not_counted');
      expect(await as(tara, (c) => noteSignOut(c, actor(tara), reading(10, { spoofed: true }), T1030))).toBe('not_counted');
      expect(await as(tara, (c) => noteSignOut(c, actor(tara), null, T1030))).toBe('nothing');
      expect(await sql(`select last_out_at from staff_presence_days`)).toEqual([{ last_out_at: null }]);
      const events = await sql(`select kind, outcome, inside from staff_presence_events where kind = 'logout' order by at, event_id`);
      expect(events).toEqual([{ kind: 'logout', outcome: 'fail', inside: false }, { kind: 'logout', outcome: 'fail', inside: true }, { kind: 'logout', outcome: 'fail', inside: true }]);
      // Inside, it counts as the check-out.
      expect(await as(tara, (c) => noteSignOut(c, actor(tara), reading(10), T1030))).toBe('checked_out');
      expect((await sql(`select last_out_at from staff_presence_days`))[0].last_out_at).toEqual(T1030);
      // A person who is not checked in, or a school with it off: nothing happens, nothing is refused.
      expect(await as(tarun, (c) => noteSignOut(c, actor(tarun), reading(900), T1030))).toBe('nothing');
    });
  });

  describe('the sign-in gate', () => {
    it('is off by default, and then only for staff who accepted the notice, at a school that switched it on; never for a person the office lets in', async () => {
      await wipe();
      await turnOn(); // gate off
      await consent(tara);
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(5000), T0830))).toEqual({ allow: true });
      await as(principal, (c) => saveConfig(c, actor(principal), { loginGate: true }, '2026-12-01'));
      expect((await loadConfig(db.pg, A)).loginGate).toBe(true);
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(40), T0830))).toEqual({ allow: true });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(900), T0830))).toEqual({ allow: false, code: 'outside_school' });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(10, { accuracyM: 90 }), T0830))).toEqual({ allow: false, code: 'location_weak' });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(10, { spoofed: true }), T0830))).toEqual({ allow: false, code: 'location_unverified' });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), null, T0830))).toEqual({ allow: false, code: 'location_needed' });
      // Someone who has not accepted the notice is not gated (they cannot check in either).
      expect(await as(tarun, (c) => gateSignIn(c, actor(tarun), reading(900), T0830))).toEqual({ allow: true });
      // The attempts are kept as sign-in events, by distance.
      expect((await sql(`select outcome, inside, kind from staff_presence_events where kind = 'login' order by at, event_id`)).map((e: { outcome: string }) => e.outcome)).toEqual(['pass', 'fail', 'fail', 'fail']);
      // The office lets Tara in off the site for a window; a spoofed location is still refused.
      expect(await as(principal, (c) => makeOverride(c, actor(principal), { userId: TARA, minutes: 60, reason: 'Visiting the district office, signing in from there.' }))).toMatchObject({ ok: true });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(900), T0830))).toEqual({ allow: true });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), null, T0830))).toEqual({ allow: true });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(900, { spoofed: true }), T0830))).toEqual({ allow: false, code: 'location_unverified' });
      // The office's roles: the platform and a family are never staff roles; a role outside the staff list is not gated.
      expect(await as(principal, (c) => gateSignIn(c, { schoolId: A, userId: PRINCIPAL, role: 'super_admin' as never }, null, T0830))).toEqual({ allow: true });
      expect(await as(principal, (c) => gateSignIn(c, { schoolId: A, userId: PRINCIPAL, role: 'parent' as never }, null, T0830))).toEqual({ allow: true });
    });
  });

  describe('leave and the days the school is closed', () => {
    it('a person on approved leave is on leave and not expected to check in; waiting leave is only shown as waiting', async () => {
      await wipe();
      await turnOn();
      await consent(tara);
      await consent(tarun);
      await approvedLeave(TARA, '2026-12-07', '2026-12-09');
      await db.pg.query(`insert into staff_leave (school_id, user_id, from_date, to_date, kind, reason, status, recorded_by) values ($1, $2, '2026-12-08', '2026-12-10', 'sick', 'Fever.', 'waiting', $2)`, [A, TARUN]);
      expect(await as(tara, (c) => todayFor(c, actor(tara), T0830))).toMatchObject({ state: 'on_leave' });
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0830))).toEqual({ ok: false, reason: 'on_leave' });
      expect(await as(tarun, (c) => todayFor(c, actor(tarun), T0830))).toMatchObject({ state: 'not_in' });
      expect(await as(tarun, (c) => checkIn(c, actor(tarun), reading(10), T0830))).toMatchObject({ ok: true });
      // The month: approved is on leave, waiting is "waiting", refused and withdrawn are neither.
      await db.pg.query(`update staff_leave set status = 'withdrawn', withdrawn_by = user_id, withdrawn_at = now() where user_id = $1 and status = 'waiting'`, [TARUN]);
      const mine = await as(tara, (c) => myMonth(c, actor(tara), '2026-12', T0830));
      const d = (date: string) => mine.days.find((x) => x.date === date)!;
      expect([d('2026-12-07').state, d('2026-12-08').state, d('2026-12-09').state]).toEqual(['on_leave', 'on_leave', 'on_leave']);
      expect(d('2026-12-08').leave).toBe('approved');
      expect(d('2026-12-10').leave).toBeNull();
      const his = await as(tarun, (c) => myMonth(c, actor(tarun), '2026-12', T0830));
      expect(his.days.find((x) => x.date === TUESDAY)).toMatchObject({ state: 'late', source: 'self', leave: null });
      expect(his.days.find((x) => x.date === TUESDAY)!.checks[0]).toMatchObject({ kind: 'in', outcome: 'pass', inside: true });
      await db.pg.query(`insert into staff_leave (school_id, user_id, from_date, to_date, kind, reason, status, recorded_by) values ($1, $2, '2026-12-11', '2026-12-11', 'other', 'A visit.', 'waiting', $2)`, [A, TARUN]);
      const waiting = await as(tarun, (c) => myMonth(c, actor(tarun), '2026-12', T0830));
      expect(waiting.days.find((x) => x.date === '2026-12-11')).toMatchObject({ leave: 'waiting', state: 'not_marked' });
      expect(mine.leaveApplyHref).toBe('/api/app/staff/leave');
    });

    it('the nightly close writes absent and on-leave rows, and never marks a Sunday, a holiday, a day before tracking, a person not yet on the staff, or a day already marked', async () => {
      await wipe();
      await turnOn({ today: '2026-12-01' });
      await approvedLeave(TARA, '2026-12-02', '2026-12-02');
      await db.pg.query(`insert into school_holidays (school_id, holiday_date, name, created_by) values ($1, '2026-12-03', 'A local holiday', $2)`, [A, PRINCIPAL]);
      await db.pg.query(`insert into staff_presence_days (school_id, user_id, on_date, status, first_in_at, source) values ($1, $2, '2026-12-04', 'present', '2026-12-04T02:40:00Z', 'self')`, [A, TARUN]);
      const job = { id: 'job-1', type: 'staff_presence.close_day', schoolId: A, payload: { date: TUESDAY }, attempts: 1 } as never;
      const handler = staffPresenceCloseHandler({ asSchool, now: () => T0830 });
      await handler(job);
      const rows = await sql(`select user_id, on_date::text as d, status, source from staff_presence_days order by on_date, user_id`);
      const of = (user: string) => rows.filter((r: { user_id: string }) => r.user_id === user).map((r: { d: string; status: string; source: string }) => `${r.d}:${r.status}:${r.source}`);
      // Tuesday 1, Wednesday 2 (Tara on leave), [Thursday 3 holiday], Friday 4 (Tarun checked in), Saturday 5, [Sunday 6], Monday 7.
      expect(of(TARA)).toEqual(['2026-12-01:absent:system', '2026-12-02:on_leave:leave', '2026-12-04:absent:system', '2026-12-05:absent:system', '2026-12-07:absent:system']);
      expect(of(TARUN)).toEqual(['2026-12-01:absent:system', '2026-12-02:absent:system', '2026-12-04:present:self', '2026-12-05:absent:system', '2026-12-07:absent:system']);
      expect(rows.some((r: { d: string }) => ['2026-12-03', '2026-12-06', '2026-11-30'].includes(r.d))).toBe(false);
      // Today is not closed (the day is still going), and a person who joined later is not marked before they joined.
      expect(rows.some((r: { d: string }) => r.d === TUESDAY)).toBe(false);
      expect(of(NEWBIE)).toEqual(['2026-12-05:absent:system', '2026-12-07:absent:system']);
      expect((await loadConfig(db.pg, A)).closedThrough).toBe('2026-12-07');
      const count = (await sql(`select count(*)::int as n from staff_presence_days`))[0].n;
      // A second run the same night changes nothing, and a job that waited a day closes only the new day.
      await handler(job);
      expect((await sql(`select count(*)::int as n from staff_presence_days`))[0].n).toBe(count);
      await staffPresenceCloseHandler({ asSchool, now: () => new Date('2026-12-09T03:00:00Z') })({ ...(job as object), payload: { date: '2026-12-09' } } as never);
      expect((await sql(`select count(*)::int as n from staff_presence_days where on_date = '2026-12-08'`))[0].n).toBe(6);
      // The close is audited without a person, by the job.
      expect((await sql(`select count(*)::int as n from audit_log where event_action = 'staff_presence.day_closed' and actor_user_id is null`))[0].n).toBeGreaterThanOrEqual(5);
    });

    it('a school with the switch off, or no staff module, is left as it is; before tracking nothing is written; the job cannot write a present day', async () => {
      await wipe();
      const handler = staffPresenceCloseHandler({ asSchool, now: () => T0830 });
      await handler({ id: 'j', type: 'staff_presence.close_day', schoolId: A, payload: { date: TUESDAY }, attempts: 1 } as never);
      expect((await sql(`select count(*)::int as n from staff_presence_days`))[0].n).toBe(0);
      await turnOn({ today: TUESDAY }); // tracking begins today: nothing before it is ever marked
      await handler({ id: 'j', type: 'staff_presence.close_day', schoolId: A, payload: { date: TUESDAY }, attempts: 1 } as never);
      expect((await sql(`select count(*)::int as n from staff_presence_days`))[0].n).toBe(0);
      await expect(asSchool(A, 'staff_presence.close_day', (c) => c.query(`insert into staff_presence_days (school_id, user_id, on_date, status, source) values ($1, $2, '2026-12-07', 'present', 'system')`, [A, TARA]))).rejects.toThrow(/row-level security/);
      await expect(as(principal, (c) => c.query(`insert into staff_presence_days (school_id, user_id, on_date, status, source) values ($1, $2, '2026-12-07', 'absent', 'system')`, [A, TARA]))).rejects.toThrow(/row-level security/);
    });
  });

  describe('the office’s permission and corrections', () => {
    it('an off-site permission is the principal’s or the school admin’s, for a named person, a window and a reason; it lets a check-in pass and is kept with the allowing person’s name', async () => {
      await wipe();
      await turnOn();
      await consent(tara);
      const bad = (who: Who, input: Parameters<typeof makeOverride>[2]) => as(who, (c) => makeOverride(c, actor(who), input));
      expect(await bad(tara, { userId: TARUN, minutes: 60, reason: 'x' })).toEqual({ ok: false, reason: 'not_allowed' });
      expect(await bad(principal, { userId: PRINCIPAL, minutes: 60, reason: 'x' })).toEqual({ ok: false, reason: 'own' });
      expect(await bad(principal, { userId: TARA, minutes: 4, reason: 'x' })).toEqual({ ok: false, reason: 'minutes' });
      expect(await bad(principal, { userId: TARA, minutes: 72 * 60 + 1, reason: 'x' })).toEqual({ ok: false, reason: 'minutes' });
      expect(await bad(principal, { userId: TARA, minutes: 60, reason: '   ' })).toEqual({ ok: false, reason: 'reason' });
      expect(await bad(principal, { userId: B_PRINCIPAL, minutes: 60, reason: 'x' })).toEqual({ ok: false, reason: 'person' });
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(2000), T0830))).toMatchObject({ ok: false, reason: 'outside' });
      expect(await bad(admin, { userId: TARA, minutes: 60, reason: 'Collecting the exam papers from the board office.' })).toMatchObject({ ok: true });
      const done = await as(tara, (c) => checkIn(c, actor(tara), reading(2000), T0830));
      expect(done).toMatchObject({ ok: true, overridden: true, status: 'late' });
      const e = await sql(`select kind, outcome, inside, overridden_by from staff_presence_events where outcome = 'pass'`);
      expect(e).toEqual([{ kind: 'in', outcome: 'pass', inside: false, overridden_by: ADMIN }]);
      expect((await sql(`select count(*)::int as n from audit_log where event_action = 'staff_presence.override_made' and actor_user_id = $1`, [ADMIN]))[0].n).toBe(1);
      // A permission is never someone else's to read, nor a row to change.
      expect(await as(tarun, (c) => c.query(`select count(*)::int as n from staff_presence_overrides`).then((r: { rows: { n: number }[] }) => r.rows[0].n))).toBe(0);
      await expect(as(admin, (c) => c.query(`update staff_presence_overrides set valid_until = now() + interval '100 hours'`))).rejects.toThrow(/permission denied/);
      // One that has run out lets nobody through.
      await db.pg.exec(`set session_replication_role = replica; delete from staff_presence_overrides; delete from staff_presence_days; set session_replication_role = origin;`);
      await db.pg.query(`insert into staff_presence_overrides (school_id, user_id, valid_from, valid_until, reason, created_by) values ($1, $2, now() - interval '2 hours', now() - interval '1 hour', 'Earlier.', $3)`, [A, TARA, PRINCIPAL]);
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(2000), T0830))).toMatchObject({ ok: false, reason: 'outside' });
    });

    it('the office corrects a day with a reason, audited; it stands over the person’s own mark; before tracking it is refused', async () => {
      await wipe();
      await turnOn({ today: '2026-12-01' });
      await consent(tara);
      const fix = (who: Who, input: Partial<Parameters<typeof correctDay>[2]>) => as(who, (c) => correctDay(c, actor(who), { userId: TARA, date: '2026-12-07', status: 'present', reason: 'Was at the exam centre.', ...input }, TUESDAY));
      expect(await fix(tara, {})).toEqual({ ok: false, reason: 'not_allowed' });
      expect(await fix(principal, { reason: ' ' })).toEqual({ ok: false, reason: 'reason' });
      expect(await fix(principal, { status: 'holiday' })).toEqual({ ok: false, reason: 'status' });
      expect(await fix(principal, { date: '2026-12-09' })).toEqual({ ok: false, reason: 'date' });
      expect(await fix(principal, { date: '2026-11-30' })).toEqual({ ok: false, reason: 'before_tracking' });
      expect(await fix(principal, { userId: B_PRINCIPAL })).toEqual({ ok: false, reason: 'person' });
      expect(await fix(principal, {})).toEqual({ ok: true });
      expect(await sql(`select status, source, reason, corrected_by from staff_presence_days where on_date = '2026-12-07'`)).toEqual([{ status: 'present', source: 'office', reason: 'Was at the exam centre.', corrected_by: PRINCIPAL }]);
      // Correcting a day the person marked changes the status and says why; a second correction changes it again.
      await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0830));
      expect(await fix(admin, { date: TUESDAY, status: 'present', reason: 'Arrived at the gate on time, the phone was slow.' })).toEqual({ ok: true });
      expect(await sql(`select status, source, corrected_by from staff_presence_days where on_date = $1`, [TUESDAY])).toEqual([{ status: 'present', source: 'office', corrected_by: ADMIN }]);
      expect((await monthDays(db.pg, A, TARA, '2026-12')).map((d) => [d.date, d.status, d.source])).toEqual([['2026-12-07', 'present', 'office'], [TUESDAY, 'present', 'office']]);
      expect((await sql(`select count(*)::int as n from audit_log where event_action = 'staff_presence.day_corrected'`))[0].n).toBe(2);
      // A day the office already wrote stays the office's: the person's own tap does not mark over it.
      expect(await fix(principal, { userId: NEWBIE, date: TUESDAY, status: 'absent' })).toEqual({ ok: true });
      await consent(newbie);
      expect(await as(newbie, (c) => checkIn(c, actor(newbie), reading(10), T0830))).toEqual({ ok: false, reason: 'office_recorded' });
    });
  });

  describe('who reads what, and what cannot be changed', () => {
    it('a person reads their own days and tries; the office reads all; the accountant reads the days (payroll) and no tries; nobody writes another person’s day', async () => {
      await wipe();
      await turnOn();
      await consent(tara);
      await consent(tarun);
      await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0800));
      await as(tarun, (c) => checkIn(c, actor(tarun), reading(10), T0830));
      const n = (who: Who, table: string) => as(who, (c) => c.query(`select count(*)::int as n from ${table}`).then((r: { rows: { n: number }[] }) => r.rows[0].n));
      expect([await n(tara, 'staff_presence_days'), await n(tarun, 'staff_presence_days'), await n(principal, 'staff_presence_days'), await n(admin, 'staff_presence_days'), await n(accountant, 'staff_presence_days')]).toEqual([1, 1, 2, 2, 2]);
      expect([await n(tara, 'staff_presence_events'), await n(principal, 'staff_presence_events'), await n(accountant, 'staff_presence_events'), await n({ role: 'principal', user: B_PRINCIPAL, school: B }, 'staff_presence_days')]).toEqual([1, 2, 0, 0]);
      expect(await n(tara, 'staff_presence_consents')).toBe(1);
      expect(await n(accountant, 'staff_presence_consents')).toBe(0);
      const day = (who: Who, text: string) => as(who, (c): Promise<{ rowCount: number }> => c.query(text, [A, TARUN]));
      await expect(day(tara, `insert into staff_presence_days (school_id, user_id, on_date, status, first_in_at, source) values ($1, $2, '2026-12-07', 'present', now(), 'self')`)).rejects.toThrow(/row-level security/);
      await expect(day(tara, `insert into staff_presence_days (school_id, user_id, on_date, status, source) select $1, user_id, '2026-12-07', 'present', 'office' from users where user_id = $2`)).rejects.toThrow(/row-level security/);
      expect((await day(accountant, `update staff_presence_days set status = 'absent' where user_id = $2 and school_id = $1`)).rowCount).toBe(0); // reads, never changes
      // The person's own day: only the time of leaving is theirs to write, once; not the status, not the first check-in.
      await expect(as(tara, (c) => c.query(`update staff_presence_days set status = 'absent' where user_id = $1`, [TARA]))).rejects.toThrow(/changed by the office/);
      await expect(as(tara, (c) => c.query(`update staff_presence_days set first_in_at = first_in_at - interval '3 hours' where user_id = $1`, [TARA]))).rejects.toThrow(/changed by the office/);
      await expect(as(tara, (c) => c.query(`delete from staff_presence_days`))).rejects.toThrow(/permission denied/);
      // An event is never changed or removed; a person cannot write another's.
      await expect(as(principal, (c) => c.query(`update staff_presence_events set outcome = 'pass'`))).rejects.toThrow(/permission denied/);
      await expect(as(principal, (c) => c.query(`delete from staff_presence_events`))).rejects.toThrow(/permission denied/);
      await expect(as(tara, (c) => c.query(`insert into staff_presence_events (school_id, user_id, kind, outcome, inside, distance_m, accuracy_m, on_date) values ($1, $2, 'in', 'pass', true, 5, 5, '2026-12-08')`, [A, TARUN]))).rejects.toThrow(/row-level security/);
      // The platform role holds no right on a person's days or tries.
      await expect(db.pg.transaction(async (tx: { query: (q: string) => Promise<unknown> }) => { await tx.query('set local role nca_super'); await tx.query('select * from staff_presence_days'); })).rejects.toThrow(/permission denied/);
    });

    it('payroll’s read: stored days of a month, typed, with exactly the columns it names', async () => {
      await wipe();
      await turnOn({ today: '2026-12-01' });
      await consent(tara);
      await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0800));
      await as(tara, (c) => checkOut(c, actor(tara), reading(10), T1030));
      await approvedLeave(TARA, '2026-12-02', '2026-12-02');
      await staffPresenceCloseHandler({ asSchool, now: () => T0830 })({ id: 'j', type: 'staff_presence.close_day', schoolId: A, payload: { date: TUESDAY }, attempts: 1 } as never);
      const days = await as(accountant, (c) => monthDays(c, A, TARA, '2026-12'));
      expect(days.map((d) => `${d.date}:${d.status}:${d.source}`)).toEqual(['2026-12-01:absent:system', '2026-12-02:on_leave:leave', '2026-12-03:absent:system', '2026-12-04:absent:system', '2026-12-05:absent:system', '2026-12-07:absent:system', `${TUESDAY}:present:self`]);
      expect(days[days.length - 1]).toEqual({ date: TUESDAY, status: 'present', firstInAt: T0800.toISOString(), lastOutAt: T1030.toISOString(), source: 'self' });
      expect(await monthDays(db.pg, A, TARA, '2026-11')).toEqual([]);
      expect((await sql(`select column_name from information_schema.columns where table_name = 'staff_presence_days' and column_name in ('school_id', 'user_id', 'on_date', 'status', 'first_in_at', 'last_out_at', 'source') order by column_name`)).length).toBe(7);
    });
  });

  describe('the register and the day’s rules', () => {
    it('shows not marked until the cut-off and absent after it; a Sunday and a holiday mark nobody; the settings change the start', async () => {
      await wipe();
      await turnOn({ today: '2026-12-01' });
      expect(await as(principal, (c) => dayRules(c, A))).toEqual({ startMin: 480, lateAfterMin: 0, absentAfterMin: 120 });
      const early = await as(principal, (c) => registerOn(c, A, TUESDAY, T0830));
      const late = await as(principal, (c) => registerOn(c, A, TUESDAY, T1030));
      expect(early.counts).toMatchObject({ absent: 0, notMarked: 6, expected: 6 });
      expect(late.counts).toMatchObject({ absent: 6, notMarked: 0 });
      const sunday = await as(principal, (c) => registerOn(c, A, '2026-12-06', T1030));
      expect(sunday).toMatchObject({ working: false, counts: { absent: 0, notMarked: 0, expected: 0 } });
      await db.pg.query(`insert into school_holidays (school_id, holiday_date, name, created_by) values ($1, $2, 'A holiday', $3)`, [A, TUESDAY, PRINCIPAL]);
      expect((await as(principal, (c) => registerOn(c, A, TUESDAY, T1030))).counts).toMatchObject({ absent: 0, expected: 0 });
      await db.pg.query(`delete from school_holidays`);
      // The school's own start time and cut-off.
      await db.pg.query(`insert into school_settings (school_id, module_id, schema_version, setting_values) values ($1, 'staff', 1, '{"start_time": "09:30", "late_after_min": 15, "absent_after_min": 60}'::jsonb)`, [A]);
      expect(await as(principal, (c) => dayRules(c, A))).toEqual({ startMin: 570, lateAfterMin: 15, absentAfterMin: 60 });
      await db.pg.query(`delete from school_settings where module_id = 'staff'`);
      const month = await as(principal, (c) => registerMonth(c, A, '2026-12', T1030));
      expect(month.dates).toHaveLength(31);
      const t = month.people.find((p) => p.userId === TARA)!;
      expect(t.days[month.dates.indexOf('2026-12-06')]).toBe('not_working');
      expect(t.days[month.dates.indexOf('2026-12-09')]).toBe('not_marked'); // a day still to come
    });
  });
  describe('the office register (C578)', () => {
    const registerOn = async () => expect(await as(principal, (c) => saveConfig(c, actor(principal), { mode: 'register', enabled: true }, '2026-12-01'))).toEqual({ ok: true });

    it('the register needs no point and can never have the sign-in gate; the database holds the same', async () => {
      await wipe();
      await registerOn();
      expect(await loadConfig(db.pg, A)).toMatchObject({ enabled: true, mode: 'register', pinned: false, loginGate: false });
      expect(await presenceEnabled(db.pg, A)).toBe(true);
      expect(await as(principal, (c) => saveConfig(c, actor(principal), { loginGate: true }, '2026-12-01'))).toEqual({ ok: true });
      expect((await loadConfig(db.pg, A)).loginGate).toBe(false);
      expect(await as(principal, (c) => saveConfig(c, actor(principal), { mode: 'elsewhere' as never }, '2026-12-01'))).toEqual({ ok: false, reason: 'mode' });
      expect(await as(tara, (c) => saveConfig(c, actor(tara), { mode: 'register', enabled: true }, '2026-12-01'))).toEqual({ ok: false, reason: 'not_allowed' });
      await expect(db.pg.query(`update staff_presence_config set login_gate = true where school_id = $1`, [A])).rejects.toThrow();
      await expect(db.pg.query(`update staff_presence_config set mode = 'location' where school_id = $1`, [A])).rejects.toThrow(); // on, with no point
      await expect(db.pg.query(`update staff_presence_config set mode = 'other' where school_id = $1`, [A])).rejects.toThrow();
      // Switching back to check-in needs the point, as before.
      expect(await as(principal, (c) => saveConfig(c, actor(principal), { mode: 'location' }, '2026-12-01'))).toEqual({ ok: false, reason: 'needs_point' });
    });

    it('nobody checks in or is gated; the office marks a day with one tap, written as an office row with the register\u2019s words, audited', async () => {
      await wipe();
      await registerOn();
      await consent(tara);
      expect(await as(tara, (c) => todayFor(c, actor(tara), T0830))).toMatchObject({ state: 'off' });
      expect(await as(tara, (c) => checkIn(c, actor(tara), reading(10), T0830))).toEqual({ ok: false, reason: 'not_active' });
      expect(await as(tara, (c) => gateSignIn(c, actor(tara), reading(5000), T0830))).toEqual({ allow: true });
      expect(await as(tara, (c) => correctDay(c, actor(tara), { userId: TARUN, date: TUESDAY, status: 'present', reason: '' }, TUESDAY))).toEqual({ ok: false, reason: 'not_allowed' });
      expect(await as(principal, (c) => correctDay(c, actor(principal), { userId: TARA, date: TUESDAY, status: 'late', reason: '' }, TUESDAY))).toEqual({ ok: true });
      expect(await sql(`select status, source, reason, corrected_by from staff_presence_days where user_id = $1 and on_date = $2`, [TARA, TUESDAY])).toEqual([{ status: 'late', source: 'office', reason: REGISTER_REASON, corrected_by: PRINCIPAL }]);
      expect((await sql(`select count(*)::int as n from audit_log where event_action = 'staff_presence.day_corrected'`))[0].n).toBe(1);
      expect(await sql(`select count(*)::int as n from staff_presence_events`)).toEqual([{ n: 0 }]);
    });

    it('the nightly close writes approved leave only: a day nobody marked stays not marked, never absent (so payroll cuts no pay for it)', async () => {
      await wipe();
      await registerOn();
      await approvedLeave(TARA, '2026-12-02', '2026-12-02');
      expect(await as(principal, (c) => correctDay(c, actor(principal), { userId: TARA, date: '2026-12-03', status: 'absent', reason: '' }, TUESDAY))).toEqual({ ok: true });
      await staffPresenceCloseHandler({ asSchool, now: () => T0830 })({ id: 'j', type: 'staff_presence.close_day', schoolId: A, payload: { date: TUESDAY }, attempts: 1 } as never);
      expect((await monthDays(db.pg, A, TARA, '2026-12')).map((d) => `${d.date}:${d.status}:${d.source}`)).toEqual(['2026-12-02:on_leave:leave', '2026-12-03:absent:office']);
      expect(await sql(`select count(*)::int as n from staff_presence_days where source = 'system'`)).toEqual([{ n: 0 }]);
      expect((await loadConfig(db.pg, A)).closedThrough).toBe('2026-12-07');
    });
  });
});
