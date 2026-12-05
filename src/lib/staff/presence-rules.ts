// Staff presence (C572): the rules, with no database and no session, so the server and the screens read the same
// numbers. The server is the only judge of a reading: nothing here trusts a "I am inside" from a phone.

// Who checks in: everyone on the school's own staff list who may ask for leave. Who looks after it: the office.
export const PRESENCE_ROLES: readonly string[] = ['principal', 'school_admin', 'teacher', 'accountant', 'academic_coordinator'];
export const PRESENCE_OFFICE: readonly string[] = ['principal', 'school_admin'];
export const PRESENCE_JOB = 'staff_presence.close_day';

// The notice a person accepts before the first check-in. Raise it when its words change: everyone is asked again.
export const NOTICE_VERSION = 1;

export const RADIUS_DEFAULT = 100;
export const RADIUS_MIN = 20;
export const RADIUS_MAX = 1000;
// A reading less exact than this is refused (or the radius, when that is smaller): a wide circle of doubt is no proof.
export const ACCURACY_MAX_M = 50;
export const accuracyLimit = (radiusM: number) => Math.min(ACCURACY_MAX_M, radiusM);

// How long the office may let a person sign in or check in off the site, in minutes.
export const OVERRIDE_MIN = 5;
export const OVERRIDE_MAX = 72 * 60;
export const REASON_MAX = 300;

export type Geo = { lat: number; lng: number; accuracyM: number; spoofed: boolean };

// What a phone sends at the tap: its coordinates ONCE, its accuracy, and the hint that a spoofed-location app is on
// (a browser cannot see that; it is only ever a hint). Anything else is refused as not sent properly.
export function parseGeo(v: unknown): Geo | null {
  if (typeof v !== 'object' || v === null) return null;
  const g = v as Record<string, unknown>;
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const lat = num(g.lat);
  const lng = num(g.lng);
  const acc = num(g.accuracyM);
  if (lat === null || lng === null || acc === null || lat < -90 || lat > 90 || lng < -180 || lng > 180 || acc < 0 || acc > 1_000_000) return null;
  if (g.spoofed !== undefined && typeof g.spoofed !== 'boolean') return null;
  return { lat, lng, accuracyM: Math.round(acc), spoofed: g.spoofed === true };
}

const EARTH_M = 6_371_008.8;
const rad = (d: number) => (d * Math.PI) / 180;
// The great-circle distance between two points, in whole metres (haversine).
export function distanceMetres(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h))));
}

export type RefusalReason = 'outside' | 'accuracy' | 'spoofed';
export type Verdict = { outcome: 'pass' | 'fail'; inside: boolean; distanceM: number; accuracyM: number; reason: RefusalReason | null };

// The one check: a reading marked as spoofed is refused, then one too inexact, then one outside the radius.
// `inside` is the plain fact of the distance; whether the try passes also needs the reading to be trustworthy.
export function judge(point: { lat: number; lng: number }, radiusM: number, geo: Geo): Verdict {
  const distanceM = distanceMetres(point, geo);
  const inside = distanceM <= radiusM;
  const reason: RefusalReason | null = geo.spoofed ? 'spoofed' : geo.accuracyM > accuracyLimit(radiusM) ? 'accuracy' : inside ? null : 'outside';
  return { outcome: reason ? 'fail' : 'pass', inside, distanceM, accuracyM: geo.accuracyM, reason };
}

// ---- the school's day -----------------------------------------------------------

const HM = /^([01]\d|2[0-3]):([0-5]\d)$/;
export const minutesOfHm = (hm: string): number | null => {
  const m = HM.exec(hm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

export type DayRules = { startMin: number; lateAfterMin: number; absentAfterMin: number };
export const DAY_RULES_DEFAULT: DayRules = { startMin: 8 * 60, lateAfterMin: 0, absentAfterMin: 120 };

// The date and the minutes since midnight at an instant, in the school's own time zone (schools.timezone).
export function localParts(at: Date, timeZone: string): { date: string; minutes: number } {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

// A check-in after the start time and its grace is late; at or before it, present.
export const statusAt = (minutes: number, r: DayRules): 'present' | 'late' => (minutes > r.startMin + r.lateAfterMin ? 'late' : 'present');
// From this minute on, a person with no mark and no leave is shown as absent for the day (it is written at night).
export const absentFrom = (r: DayRules) => r.startMin + r.absentAfterMin;

const DAY_MS = 86_400_000;
export const plusDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
export const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay(); // 0 Sunday

export const isMonth = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
// The first and the last day of 'YYYY-MM'.
export function monthBounds(month: string): { from: string; to: string } {
  const from = `${month}-01`;
  const next = new Date(Date.parse(`${from}T00:00:00Z`));
  next.setUTCMonth(next.getUTCMonth() + 1);
  return { from, to: plusDays(next.toISOString().slice(0, 10), -1) };
}
export function datesIn(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = plusDays(d, 1)) out.push(d);
  return out;
}

export type PresenceStatus = 'present' | 'late' | 'absent' | 'on_leave';
// What a person is shown for a day: a stored status, or one worked out while the day is still open.
export type ShownState = PresenceStatus | 'not_marked' | 'not_working' | 'not_tracked';

// The working calendar the school already keeps (its working days and holidays): a day it is closed is never marked.
export type Calendar = { weekdays: ReadonlySet<number>; holidays: ReadonlySet<string> };
export const isWorkingDay = (c: Calendar, date: string) => c.weekdays.has(weekdayOf(date)) && !c.holidays.has(date);

// The state of one day for one person. `row`: the stored status, if any. `leave`: approved leave covers the day.
// `now`: India's (the school's) today and the minutes so far. A day before tracking began is not tracked.
export function shownState(args: { date: string; row: PresenceStatus | null; leave: boolean; calendar: Calendar; trackingFrom: string | null; today: string; minutes: number; rules: DayRules }): ShownState {
  const { date, row, leave, calendar, trackingFrom, today, minutes, rules } = args;
  if (row) return row;
  if (trackingFrom === null || date < trackingFrom) return 'not_tracked';
  if (!isWorkingDay(calendar, date)) return 'not_working';
  if (leave) return 'on_leave';
  if (date > today) return 'not_marked';
  if (date < today) return 'absent';
  return minutes >= absentFrom(rules) ? 'absent' : 'not_marked';
}
