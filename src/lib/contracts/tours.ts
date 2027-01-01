import type { SchoolRole } from './modules';

// First-visit tours (docs/19 rule 8, C138): the first time a person opens a
// screen, up to three short steps say what it is for and where the main
// things are. Skippable at any step, and shown once: "seen" is remembered
// on the person's own account (users.tours_seen), not in the browser, so on
// a shared office computer one person's tours are never another's, and a
// person is not shown them again on their phone.
//
// A tour's words live in the message files (`tour.<id>.<n>.title` and
// `.text`), in English and Hindi. A step may point at a part of the page
// (a ModulePage slot), which is outlined while the step is shown.

export const TOUR_MAX_STEPS = 3;

export type TourSlot = 'primary' | 'more' | 'search' | 'filters' | 'body' | 'tools';
export type TourDefinition = { steps: readonly { slot?: TourSlot }[] };

export const TOURS = {
  'my-day-teacher': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'tools' }] },
  'my-day-office': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'tools' }] },
  'my-day-principal': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  'my-day': { steps: [{ slot: 'body' }, { slot: 'tools' }] },
  students: { steps: [{ slot: 'search' }, { slot: 'primary' }, { slot: 'body' }] },
  'student-profile': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'primary' }] },
  'id-card': { steps: [{ slot: 'primary' }, { slot: 'body' }] },
  attendance: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  'taught-today': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  'today-class': { steps: [{ slot: 'body' }] },
  'class-consent': { steps: [{ slot: 'body' }] },
  timetable: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  academics: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  pulse: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  communication: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  parents: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  ptm: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  events: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  complaints: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  'parent-ai': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  homework: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  recovery: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  'check-copies': { steps: [{ slot: 'body' }] },
  improvement: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  copilot: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  ask: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  summary: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  fees: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  compliance: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  staff: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  settings: { steps: [{ slot: 'body' }, {}] },
  help: { steps: [{ slot: 'body' }, {}] },
  tickets: { steps: [{ slot: 'primary' }, { slot: 'body' }, { slot: 'body' }] },
  // --- P5 (docs/26): one block a slice. A slice's lines go between its own two marker lines, nowhere else. ---
  // p5-8a begin
  // p5-8a end
  // p5-8b begin
  // C572: staff presence, the office's register and a person's own month.
  'staff-presence': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  'my-attendance': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  // p5-8b end
  // c573 begin
  payroll: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  payslip: { steps: [{ slot: 'body' }] },
  // c573 end
  // p5-8c begin
  proxy: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  'proxy-covers': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  // p5-8c end
  // p5-8d begin
  dashboard: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'more' }] },
  // p5-8d end
  // p5-8e begin
  // p5-8e end
  // p5-8f begin
  // p5-8f end
  // p5-8g begin
  // p5-8g end
  // p5-8h begin
  reports: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p5-8h end
  'growth-so-far': { steps: [{ slot: 'body' }, { slot: 'body' }] }, // Growth so far (C664)
  // p5-8i begin
  'school-auditor': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // w16-a3 begin
  'ai-tutors': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  // w16-a3 end
  // p5-8i end
  // c571-twin begin
  twin: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // c571-twin end
  // p5-8j begin
  'early-warning': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p5-8j end
  // c574 begin
  career: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // c574 end
  // c210-rls begin
  // c210-rls end
  // c210-leave begin
  // c210-leave end
  // c210-jobs begin
  // c210-jobs end
  // c210-ui begin
  // c210-ui end
  // p6-9a begin
  'grading-scheme': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p6-9a end
  // p6-9b begin
  exams: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  'marks-entry': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  'class-result': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  // am-6: a paper's class view from approved answer sheets (C352)
  'paper-insights': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  // p6-9b end
  // p6-9c begin
  'report-cards': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p6-9c end
  // p6-9d begin
  'curriculum-gap': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p6-9d end
  // p6-9e begin
  'learning-genome': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p6-9e end
  // p6-9f begin
  // p6-9f end
  // c212-pricing begin
  // c212-pricing end
  // p7-10a begin
  admissions: { steps: [{ slot: 'primary' }, { slot: 'body' }, { slot: 'body' }] },
  // p7-10a end
  // p7-10b begin
  'data-check': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p7-10b end
  // p7-10c begin
  'fees-rte': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p7-10c end
  // p7-10d begin
  'compliance-desk': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  'compliance-disclosure': { steps: [{ slot: 'primary' }] },
  // p7-10d end
  // p7-10e begin
  certificates: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // p7-10e end
  // p7-10f begin
  'timetable-generator': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // Who teaches what, in the Timetable module (C243).
  'timetable-teachers': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  // p7-10f end
  // p7-10g begin
  setup: { steps: [{ slot: 'body' }, { slot: 'body' }] },
  'setup-sessions': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  'setup-subjects': { steps: [{ slot: 'body' }, { slot: 'body' }] },
  // p7-10g end
  // c224 begin
  // c224 end
  // c225 begin
  // c225 end
  // c226 begin
  // c226 end
  // c570 begin
  automation: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // c570 end
  // c235d begin
  // A member of staff's profile (C235-D): what the record holds, and the papers on it.
  'staff-profile': { steps: [{ slot: 'body' }, { slot: 'primary' }] },
  // c235d end
  // am-3 begin
  // AI answer-sheet marking (C347): a paper's four steps, one script beside its pages, a class's exam numbers (C348).
  marking: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  'marking-review': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  'exam-numbers': { steps: [{ slot: 'body' }] },
  // am-3 end
  // aj-3 begin
  'marking-scan': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // aj-3 end
  // aj-5 begin
  'progress-report': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // aj-5 end
  // w21-m4 begin
  // A class's Holistic Progress Cards (W21-M4): the words, the preview, the publish.
  hpc: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // w21-m4 end
  // w21-m2 begin
  // Promotion to the next session (W21-M2): where each class goes, the exceptions, one press and 24 hours to undo.
  promotion: { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // w21-m2 end
  // w21-m5 begin
  // A page of the paper register read into the import (W21-M5): the photo, the marked fields, check then import.
  'read-register': { steps: [{ slot: 'body' }, { slot: 'body' }, { slot: 'body' }] },
  // w21-m5 end
} as const satisfies Record<string, TourDefinition>;

export type TourId = keyof typeof TOURS;
export const TOUR_IDS = Object.keys(TOURS) as TourId[];

export function isTourId(v: unknown): v is TourId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(TOURS, v);
}

// My Day's tour is the role's own: a teacher, the office and the principal
// are shown what their day is made of.
export function myDayTour(role: SchoolRole): TourId {
  return role === 'teacher' ? 'my-day-teacher' : role === 'school_admin' ? 'my-day-office' : role === 'principal' ? 'my-day-principal' : 'my-day';
}

// What is remembered, as a cookie value tied to the person (the same shape
// as the language cookie): "<user id>.<tour>,<tour>". A cookie written for
// anyone else is ignored.
export const TOURS_COOKIE = 'nca_tours';
export const TOURS_COOKIE_MAX_AGE = 60 * 60 * 12;

export function toursCookieValue(userId: string, seen: readonly string[]): string {
  return `${userId}.${seen.filter(isTourId).join(',')}`;
}

export function readToursCookie(value: string | undefined, userId: string): TourId[] | null {
  if (!value || !userId) return null;
  const at = value.indexOf('.');
  if (at < 0 || value.slice(0, at) !== userId) return null;
  return value
    .slice(at + 1)
    .split(',')
    .filter(isTourId);
}
