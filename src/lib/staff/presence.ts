import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { SETTINGS_SCHEMAS } from '@/lib/frameworks/settings-schemas';
import { readSettings } from '@/lib/frameworks/settings-store';
import { schoolCalendar } from '@/lib/payments/upi';
import {
  DAY_RULES_DEFAULT, NOTICE_VERSION, OVERRIDE_MAX, OVERRIDE_MIN, PRESENCE_OFFICE, PRESENCE_ROLES, RADIUS_MAX, RADIUS_MIN, REASON_MAX,
  datesIn, isWorkingDay, judge, weekdayOf, localParts, minutesOfHm, monthBounds, plusDays, shownState, statusAt,
  type Calendar, type DayRules, type Geo, type PresenceStatus, type RefusalReason, type ShownState, type Verdict,
} from './presence-rules';

export * from './presence-rules';

// Staff presence (C572, FEAT-TCH-01). A member of staff checks in and out from their phone at the school; the SERVER
// measures the distance to the school's pinned point and decides. Student attendance (`attendance`) is not touched.
//
//   - OFF until the principal has pinned the school's point and turned it on. Until then nothing here blocks anyone
//     and nothing is asked: no check-in, no sign-in gate.
//   - THE PERSON'S COORDINATES ARE NEVER STORED. A tap carries them once; this file computes a distance, the
//     accuracy, inside or not, and writes those (staff_presence_events) and the day (staff_presence_days). The
//     audit rows say the same and no more.
//   - LOGOUT IS NEVER BLOCKED. Outside the radius (or with a weak or missing reading) a person is signed out all the
//     same: the try is kept as a failed event and it does not count as a check-out.
//   - A person who has not accepted the notice is not checked in and not gated.
//   - A day the school does not work (its working-days setting and holidays) is never marked absent. The nightly job
//     (closeDays) writes absent for a working day with no mark and no approved leave, and on_leave for approved leave.
//   - Payroll reads staff_presence_days (monthDays below) and nothing else of this slice.

type Sql = Pick<PoolClient, 'query'>;
export type Actor = { schoolId: string; userId: string; role: StaffRole };

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();
const num = (v: unknown) => Number(v ?? 0);

// ---- the school's switch, point and radius --------------------------------------------

// How the school takes staff attendance (C578): 'location', each person's own check-in at the school's point (C572);
// 'register', the office marks each person's day and nobody checks in.
export type PresenceMode = 'location' | 'register';
export const PRESENCE_MODES: readonly PresenceMode[] = ['location', 'register'];
// The reason written on a day marked in the office's register (the database asks every office row for one).
export const REGISTER_REASON = 'Marked in the office register';

export type PresenceConfig = {
  enabled: boolean;
  mode: PresenceMode;
  loginGate: boolean;
  pinned: boolean;
  point: { lat: number; lng: number } | null;
  radiusM: number;
  trackingFrom: string | null;
  closedThrough: string | null;
};
const OFF: PresenceConfig = { enabled: false, mode: 'location', loginGate: false, pinned: false, point: null, radiusM: 100, trackingFrom: null, closedThrough: null };

export async function loadConfig(db: Sql, schoolId: string): Promise<PresenceConfig> {
  const r = (await db.query(
    `select enabled, mode, login_gate, point_lat, point_lng, radius_m, tracking_from::text as tracking_from, closed_through::text as closed_through from staff_presence_config where school_id = $1`,
    [schoolId]
  )).rows[0];
  if (!r) return OFF;
  const pinned = r.point_lat !== null && r.point_lng !== null;
  return {
    enabled: Boolean(r.enabled), mode: r.mode === 'register' ? 'register' : 'location', loginGate: Boolean(r.login_gate), pinned, point: pinned ? { lat: num(r.point_lat), lng: num(r.point_lng) } : null,
    radiusM: num(r.radius_m), trackingFrom: r.tracking_from ?? null, closedThrough: r.closed_through ?? null,
  };
}
// Live for the school: switched on, by the office's register, or by check-in with its point pinned (the database holds
// that check-in needs a point).
export const presenceActive = (c: PresenceConfig) => c.enabled && (c.mode === 'register' || (c.pinned && c.point !== null));
// The person's own check-in (and check-out, and the sign-in gate): only when the school takes attendance by location.
export const selfMarking = (c: PresenceConfig) => presenceActive(c) && c.mode === 'location';
// For payroll and the screens: is staff presence on for this school?
export async function presenceEnabled(db: Sql, schoolId: string): Promise<boolean> {
  return presenceActive(await loadConfig(db, schoolId));
}

export type ConfigInput = { lat: number; lng: number; radiusM: number; enabled: boolean; loginGate: boolean; mode: PresenceMode };
export type ConfigSaved = { ok: true } | { ok: false; reason: 'not_allowed' | 'point' | 'radius' | 'needs_point' | 'mode' };

// The principal (or school admin) pins the school's point, sets the radius and turns the feature on or off; Control
// edits the same row later (`by`: the platform person; the audit row says so). The point is the SCHOOL'S.
export async function saveConfig(db: Sql, actor: { schoolId: string; userId: string; role: StaffRole | 'platform' }, input: Partial<ConfigInput>, today: string): Promise<ConfigSaved> {
  if (actor.role !== 'platform' && !PRESENCE_OFFICE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const before = await loadConfig(db, actor.schoolId);
  const point = input.lat !== undefined || input.lng !== undefined ? { lat: input.lat as number, lng: input.lng as number } : before.point;
  if (point !== null && !(Number.isFinite(point.lat) && Number.isFinite(point.lng) && point.lat >= -90 && point.lat <= 90 && point.lng >= -180 && point.lng <= 180)) return { ok: false, reason: 'point' };
  const radiusM = input.radiusM ?? before.radiusM;
  if (!Number.isInteger(radiusM) || radiusM < RADIUS_MIN || radiusM > RADIUS_MAX) return { ok: false, reason: 'radius' };
  const mode = input.mode ?? before.mode;
  if (!PRESENCE_MODES.includes(mode)) return { ok: false, reason: 'mode' };
  const enabled = input.enabled ?? before.enabled;
  // The sign-in gate reads the location: it is never on for the register.
  const loginGate = enabled && mode === 'location' && (input.loginGate ?? before.loginGate);
  if (enabled && mode === 'location' && point === null) return { ok: false, reason: 'needs_point' };
  // The first day of the stretch the school is tracked: each switch-on starts one today, so nothing before today is
  // ever marked absent for a time the feature was off.
  const switchedOn = enabled && !before.enabled;
  const trackingFrom = switchedOn ? today : before.trackingFrom ?? (enabled ? today : null);
  const pinnedNow = input.lat !== undefined;
  await db.query(
    `insert into staff_presence_config (school_id, enabled, login_gate, point_lat, point_lng, radius_m, tracking_from, closed_through, pinned_by, pinned_at, updated_at, mode)
     values ($1, $2, $3, $4, $5, $6, $7::date, case when $8::boolean then $9::date end, case when $10::boolean and $11::boolean then $12::uuid end, case when $10::boolean then now() end, now(), $13)
     on conflict (school_id) do update set enabled = excluded.enabled, mode = excluded.mode, login_gate = excluded.login_gate, point_lat = excluded.point_lat, point_lng = excluded.point_lng, radius_m = excluded.radius_m,
       tracking_from = excluded.tracking_from,
       closed_through = case when $8::boolean then $9::date else staff_presence_config.closed_through end,
       pinned_by = case when $10::boolean and $11::boolean then excluded.pinned_by else staff_presence_config.pinned_by end,
       pinned_at = case when $10::boolean then now() else staff_presence_config.pinned_at end, updated_at = now()`,
    [actor.schoolId, enabled, loginGate, point?.lat ?? null, point?.lng ?? null, radiusM, trackingFrom, switchedOn, plusDays(today, -1), pinnedNow, actor.role !== 'platform', actor.userId, mode]
  );
  await writeAuditLog(db, {
    schoolId: actor.schoolId, actorUserId: actor.role === 'platform' ? null : actor.userId, actorRole: actor.role === 'platform' ? null : actor.role, eventAction: 'staff_presence.config_changed', targetType: 'staff_presence_config', targetId: actor.schoolId,
    beforeState: { enabled: before.enabled, mode: before.mode, loginGate: before.loginGate, radiusM: before.radiusM, pinned: before.pinned },
    afterState: { enabled, mode, loginGate, radiusM, pinned: point !== null, pointChanged: pinnedNow, ...(actor.role === 'platform' ? { by: 'platform', platformUserId: actor.userId } : {}) },
  });
  return { ok: true };
}

// ---- the school's day rules ------------------------------------------------------------

export async function schoolTimezone(db: Sql, schoolId: string): Promise<string> {
  const tz = (await db.query(`select timezone from schools where school_id = $1`, [schoolId])).rows[0]?.timezone;
  return typeof tz === 'string' && tz ? tz : 'Asia/Kolkata';
}

export async function dayRules(db: Sql, schoolId: string): Promise<DayRules> {
  const schema = SETTINGS_SCHEMAS.find((s) => s.moduleId === 'staff');
  if (!schema) return DAY_RULES_DEFAULT;
  const v = (await readSettings(db as never, schoolId, schema)).effective;
  return {
    startMin: minutesOfHm(String(v.start_time)) ?? DAY_RULES_DEFAULT.startMin,
    lateAfterMin: num(v.late_after_min ?? DAY_RULES_DEFAULT.lateAfterMin),
    absentAfterMin: num(v.absent_after_min ?? DAY_RULES_DEFAULT.absentAfterMin),
  };
}

// ---- consent ----------------------------------------------------------------------------

export async function hasConsent(db: Sql, schoolId: string, userId: string): Promise<boolean> {
  const r = (await db.query(`select granted, notice_version from staff_presence_consents where school_id = $1 and user_id = $2 order by created_at desc, consent_id limit 1`, [schoolId, userId])).rows[0];
  return Boolean(r && r.granted === true && num(r.notice_version) >= NOTICE_VERSION);
}

export async function recordConsent(db: Sql, actor: Actor, granted: boolean): Promise<void> {
  await db.query(`insert into staff_presence_consents (school_id, user_id, notice_version, granted) values ($1, $2, $3, $4)`, [actor.schoolId, actor.userId, NOTICE_VERSION, granted]);
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: granted ? 'staff_presence.consent_given' : 'staff_presence.consent_withdrawn', targetType: 'staff_presence_consents', targetId: actor.userId, beforeState: undefined, afterState: { noticeVersion: NOTICE_VERSION, granted } });
}

// ---- the principal lets someone in or out off the site ------------------------------------------

export async function activeOverride(db: Sql, schoolId: string, userId: string): Promise<{ by: string } | null> {
  const r = (await db.query(
    `select created_by from staff_presence_overrides where school_id = $1 and user_id = $2 and now() between valid_from and valid_until order by valid_until desc limit 1`,
    [schoolId, userId]
  )).rows[0];
  return r ? { by: r.created_by as string } : null;
}

export type OverrideMade = { ok: true; until: string } | { ok: false; reason: 'not_allowed' | 'person' | 'own' | 'minutes' | 'reason' };
export async function makeOverride(db: Sql, actor: Actor, input: { userId: string; minutes: number; reason: string }): Promise<OverrideMade> {
  if (!PRESENCE_OFFICE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (input.userId === actor.userId) return { ok: false, reason: 'own' };
  if (!Number.isInteger(input.minutes) || input.minutes < OVERRIDE_MIN || input.minutes > OVERRIDE_MAX) return { ok: false, reason: 'minutes' };
  const reason = oneLine(input.reason);
  if (!reason || reason.length > REASON_MAX) return { ok: false, reason: 'reason' };
  const person = (await db.query(`select 1 from users where school_id = $1 and user_id = $2 and is_active and role::text = any($3::text[])`, [actor.schoolId, input.userId, [...PRESENCE_ROLES]])).rows[0];
  if (!person) return { ok: false, reason: 'person' };
  const row = (await db.query(
    `insert into staff_presence_overrides (school_id, user_id, valid_until, reason, created_by) values ($1, $2, now() + make_interval(mins => $3), $4, $5) returning override_id, valid_until`,
    [actor.schoolId, input.userId, input.minutes, reason, actor.userId]
  )).rows[0];
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'staff_presence.override_made', targetType: 'staff_presence_overrides', targetId: row.override_id as string, beforeState: undefined, afterState: { userId: input.userId, minutes: input.minutes, reasonGiven: true } });
  return { ok: true, until: new Date(row.valid_until as string).toISOString() };
}

// ---- events and days ----------------------------------------------------------------------------

type Kind = 'in' | 'out' | 'login' | 'logout';
// One try, as pass or fail with its distance. Never the coordinates.
async function recordEvent(db: Sql, actor: { schoolId: string; userId: string }, kind: Kind, v: Verdict, date: string, overriddenBy: string | null): Promise<void> {
  await db.query(
    `insert into staff_presence_events (school_id, user_id, kind, outcome, inside, distance_m, accuracy_m, reason, overridden_by, on_date) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date)`,
    [actor.schoolId, actor.userId, kind, v.outcome, v.inside, v.distanceM, v.accuracyM, v.reason, overriddenBy, date]
  );
}

type DayRow = { status: PresenceStatus; first_in_at: string | null; last_out_at: string | null; source: string };
async function dayRow(db: Sql, schoolId: string, userId: string, date: string): Promise<DayRow | null> {
  return ((await db.query(`select status, first_in_at, last_out_at, source from staff_presence_days where school_id = $1 and user_id = $2 and on_date = $3::date`, [schoolId, userId, date])).rows[0] as DayRow | undefined) ?? null;
}
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);

// Is the person on approved leave on the date? (Their own row, or the office's: the leave table's own policy.)
async function onApprovedLeave(db: Sql, schoolId: string, userId: string, date: string): Promise<boolean> {
  return Boolean((await db.query(`select 1 from staff_leave where school_id = $1 and user_id = $2 and status = 'approved' and from_date <= $3::date and to_date >= $3::date limit 1`, [schoolId, userId, date])).rows[0]);
}

export type PresenceState = 'off' | 'needs_consent' | 'on_leave' | 'not_in' | 'in' | 'done';
export type TodayView = { state: PresenceState; date: string; status: PresenceStatus | null; firstInAt: string | null; lastOutAt: string | null; radiusM: number; workingDay: boolean; startTime: number };

// What the top bar shows for the person today. Opening the app marks nothing: this only reads.
export async function todayFor(db: Sql, actor: Actor, now: Date = new Date()): Promise<TodayView> {
  const cfg = await loadConfig(db, actor.schoolId);
  const tz = await schoolTimezone(db, actor.schoolId);
  const { date } = localParts(now, tz);
  const base = { date, status: null, firstInAt: null, lastOutAt: null, radiusM: cfg.radiusM, workingDay: true, startTime: 0 };
  if (!selfMarking(cfg) || !PRESENCE_ROLES.includes(actor.role)) return { ...base, state: 'off' };
  const rules = await dayRules(db, actor.schoolId);
  const calendar = await schoolCalendar(db, actor.schoolId);
  const common = { ...base, workingDay: isWorkingDay(calendar as Calendar, date), startTime: rules.startMin };
  const row = await dayRow(db, actor.schoolId, actor.userId, date);
  if (row && row.first_in_at) return { ...common, state: row.last_out_at ? 'done' : 'in', status: row.status, firstInAt: iso(row.first_in_at), lastOutAt: iso(row.last_out_at) };
  if (!(await hasConsent(db, actor.schoolId, actor.userId))) return { ...common, state: 'needs_consent' };
  if (row?.status === 'on_leave' || (await onApprovedLeave(db, actor.schoolId, actor.userId, date))) return { ...common, state: 'on_leave', status: 'on_leave' };
  return { ...common, state: 'not_in', status: row?.status ?? null };
}

export type Refused = 'office_recorded' | 'not_active' | 'not_staff' | 'no_consent' | 'on_leave' | 'already_in' | 'already_done' | 'not_in' | 'outside' | 'accuracy' | 'spoofed';
export type Marked =
  | { ok: true; status: PresenceStatus; at: string; distanceM: number; accuracyM: number; overridden: boolean }
  | { ok: false; reason: Refused; distanceM?: number; accuracyM?: number; radiusM?: number };

// The check both taps run: the school is live, the person is staff, has accepted the notice, and the reading is good
// (or the office has let them off the site for a stated window).
async function readingFor(db: Sql, actor: Actor, cfg: PresenceConfig, geo: Geo): Promise<{ verdict: Verdict; overriddenBy: string | null; passes: boolean }> {
  const verdict = judge(cfg.point!, cfg.radiusM, geo);
  // An override only lifts "outside" and "weak": a reading marked as spoofed is refused whatever the office said.
  const override = verdict.outcome === 'fail' && verdict.reason !== 'spoofed' ? await activeOverride(db, actor.schoolId, actor.userId) : null;
  const passed: Verdict = override ? { ...verdict, outcome: 'pass', reason: null } : verdict;
  return { verdict: passed, overriddenBy: override?.by ?? null, passes: passed.outcome === 'pass' };
}

async function refuse(db: Sql, actor: Actor, kind: Kind, verdict: Verdict, date: string, cfg: PresenceConfig): Promise<Marked> {
  const code = verdict.reason; // a fixed code: outside, accuracy or spoofed
  await recordEvent(db, actor, kind, verdict, date, null);
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'staff_presence.refused', targetType: 'staff_presence_events', targetId: actor.userId, beforeState: undefined, afterState: { kind, date, cause: code, distanceM: verdict.distanceM, accuracyM: verdict.accuracyM, inside: verdict.inside } });
  return { ok: false, reason: verdict.reason as Refused, distanceM: verdict.distanceM, accuracyM: verdict.accuracyM, radiusM: cfg.radiusM };
}

export async function checkIn(db: Sql, actor: Actor, geo: Geo, now: Date = new Date()): Promise<Marked> {
  const cfg = await loadConfig(db, actor.schoolId);
  if (!selfMarking(cfg)) return { ok: false, reason: 'not_active' };
  if (!PRESENCE_ROLES.includes(actor.role)) return { ok: false, reason: 'not_staff' };
  if (!(await hasConsent(db, actor.schoolId, actor.userId))) return { ok: false, reason: 'no_consent' };
  const tz = await schoolTimezone(db, actor.schoolId);
  const { date, minutes } = localParts(now, tz);
  // One person's day is taken one at a time, so two taps at once cannot both pass the look below.
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [`staff_presence:${actor.schoolId}:${actor.userId}:${date}`]);
  const row = await dayRow(db, actor.schoolId, actor.userId, date);
  if (row?.first_in_at) return { ok: false, reason: row.last_out_at ? 'already_done' : 'already_in' };
  if (row?.status === 'on_leave' || (await onApprovedLeave(db, actor.schoolId, actor.userId, date))) return { ok: false, reason: 'on_leave' };
  const read = await readingFor(db, actor, cfg, geo);
  if (!read.passes) return refuse(db, actor, 'in', read.verdict, date, cfg);
  const status = statusAt(minutes, await dayRules(db, actor.schoolId));
  // The office has already written today for this person (a correction): that stands, and nothing is marked over it.
  if (row) return { ok: false, reason: 'office_recorded' };
  await recordEvent(db, actor, 'in', read.verdict, date, read.overriddenBy);
  await db.query(`insert into staff_presence_days (school_id, user_id, on_date, status, first_in_at, source) values ($1, $2, $3::date, $4, $5::timestamptz, 'self')`, [actor.schoolId, actor.userId, date, status, now.toISOString()]);
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'staff_presence.checked_in', targetType: 'staff_presence_days', targetId: date, beforeState: undefined, afterState: { date, status, inside: read.verdict.inside, distanceM: read.verdict.distanceM, accuracyM: read.verdict.accuracyM, ...(read.overriddenBy ? { overriddenBy: read.overriddenBy } : {}) } });
  return { ok: true, status, at: now.toISOString(), distanceM: read.verdict.distanceM, accuracyM: read.verdict.accuracyM, overridden: read.overriddenBy !== null };
}

// The time of leaving, written on the person's own day. `kind`: the button ('out') or the sign-out ('logout').
async function writeOut(db: Sql, actor: Actor, kind: 'out' | 'logout', geo: Geo, now: Date): Promise<Marked> {
  const cfg = await loadConfig(db, actor.schoolId);
  if (!selfMarking(cfg)) return { ok: false, reason: 'not_active' };
  if (!PRESENCE_ROLES.includes(actor.role)) return { ok: false, reason: 'not_staff' };
  if (!(await hasConsent(db, actor.schoolId, actor.userId))) return { ok: false, reason: 'no_consent' };
  const tz = await schoolTimezone(db, actor.schoolId);
  const { date } = localParts(now, tz);
  await db.query(`select pg_advisory_xact_lock(hashtext($1))`, [`staff_presence:${actor.schoolId}:${actor.userId}:${date}`]);
  const row = await dayRow(db, actor.schoolId, actor.userId, date);
  if (!row?.first_in_at) return { ok: false, reason: 'not_in' };
  if (row.last_out_at) return { ok: false, reason: 'already_done' };
  const read = await readingFor(db, actor, cfg, geo);
  if (!read.passes) return refuse(db, actor, kind, read.verdict, date, cfg);
  await recordEvent(db, actor, kind, read.verdict, date, read.overriddenBy);
  // Only the person's own mark takes a check-out; the office's correction of the day is the office's to change.
  if (row.source === 'self') {
    await db.query(`update staff_presence_days set last_out_at = greatest($4::timestamptz, first_in_at) where school_id = $1 and user_id = $2 and on_date = $3::date and last_out_at is null`, [actor.schoolId, actor.userId, date, now.toISOString()]);
  }
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'staff_presence.checked_out', targetType: 'staff_presence_days', targetId: date, beforeState: undefined, afterState: { date, via: kind, inside: read.verdict.inside, distanceM: read.verdict.distanceM, accuracyM: read.verdict.accuracyM, ...(read.overriddenBy ? { overriddenBy: read.overriddenBy } : {}) } });
  return { ok: true, status: row.status, at: now.toISOString(), distanceM: read.verdict.distanceM, accuracyM: read.verdict.accuracyM, overridden: read.overriddenBy !== null };
}
export const checkOut = (db: Sql, actor: Actor, geo: Geo, now: Date = new Date()) => writeOut(db, actor, 'out', geo, now);

// ---- sign-in and sign-out (D) ---------------------------------------------------------------------

export type SignInVerdict = { allow: true } | { allow: false; code: 'location_needed' | 'outside_school' | 'location_weak' | 'location_unverified' };

// The login gate: only for a member of staff of a school that has staff presence on, its pinned point, and the gate
// switched on (it is off by default), who has accepted the notice. A Control session, a family sign-in or a person
// the office has let in off the site is never refused. A failed try is kept as an event (distance only).
export async function gateSignIn(db: Sql, actor: Actor, geo: Geo | null, now: Date = new Date()): Promise<SignInVerdict> {
  if (!PRESENCE_ROLES.includes(actor.role)) return { allow: true };
  const cfg = await loadConfig(db, actor.schoolId);
  if (!selfMarking(cfg) || !cfg.loginGate) return { allow: true };
  if (!(await hasConsent(db, actor.schoolId, actor.userId))) return { allow: true };
  const { date } = localParts(now, await schoolTimezone(db, actor.schoolId));
  if (!geo) {
    const lifted = await activeOverride(db, actor.schoolId, actor.userId);
    return lifted ? { allow: true } : { allow: false, code: 'location_needed' };
  }
  const read = await readingFor(db, actor, cfg, geo);
  await recordEvent(db, actor, 'login', read.verdict, date, read.overriddenBy);
  if (read.passes) return { allow: true };
  const code = read.verdict.reason; // a fixed code: outside, accuracy or spoofed
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'staff_presence.login_refused', targetType: 'staff_presence_events', targetId: actor.userId, beforeState: undefined, afterState: { date, cause: code, distanceM: read.verdict.distanceM, accuracyM: read.verdict.accuracyM } });
  return { allow: false, code: read.verdict.reason === 'outside' ? 'outside_school' : read.verdict.reason === 'accuracy' ? 'location_weak' : 'location_unverified' };
}

// Signing out is NEVER blocked. When the person is checked in and has not checked out, and the phone sent a reading,
// a good reading inside the radius counts as the check-out; anything else is kept as a failed event and counts as
// nothing. Always answers; never throws a refusal.
export async function noteSignOut(db: Sql, actor: Actor, geo: Geo | null, now: Date = new Date()): Promise<'checked_out' | 'not_counted' | 'nothing'> {
  if (!PRESENCE_ROLES.includes(actor.role) || !geo) return 'nothing';
  const cfg = await loadConfig(db, actor.schoolId);
  if (!selfMarking(cfg)) return 'nothing';
  const done = await writeOut(db, actor, 'logout', geo, now);
  return done.ok ? 'checked_out' : done.reason === 'outside' || done.reason === 'accuracy' || done.reason === 'spoofed' ? 'not_counted' : 'nothing';
}

// ---- the office corrects a day -----------------------------------------------------------------------

export type Corrected = { ok: true } | { ok: false; reason: 'not_allowed' | 'person' | 'date' | 'status' | 'reason' | 'not_active' | 'before_tracking' };
export async function correctDay(db: Sql, actor: Actor, input: { userId: string; date: string; status: string; reason: string }, today: string): Promise<Corrected> {
  if (!PRESENCE_OFFICE.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const cfg = await loadConfig(db, actor.schoolId);
  if (!presenceActive(cfg)) return { ok: false, reason: 'not_active' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(Date.parse(`${input.date}T00:00:00Z`)) || input.date > today || input.date < plusDays(today, -62)) return { ok: false, reason: 'date' };
  if (cfg.trackingFrom !== null && input.date < cfg.trackingFrom) return { ok: false, reason: 'before_tracking' };
  if (!['present', 'late', 'absent', 'on_leave'].includes(input.status)) return { ok: false, reason: 'status' };
  // A day marked in the register needs no words of its own; a correction of a check-in says why.
  const reason = oneLine(input.reason) || (cfg.mode === 'register' ? REGISTER_REASON : '');
  if (!reason || reason.length > REASON_MAX) return { ok: false, reason: 'reason' };
  const person = (await db.query(`select 1 from users where school_id = $1 and user_id = $2 and is_active and role::text = any($3::text[])`, [actor.schoolId, input.userId, [...PRESENCE_ROLES]])).rows[0];
  if (!person) return { ok: false, reason: 'person' };
  const before = await dayRow(db, actor.schoolId, input.userId, input.date);
  if (before) {
    await db.query(`update staff_presence_days set status = $4, source = 'office', reason = $5, corrected_by = $6 where school_id = $1 and user_id = $2 and on_date = $3::date`, [actor.schoolId, input.userId, input.date, input.status, reason, actor.userId]);
  } else {
    await db.query(`insert into staff_presence_days (school_id, user_id, on_date, status, source, reason, corrected_by) values ($1, $2, $3::date, $4, 'office', $5, $6)`, [actor.schoolId, input.userId, input.date, input.status, reason, actor.userId]);
  }
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'staff_presence.day_corrected', targetType: 'staff_presence_days', targetId: input.date, beforeState: before ? { status: before.status, source: before.source } : undefined, afterState: { userId: input.userId, date: input.date, status: input.status, reasonGiven: true } });
  return { ok: true };
}

// ---- what payroll and the screens read -----------------------------------------------------------------

export type PresenceDay = { date: string; status: PresenceStatus; firstInAt: string | null; lastOutAt: string | null; source: 'self' | 'office' | 'leave' | 'system' };

// One person's stored days of a month ('YYYY-MM'), in date order: staff_presence_days and nothing else. A working day
// with no row is a day the school did not track (before it was switched on) or one the nightly job has not closed yet.
export async function monthDays(db: Sql, schoolId: string, userId: string, month: string): Promise<PresenceDay[]> {
  const { from, to } = monthBounds(month);
  const { rows } = await db.query(
    `select on_date::text as date, status, first_in_at, last_out_at, source from staff_presence_days where school_id = $1 and user_id = $2 and on_date between $3::date and $4::date order by on_date`,
    [schoolId, userId, from, to]
  );
  return rows.map((r) => ({ date: r.date as string, status: r.status as PresenceStatus, firstInAt: iso(r.first_in_at), lastOutAt: iso(r.last_out_at), source: r.source as PresenceDay['source'] }));
}

export type CheckLine = { kind: Kind; at: string; outcome: 'pass' | 'fail'; inside: boolean; distanceM: number; accuracyM: number; reason: RefusalReason | null; overridden: boolean };
export type CalendarDay = {
  date: string; working: boolean; state: ShownState; leave: 'approved' | 'waiting' | null; firstInAt: string | null; lastOutAt: string | null;
  source: PresenceDay['source'] | null; checks: CheckLine[];
};
export type MyMonth = { month: string; today: string; radiusM: number; active: boolean; days: CalendarDay[]; leaveApplyHref: string };

// A person's own month, for My attendance: the stored days, each day's tries (inside or not, the distance, the
// source), and the person's own leave in the same view: approved leave is on leave, a waiting request is waiting.
export async function myMonth(db: Sql, actor: Actor, month: string, now: Date = new Date()): Promise<MyMonth> {
  const cfg = await loadConfig(db, actor.schoolId);
  const tz = await schoolTimezone(db, actor.schoolId);
  const { date: today, minutes } = localParts(now, tz);
  const { from, to } = monthBounds(month);
  const [rules, calendar, stored, events, leave] = await Promise.all([
    dayRules(db, actor.schoolId),
    schoolCalendar(db, actor.schoolId),
    monthDays(db, actor.schoolId, actor.userId, month),
    db.query(`select on_date::text as date, kind, at, outcome, inside, distance_m, accuracy_m, reason, overridden_by from staff_presence_events where school_id = $1 and user_id = $2 and on_date between $3::date and $4::date order by at`, [actor.schoolId, actor.userId, from, to]),
    db.query(`select from_date::text as from_date, to_date::text as to_date, status from staff_leave where school_id = $1 and user_id = $2 and status in ('approved', 'waiting') and from_date <= $4::date and to_date >= $3::date`, [actor.schoolId, actor.userId, from, to]),
  ]);
  const byDate = new Map(stored.map((d) => [d.date, d]));
  const checks = new Map<string, CheckLine[]>();
  for (const e of events.rows) {
    const list = checks.get(e.date as string) ?? [];
    list.push({ kind: e.kind, at: new Date(e.at as string).toISOString(), outcome: e.outcome, inside: Boolean(e.inside), distanceM: num(e.distance_m), accuracyM: num(e.accuracy_m), reason: e.reason ?? null, overridden: e.overridden_by !== null });
    checks.set(e.date as string, list);
  }
  const leaveOn = (date: string): 'approved' | 'waiting' | null => {
    const hits = (leave.rows as { from_date: string; to_date: string; status: 'approved' | 'waiting' }[]).filter((l) => l.from_date <= date && l.to_date >= date);
    return hits.some((l) => l.status === 'approved') ? 'approved' : hits.length > 0 ? 'waiting' : null;
  };
  const days = datesIn(from, to).map((date): CalendarDay => {
    const row = byDate.get(date) ?? null;
    const approved = leaveOn(date) === 'approved';
    return {
      date, working: isWorkingDay(calendar as Calendar, date),
      state: shownState({ date, row: row?.status ?? null, leave: approved, calendar: calendar as Calendar, trackingFrom: cfg.trackingFrom, today, minutes, rules }),
      leave: leaveOn(date), firstInAt: row?.firstInAt ?? null, lastOutAt: row?.lastOutAt ?? null, source: row?.source ?? null, checks: checks.get(date) ?? [],
    };
  });
  return { month, today, radiusM: cfg.radiusM, active: presenceActive(cfg), days, leaveApplyHref: '/api/app/staff/leave' };
}

// A person's month as the staff profile's Attendance tab says it: this month's stored days and their counts. Null
// while staff presence is off for the school (the tab then shows leave only, as before).
export type ProfilePresence = { month: string; present: number; late: number; absent: number; onLeave: number; days: PresenceDay[] };
export async function profilePresence(db: Sql, schoolId: string, userId: string, now: Date = new Date()): Promise<ProfilePresence | null> {
  const cfg = await loadConfig(db, schoolId);
  if (!presenceActive(cfg)) return null;
  const month = localParts(now, await schoolTimezone(db, schoolId)).date.slice(0, 7);
  const days = await monthDays(db, schoolId, userId, month);
  const n = (s: PresenceStatus) => days.filter((d) => d.status === s).length;
  return { month, present: n('present'), late: n('late'), absent: n('absent'), onLeave: n('on_leave'), days };
}

// ---- the office's register ---------------------------------------------------------------------------------

export type RegisterPerson = { userId: string; name: string; role: string; state: ShownState; leaveWaiting: boolean; firstInAt: string | null; lastOutAt: string | null; source: PresenceDay['source'] | null; consented: boolean };
export type TodayCounts = { present: number; late: number; absent: number; onLeave: number; notMarked: number; expected: number };

const staffOf = async (db: Sql, schoolId: string) =>
  (await db.query(`select user_id, display_name, role::text as role, created_at from users where school_id = $1 and is_active and role::text = any($2::text[]) order by display_name, user_id`, [schoolId, [...PRESENCE_ROLES]])).rows as { user_id: string; display_name: string; role: string; created_at: string }[];

// One day for everyone on the staff list. The same rules as the nightly close, so a number on the screen and the
// day written at night cannot disagree.
export async function registerOn(db: Sql, schoolId: string, date: string, now: Date = new Date()): Promise<{ date: string; people: RegisterPerson[]; counts: TodayCounts; active: boolean; working: boolean; trackingFrom: string | null }> {
  const cfg = await loadConfig(db, schoolId);
  const tz = await schoolTimezone(db, schoolId);
  const { date: today, minutes } = localParts(now, tz);
  const [rules, calendar, staff, rows, leave, consents, waiting] = await Promise.all([
    dayRules(db, schoolId),
    schoolCalendar(db, schoolId),
    staffOf(db, schoolId),
    db.query(`select user_id, status, first_in_at, last_out_at, source from staff_presence_days where school_id = $1 and on_date = $2::date`, [schoolId, date]),
    db.query(`select user_id from staff_leave where school_id = $1 and status = 'approved' and from_date <= $2::date and to_date >= $2::date`, [schoolId, date]),
    db.query(`select distinct on (user_id) user_id, granted, notice_version from staff_presence_consents where school_id = $1 order by user_id, created_at desc, consent_id`, [schoolId]),
    db.query(`select user_id from staff_leave where school_id = $1 and status = 'waiting' and from_date <= $2::date and to_date >= $2::date`, [schoolId, date]),
  ]);
  const byUser = new Map((rows.rows as { user_id: string; status: PresenceStatus; first_in_at: string | null; last_out_at: string | null; source: PresenceDay['source'] }[]).map((r) => [r.user_id, r]));
  const onLeave = new Set((leave.rows as { user_id: string }[]).map((r) => r.user_id));
  const waits = new Set((waiting.rows as { user_id: string }[]).map((r) => r.user_id));
  const consented = new Set((consents.rows as { user_id: string; granted: boolean; notice_version: number }[]).filter((c) => c.granted && num(c.notice_version) >= NOTICE_VERSION).map((c) => c.user_id));
  const counts: TodayCounts = { present: 0, late: 0, absent: 0, onLeave: 0, notMarked: 0, expected: 0 };
  const people = staff.map((u): RegisterPerson => {
    const row = byUser.get(u.user_id) ?? null;
    const joined = localParts(new Date(u.created_at), tz).date;
    const state = date < joined && !row ? 'not_tracked' : shownState({ date, row: row?.status ?? null, leave: onLeave.has(u.user_id), calendar: calendar as Calendar, trackingFrom: cfg.trackingFrom, today, minutes, rules });
    if (state === 'present') counts.present += 1;
    else if (state === 'late') counts.late += 1;
    else if (state === 'absent') counts.absent += 1;
    else if (state === 'on_leave') counts.onLeave += 1;
    else if (state === 'not_marked') counts.notMarked += 1;
    if (state !== 'not_working' && state !== 'not_tracked') counts.expected += 1;
    return { userId: u.user_id, name: u.display_name, role: u.role, state, leaveWaiting: waits.has(u.user_id), firstInAt: iso(row?.first_in_at), lastOutAt: iso(row?.last_out_at), source: row?.source ?? null, consented: consented.has(u.user_id) };
  });
  return { date, people, counts, active: presenceActive(cfg), working: isWorkingDay(calendar as Calendar, date), trackingFrom: cfg.trackingFrom };
}

// The month's register: each person, each day's state, and the month's counts of days.
// `closed`: for each date, why the school is closed that day (a weekday it does not work, or a holiday), or null.
export type MonthRegister = { month: string; dates: string[]; closed: ('weekend' | 'holiday' | null)[]; people: { userId: string; name: string; role: string; days: ShownState[]; present: number; late: number; absent: number; onLeave: number }[] };
export async function registerMonth(db: Sql, schoolId: string, month: string, now: Date = new Date()): Promise<MonthRegister> {
  const cfg = await loadConfig(db, schoolId);
  const tz = await schoolTimezone(db, schoolId);
  const { date: today, minutes } = localParts(now, tz);
  const { from, to } = monthBounds(month);
  const dates = datesIn(from, to);
  const [rules, calendar, staff, rows, leave] = await Promise.all([
    dayRules(db, schoolId),
    schoolCalendar(db, schoolId),
    staffOf(db, schoolId),
    db.query(`select user_id, on_date::text as date, status from staff_presence_days where school_id = $1 and on_date between $2::date and $3::date`, [schoolId, from, to]),
    db.query(`select user_id, from_date::text as from_date, to_date::text as to_date from staff_leave where school_id = $1 and status = 'approved' and from_date <= $3::date and to_date >= $2::date`, [schoolId, from, to]),
  ]);
  const stored = new Map((rows.rows as { user_id: string; date: string; status: PresenceStatus }[]).map((r) => [`${r.user_id}|${r.date}`, r.status]));
  const leaves = leave.rows as { user_id: string; from_date: string; to_date: string }[];
  const cal = calendar as Calendar;
  return {
    month, dates,
    closed: dates.map((d) => (cal.holidays.has(d) ? 'holiday' : !cal.weekdays.has(weekdayOf(d)) ? 'weekend' : null)),
    people: staff.map((u) => {
      const joined = localParts(new Date(u.created_at), tz).date;
      const days = dates.map((date): ShownState => {
        const row = stored.get(`${u.user_id}|${date}`) ?? null;
        if (!row && date < joined) return 'not_tracked';
        return shownState({ date, row, leave: leaves.some((l) => l.user_id === u.user_id && l.from_date <= date && l.to_date >= date), calendar: calendar as Calendar, trackingFrom: cfg.trackingFrom, today, minutes, rules });
      });
      const n = (s: ShownState) => days.filter((d) => d === s).length;
      return { userId: u.user_id, name: u.display_name, role: u.role, days, present: n('present'), late: n('late'), absent: n('absent'), onLeave: n('on_leave') };
    }),
  };
}

// The five numbers of the dashboard, for the school's today, from the same register.
export async function todayCounts(db: Sql, schoolId: string, now: Date = new Date()): Promise<{ active: boolean; working: boolean; counts: TodayCounts }> {
  const tz = await schoolTimezone(db, schoolId);
  const r = await registerOn(db, schoolId, localParts(now, tz).date, now);
  return { active: r.active, working: r.working, counts: r.counts };
}

// ---- the nightly close of the day --------------------------------------------------------------------------------

export type Closed = { days: number; absent: number; onLeave: number };
// Writes, for each working day not yet closed (at most the last 7, never before tracking began), an absent row for
// each active member of staff with no mark and no approved leave, and an on_leave row for approved leave. A day the
// school does not work is skipped whole. Rows that exist are never changed, so a second run changes nothing.
export async function closeDays(db: Sql, schoolId: string, now: Date = new Date()): Promise<Closed> {
  const cfg = await loadConfig(db, schoolId);
  const out: Closed = { days: 0, absent: 0, onLeave: 0 };
  if (!presenceActive(cfg) || cfg.trackingFrom === null) return out;
  const tz = await schoolTimezone(db, schoolId);
  const { date: today } = localParts(now, tz);
  const last = plusDays(today, -1);
  const earliest = [cfg.trackingFrom, plusDays(today, -7), cfg.closedThrough ? plusDays(cfg.closedThrough, 1) : cfg.trackingFrom].reduce((a, b) => (a > b ? a : b));
  if (earliest > last) return out;
  const calendar = await schoolCalendar(db, schoolId);
  const staff = await staffOf(db, schoolId);
  for (const date of datesIn(earliest, last)) {
    if (!isWorkingDay(calendar as Calendar, date)) continue;
    const have = new Set((await db.query(`select user_id from staff_presence_days where school_id = $1 and on_date = $2::date`, [schoolId, date])).rows.map((r) => r.user_id as string));
    const away = new Set((await db.query(`select user_id from staff_leave where school_id = $1 and status = 'approved' and from_date <= $2::date and to_date >= $2::date`, [schoolId, date])).rows.map((r) => r.user_id as string));
    const ids: string[] = [];
    const statuses: string[] = [];
    for (const u of staff) {
      if (have.has(u.user_id) || localParts(new Date(u.created_at), tz).date > date) continue;
      // The register: a day the office has not marked stays not marked (never absent, so no pay is cut for it).
      if (!away.has(u.user_id) && cfg.mode === 'register') continue;
      ids.push(u.user_id);
      statuses.push(away.has(u.user_id) ? 'on_leave' : 'absent');
    }
    if (ids.length > 0) {
      await db.query(
        `insert into staff_presence_days (school_id, user_id, on_date, status, source)
         select $1, x.user_id, $2::date, x.status, case when x.status = 'on_leave' then 'leave' else 'system' end
           from unnest($3::uuid[], $4::text[]) as x(user_id, status)
         on conflict (school_id, user_id, on_date) do nothing`,
        [schoolId, date, ids, statuses]
      );
    }
    const absent = statuses.filter((s) => s === 'absent').length;
    out.days += 1;
    out.absent += absent;
    out.onLeave += statuses.length - absent;
    await writeAuditLog(db, { schoolId, actorUserId: null, actorRole: null, eventAction: 'staff_presence.day_closed', targetType: 'staff_presence_days', targetId: date, beforeState: undefined, afterState: { date, absent, onLeave: statuses.length - absent, by: 'staff_presence.close_day' } });
  }
  await db.query(`update staff_presence_config set closed_through = $2::date, updated_at = now() where school_id = $1`, [schoolId, last]);
  return out;
}
