import { ATTENDANCE_WEEKS, MIN_ATTENDANCE_WEEKS, MIN_FULL_YEARS, type DataWindow, type Line, type TwinResult } from './rules';

// The three what-ifs, as pure functions of what the school's own records say (C571). Each returns a range (low,
// high), what it is based on, and the assumptions it rests on (at least three, every one shown on the screen). With
// too little history it returns `notEnoughData` and no figure: nothing is ever made up.

const one = (n: number) => Math.round(n * 10) / 10;
const pct = (fraction: number) => String(one(fraction * 100));
const inr = (minor: number) => `₹${Math.round(minor / 100).toLocaleString('en-IN')}`;
const noRange = (kind: TwinResult['kind'], unit: TwinResult['unit'], window: DataWindow, reason: Line, assumptions: Line[], basis: Line): TwinResult =>
  ({ kind, low: null, high: null, unit, basis, assumptions, notEnoughData: reason, detail: {}, window });

// ---- 1. Fee change ----------------------------------------------------------------------------------------------

export type FeeHistory = {
  // What was billed, and what was collected (paid in full), in the last complete session, for the fee asked about.
  billedMinor: number;
  collectedMinor: number;
  // Each complete session of the school: the roll on its first day and the students whose left_on falls inside it.
  years: { label: string; openingRoll: number; leavers: number }[];
  // Students on the roll now (the families the range is counted on).
  currentRoll: number;
  // The session the billed figure is from.
  billedSession: string | null;
  window: DataWindow;
};

export function feeChange(input: { percent: number; ownLeavingPercent?: number }, history: FeeHistory): TwinResult {
  const years = history.years.filter((y) => y.openingRoll > 0);
  const own = input.ownLeavingPercent;
  const session = history.billedSession ?? '';
  const basis: Line = own !== undefined
    ? { key: 'twin.fee.basis.own', params: { percent: String(one(own)) } }
    : { key: 'twin.fee.basis.history', params: { years: years.length, billed: inr(history.billedMinor), session } };
  const base: Line[] = [
    { key: 'twin.fee.a.billed', params: { billed: inr(history.billedMinor), session } },
    { key: 'twin.fee.a.same' },
    { key: 'twin.fee.a.collected', params: { collected: inr(history.collectedMinor), billed: inr(history.billedMinor) } },
    { key: 'twin.fee.a.noNew' },
  ];
  if (history.billedMinor <= 0) return noRange('fee_change', 'minor', history.window, { key: 'twin.nodata.noBilling' }, base, basis);

  let lowRate: number;
  let highRate: number;
  let leaving: Line;
  if (own !== undefined) {
    lowRate = highRate = own / 100;
    leaving = { key: 'twin.fee.a.own', params: { percent: String(one(own)) } };
  } else if (years.length < MIN_FULL_YEARS) {
    return noRange('fee_change', 'minor', history.window, { key: 'twin.nodata.feeYears', params: { have: years.length, need: MIN_FULL_YEARS } }, base, basis);
  } else {
    const rates = years.map((y) => y.leavers / y.openingRoll);
    lowRate = Math.min(...rates);
    highRate = Math.max(...rates);
    leaving = { key: 'twin.fee.a.history', params: { low: pct(lowRate), high: pct(highRate), years: years.length } };
  }
  const factor = 1 + input.percent / 100;
  const assumptions: Line[] = [leaving, ...base];
  if (own === undefined) assumptions.push({ key: 'twin.fee.a.zeroLeavers' });
  return {
    kind: 'fee_change',
    low: Math.round(history.billedMinor * factor * (1 - highRate)),
    high: Math.round(history.billedMinor * factor * (1 - lowRate)),
    unit: 'minor',
    basis,
    assumptions,
    ...(own !== undefined ? { yourAssumption: true } : {}),
    detail: {
      billedMinor: history.billedMinor,
      leavingLowPercent: one(lowRate * 100),
      leavingHighPercent: one(highRate * 100),
      leaversLow: Math.round(history.currentRoll * lowRate),
      leaversHigh: Math.round(history.currentRoll * highRate),
      currentRoll: history.currentRoll,
      changePercent: input.percent,
    },
    window: history.window,
  };
}

// ---- 2. Hiring --------------------------------------------------------------------------------------------------

export type HiringHistory = {
  // One row for each (class, subject) load in scope: who takes it and how many periods a week.
  loads: { teacherUserId: string; periodsPerWeek: number }[];
  // Teachers who have marked times they cannot teach (timetable_unavailable): counted, never modelled.
  unavailableTeachers: number;
  // Teachers on record with no load in scope: not counted among those who share the periods.
  teachersWithoutLoad: number;
  window: DataWindow;
};

export function hiring(input: { teachers: number }, history: HiringHistory): TwinResult {
  const perTeacher = new Map<string, number>();
  for (const l of history.loads) perTeacher.set(l.teacherUserId, (perTeacher.get(l.teacherUserId) ?? 0) + l.periodsPerWeek);
  const basis: Line = { key: 'twin.hire.basis', params: { teachers: perTeacher.size, periods: history.loads.reduce((s, l) => s + l.periodsPerWeek, 0) } };
  const base: Line[] = [
    { key: 'twin.hire.a.proportion', params: { new: input.teachers } },
    { key: 'twin.hire.a.leave', params: { unavailable: history.unavailableTeachers } },
    { key: 'twin.hire.a.loadsOnly', params: { idle: history.teachersWithoutLoad } },
    { key: 'twin.hire.a.nothingElse' },
  ];
  if (perTeacher.size === 0) return noRange('hiring', 'periods_per_week', history.window, { key: 'twin.nodata.noLoads' }, base, basis);
  const loads = [...perTeacher.values()];
  const now = { low: Math.min(...loads), high: Math.max(...loads) };
  const total = loads.reduce((s, n) => s + n, 0);
  const keep = perTeacher.size / (perTeacher.size + input.teachers);
  return {
    kind: 'hiring',
    low: one(now.low * keep),
    high: one(now.high * keep),
    unit: 'periods_per_week',
    basis,
    assumptions: base,
    detail: { nowLow: now.low, nowHigh: now.high, nowAverage: one(total / perTeacher.size), afterAverage: one(total / (perTeacher.size + input.teachers)), teachers: perTeacher.size, newTeachers: input.teachers },
    window: history.window,
  };
}

// ---- 3. Attendance target ---------------------------------------------------------------------------------------

export type AttendanceHistory = {
  // The last complete weeks, oldest first: student-days marked and those present or late.
  weeks: { weekStart: string; marked: number; attended: number }[];
  window: DataWindow;
};

export function attendanceTarget(input: { targetPercent: number }, history: AttendanceHistory): TwinResult {
  const weeks = history.weeks.filter((w) => w.marked > 0);
  const basis: Line = { key: 'twin.att.basis', params: { weeks: weeks.length, of: ATTENDANCE_WEEKS } };
  const base: Line[] = [
    { key: 'twin.att.a.late' },
    { key: 'twin.att.a.average' },
    { key: 'twin.att.a.noForecast' },
    { key: 'twin.att.a.unmarked' },
  ];
  if (weeks.length < MIN_ATTENDANCE_WEEKS) return noRange('attendance_target', 'present_days_per_week', history.window, { key: 'twin.nodata.attWeeks', params: { have: weeks.length, need: MIN_ATTENDANCE_WEEKS } }, base, basis);
  const rates = weeks.map((w) => w.attended / w.marked);
  const lowRate = Math.min(...rates);
  const highRate = Math.max(...rates);
  const perWeek = weeks.reduce((s, w) => s + w.marked, 0) / weeks.length;
  const needed = (rate: number) => Math.max(0, Math.round((input.targetPercent / 100 - rate) * perWeek));
  return {
    kind: 'attendance_target',
    low: needed(highRate),
    high: needed(lowRate),
    unit: 'present_days_per_week',
    basis,
    assumptions: base,
    detail: { rateLowPercent: one(lowRate * 100), rateHighPercent: one(highRate * 100), targetPercent: input.targetPercent, markedPerWeek: Math.round(perWeek), weeks: weeks.length },
    window: history.window,
  };
}
