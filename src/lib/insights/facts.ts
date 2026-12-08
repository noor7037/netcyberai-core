import { PRESENT_RATE_RULE_VERSION, classesOnDay, dayTotals, marksByDay, marksTotal, presentRate, type ClassDay } from '@/lib/attendance/day';
import { classOrderSql } from '@/lib/classes/class-order';
import { classLabel } from '@/lib/frameworks/class-label';
import { listNotices } from '@/lib/communication/notices';
import { complaintsShown } from '@/lib/complaints/complaints';
import { SCHOOL_ROLES, type SchoolRole } from '@/lib/contracts/modules';
import type { TicketShow } from '@/lib/contracts/tickets';
import { listEvents } from '@/lib/events/events';
import { loadFeesSummary } from '@/lib/fees/overdue';
import { collectedBetween, collectedByDay, type CollectedDay } from '@/lib/fees/payments';
import { promisesDue } from '@/lib/fees/recovery';
import { coverageTable, type CoverageRow } from '@/lib/academics/coverage';
import { CONVERSION_HREF, FUNNEL, conversion } from '@/lib/admissions/conversion';
import { countAssignmentsIn } from '@/lib/homework/homework';
import { listAnswers } from '@/lib/parent-ai/answers';
import { waitingReports } from '@/lib/payments/upi';
import { presenceEnabled, todayCounts } from '@/lib/staff/presence';
import { PROXY_ARRANGERS, needsCover, periodsToCover } from '@/lib/proxy/proxy';
import { listPtms } from '@/lib/ptm/ptm';
import { sentTotals } from '@/lib/pulse/drafts';
import { listFollowups } from '@/lib/pulse/followups';
import { leaveWaiting, onLeave } from '@/lib/staff/leave';
import { TICKET_ROWS_MAX, listTickets } from '@/lib/support/tickets';
import { schoolSpend } from '@/lib/whatsapp/cost';
import { MESSAGE_STATES, countMessages, messagesInAll } from '@/lib/whatsapp/delivery';
import { datesIn, screenFor } from './screens';
import type { FactContext, FactDefinition, FactId, FactNumbers, FactPart, FactPoint, InsightsSql } from './types';

// The school facts themselves (docs/26 slice 8d, C203). Read types.ts first.
//
// One rule, one place (docs/26 §3 rule 2): a fact does not write a second
// definition of anything a screen already computes. It calls that screen's
// own function (the fee summary, the month's spend, the lists the screens
// show) and counts what comes back, so the number IS the rows of the screen
// it opens. Where a screen had no list of the rows (which classes are
// marked, which fee entries are overdue), the list was added to the
// module's own library and its screen, and the fact counts that list.
// Where a list can be long (receipts, homework, WhatsApp and Daily Pulse
// messages of a month), the module's library has the total beside the
// list, built from the same query, so a busy school's number is never cut
// short at the list's row limit; the screen says when its rows are. The
// short lists (notices waiting, events coming, draft answers, open tickets,
// promises, open complaints, meetings coming, leave requests waiting) are
// counted as listed: above their own limit the number is the rows on that
// screen.
//
// A fact has an address (`href`) only when that screen lists exactly its
// rows for that address. NO_LIST_YET names the facts whose screen has no
// such list yet (none today): such a fact is counted and shown, without a
// link.
//
// Every query names the school (`ctx.schoolId`): row level security narrows
// a school session further (a role, a teacher's own classes), but a fact
// never relies on it to choose the school, so the same call from a job or a
// check that runs as the platform role still counts one school's rows.
//
// The roles of each fact are the roles its tables' row level security lets
// read (supabase/migrations), narrowed to the roles the module is for
// (contracts/modules.ts). Who may read what, table by table:
//   fees_ledger, payments, receipts, fee_followups, payment_reports   principal, school admin, accountant
//   homework, homework_targets, homework_status, pulse_followups      principal, school admin, coordinator, teacher (own classes)
//   complaints, class_notices, ptm_*, school_events, parent_ai_answers  principal, school admin, teacher (own)
//   staff_leave                                                        principal, school admin (anyone else: their own request, no one else's)
//   substitutions, teachers_away_on()                                  principal, school admin, coordinator (a teacher: their own covers,
//                                                                      and never who is away)
//   students waiting for consent                                       principal, school admin, teacher (own classes)
//   support_tickets                                                    the office all, anyone else their own
//   attendance, pulse_messages, communication_log, schools            no role policy: every role of the school (a
//     teacher: own classes). For these the roles below are the only thing that keeps the fact from a role it is not
//     for: loadFact (load.ts) refuses such a role before any query runs. test/insights/access.test.ts names each
//     such pair; a restrictive role policy on each of these tables (a migration) is what would close them in the
//     database itself.

const OFFICE: readonly SchoolRole[] = ['principal', 'school_admin'];
const TEACHING: readonly SchoolRole[] = ['principal', 'school_admin', 'academic_coordinator', 'teacher'];
const ENGAGEMENT: readonly SchoolRole[] = ['principal', 'school_admin', 'teacher'];
const FINANCE: readonly SchoolRole[] = ['principal', 'school_admin', 'accountant'];
// The people who arrange cover: Proxy Auto's own list (src/lib/proxy/rules.ts), not a copy of it. If the roles
// that arrange cover change there, the screen, its route and this number change together.
const ARRANGERS = PROXY_ARRANGERS as readonly SchoolRole[];

const n = (v: unknown) => Number(v ?? 0);
const NOT_SET_UP: FactNumbers = { state: 'not_set_up', value: null };

// ---- Shared reads: each runs once for a load ---------------------------------

// Today's classes, each with its marks: read once, for the day's totals and for the chart of each class.
const classesToday = (db: InsightsSql, ctx: FactContext) => ctx.once('attendance.classes', () => classesOnDay(db, ctx.schoolId, ctx.today));
const attendanceToday = (db: InsightsSql, ctx: FactContext) => ctx.once('attendance.day', async () => dayTotals(await classesToday(db, ctx)));
// The Syllabus screen's coverage table and the Admissions screen's conversion, each read once for the tile and its chart.
const coverage = (db: InsightsSql, ctx: FactContext) => ctx.once('syllabus.coverage', () => coverageTable(db as never, ctx.schoolId, ctx.role, ctx.today));
const admissions = (db: InsightsSql, ctx: FactContext) => ctx.once('admissions.conversion', () => conversion(db as never, ctx.schoolId, ctx.today));
const studentCounts = (db: InsightsSql, ctx: FactContext) =>
  ctx.once('students', async () => {
    const r = (await db.query(`select count(*) filter (where status = 'active') as active, count(*) filter (where status = 'pending_consent') as pending, count(*) as records from students where school_id = $1`, [ctx.schoolId])).rows[0];
    return { active: n(r?.active), pending: n(r?.pending), records: n(r?.records) };
  });
const feeSummary = (db: InsightsSql, ctx: FactContext) =>
  ctx.once('fees.summary', async () => ({ ...(await loadFeesSummary(db, ctx.schoolId)), raised: (await db.query(`select exists (select 1 from fees_ledger where school_id = $1) as any`, [ctx.schoolId])).rows[0]?.any === true }));
const pulseSent = (db: InsightsSql, ctx: FactContext) => ctx.once('pulse.sent', () => sentTotals(db as never, ctx.schoolId, ctx.range.from, ctx.range.to));
const homework = (db: InsightsSql, ctx: FactContext) => ctx.once('homework', () => countAssignmentsIn(db as never, ctx.schoolId, ctx.range.from, ctx.range.to));
const messageCounts = (db: InsightsSql, ctx: FactContext) => ctx.once('messages', () => countMessages(db as never, ctx.schoolId, ctx.range));
// The open complaints, read once: the rows /app/complaints?show=open lists, and (those past their due time) the
// rows of ?show=overdue. complaintsShown reads and marks nothing: the Complaints screen's own list marks every
// complaint as seen when the principal opens it, and a number on a dashboard must not do that.
const complaintCounts = (db: InsightsSql, ctx: FactContext) =>
  ctx.once('complaints', async () => {
    const open = await complaintsShown(db as never, ctx.schoolId, 'open');
    return { open: open.length, overdue: open.filter((c) => c.overdue).length };
  });
// The tickets of one of the two lists the Raise Ticket screen opens on (/app/help/ticket?show=…), this school's.
const tickets = (db: InsightsSql, ctx: FactContext, show: TicketShow) =>
  ctx.once(`tickets.${show}`, async () => {
    const listed = await listTickets(db as never, { schoolId: ctx.schoolId, show, limit: TICKET_ROWS_MAX });
    if (!listed.ok) throw new Error('tickets could not be listed');
    return listed.value;
  });

// Facts whose screen cannot yet list exactly their rows, so they carry no address. None today: complaints and
// meetings have their lists (/app/complaints?show=open | overdue, /app/ptm?show=coming), and Proxy Auto opens on
// the periods that still need cover (/app/proxy?show=needs-cover). A fact added before its
// screen can open on the filter that lists its rows and no others is named here, is drawn without a link, and
// leaves this list when it gets its `href`. test/insights/facts.test.ts holds the list to exactly the facts that
// have no address.
export const NO_LIST_YET: readonly FactId[] = [];

// A count of today's attendance, or "not set up" while no class has a student.
const attendanceCount = (pick: (t: Awaited<ReturnType<typeof attendanceToday>>) => FactNumbers) => async (db: InsightsSql, ctx: FactContext) => {
  const t = await attendanceToday(db, ctx);
  return t.students === 0 ? NOT_SET_UP : pick(t);
};

// ---- The rows of the charts, shaped from what was read (pure, so they are tested without a database) ----------
// Every list keeps the classes in the school's own class order (classOrderSql): never sorted by a rate or a count,
// so no chart ranks a class or, through it, its teacher (docs/26 §3 rules 4 and 5).

// Each class marked today: in school (present or late) out of its marks, by the present rate's own rule
// (presentRate), opening that class's register. A class with no mark yet has no rate and is not drawn: the
// chart's title says how many classes are marked of how many.
export function classPresentParts(classes: readonly ClassDay[], href: (classId: string) => string): FactPart[] {
  return classes.flatMap((c) => {
    const rate = c.marked > 0 ? presentRate(c) : null;
    return rate === null ? [] : [{ key: c.class_name, value: rate, unit: 'percent' as const, href: href(c.class_id) }];
  });
}

// Active students per class, in class order; the active students in no class come last under the key ''.
export type ClassCountRow = { class_id: string | null; name: string | null; section: string | null; active: number };
export function studentsByClassParts(rows: readonly ClassCountRow[]): FactPart[] {
  const inClass = rows.filter((r) => r.class_id !== null && r.active > 0).map((r) => ({ key: classLabel(r.name, r.section) ?? '', value: r.active }));
  const none = rows.filter((r) => r.class_id === null).reduce((a, r) => a + r.active, 0);
  return none > 0 ? [...inClass, { key: '', value: none }] : inClass;
}

// What came in on each day of the range: the receipts that still stand, every way of paying added together. A day
// with no receipt took nothing in: that is a real zero, not a gap.
export function collectedDaily(dates: readonly string[], rows: readonly Pick<CollectedDay, 'day' | 'minor'>[]): FactPoint[] {
  const byDay = new Map<string, number>();
  for (const r of rows) byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.minor);
  return dates.map((date) => ({ date, value: byDay.get(date) ?? 0 }));
}

// Taught units over planned units per class, all its subjects together, as a whole percent (the coverage table's
// own rule, a class at a time), in the table's class order.
export function coverageByClass(rows: readonly Pick<CoverageRow, 'class_id' | 'class_name' | 'class_section' | 'planned' | 'taught'>[]): FactPart[] {
  const classes = new Map<string, { key: string; planned: number; taught: number }>();
  for (const r of rows) {
    const c = classes.get(r.class_id) ?? { key: classLabel(r.class_name, r.class_section) ?? '', planned: 0, taught: 0 };
    c.planned += r.planned;
    c.taught += r.taught;
    classes.set(r.class_id, c);
  }
  return [...classes.values()].filter((c) => c.planned > 0).map((c) => ({ key: c.key, value: Math.round((c.taught / c.planned) * 100), unit: 'percent' as const }));
}

export const FACTS: readonly FactDefinition[] = [
  // ---- Attendance (today, and the present rate over the range) -----------------
  {
    id: 'attendance.classes_marked', moduleId: 'attendance', roles: TEACHING, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['classes', 'students', 'attendance'],
    load: attendanceCount((t) => ({ value: t.classesMarked, total: t.classes, href: screenFor.attendance('marked'), parts: [{ key: 'marked', value: t.classesMarked, href: screenFor.attendance('marked') }, { key: 'unmarked', value: t.classes - t.classesMarked, href: screenFor.attendance('unmarked') }] })),
  },
  {
    // No attendance is expected on a Sunday (the rule of My Day's card), so it asks for nobody then.
    id: 'attendance.classes_unmarked', moduleId: 'attendance', roles: TEACHING, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['classes', 'students', 'attendance'],
    load: async (db, ctx) => {
      const t = await attendanceToday(db, ctx);
      if (t.students === 0) return NOT_SET_UP;
      const unmarked = t.classes - t.classesMarked;
      return { value: unmarked, total: t.classes, href: screenFor.attendance('unmarked'), attention: unmarked > 0 && !ctx.sunday };
    },
  },
  {
    // A student on leave IS marked (the mistake of the first dashboard, which left them out).
    id: 'attendance.students_marked', moduleId: 'attendance', roles: TEACHING, unit: 'count', period: 'today', drill: 'rows', version: 2, sources: ['students', 'attendance'],
    load: attendanceCount((t) => ({ value: t.marked, total: t.students, href: screenFor.attendance('with-mark'), parts: [{ key: 'marked', value: t.marked, href: screenFor.attendance('with-mark') }, { key: 'not_marked', value: t.students - t.marked, href: screenFor.attendance('not-marked') }] })),
  },
  { id: 'attendance.present', moduleId: 'attendance', roles: TEACHING, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['students', 'attendance'], load: attendanceCount((t) => ({ value: t.present, total: t.marked, href: screenFor.attendance('present') })) },
  { id: 'attendance.absent', moduleId: 'attendance', roles: TEACHING, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['students', 'attendance'], load: attendanceCount((t) => ({ value: t.absent, total: t.marked, href: screenFor.attendance('absent') })) },
  { id: 'attendance.late', moduleId: 'attendance', roles: TEACHING, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['students', 'attendance'], load: attendanceCount((t) => ({ value: t.late, total: t.marked, href: screenFor.attendance('late') })) },
  { id: 'attendance.leave', moduleId: 'attendance', roles: TEACHING, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['students', 'attendance'], load: attendanceCount((t) => ({ value: t.leave, total: t.marked, href: screenFor.attendance('leave') })) },
  {
    // In school (present or late) out of every mark saved in the range; leave is marked and is not an absence.
    // `parts` carry the four counts, so a caller that needs another ratio does not count again. `total` is the
    // days with a mark saved: the rows of the list it opens, whose title says this same rate (marksTotal).
    id: 'attendance.present_rate', moduleId: 'attendance', roles: TEACHING, unit: 'percent', period: 'range', drill: 'figure', version: PRESENT_RATE_RULE_VERSION, sources: ['attendance'],
    load: async (db, ctx) => {
      const byDay = await marksByDay(db, ctx.schoolId, ctx.range.from, ctx.range.to);
      const sum = marksTotal(byDay);
      const days = new Map(byDay.map((d) => [d.date, presentRate(d)]));
      return {
        state: sum.rate === null ? 'no_data' : 'ok', value: sum.rate, total: sum.days, href: screenFor.attendanceDays(ctx.range),
        parts: (['present', 'late', 'absent', 'leave'] as const).map((k) => ({ key: k, value: sum[k] })),
        series: datesIn(ctx.range).map((date) => ({ date, value: days.get(date) ?? null })),
      };
    },
  },
  {
    // Class by class: the classes marked today (the list it opens, as "Classes marked today" counts it), and for
    // each the share in school, which opens that class's register.
    id: 'attendance.by_class', moduleId: 'attendance', roles: TEACHING, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['classes', 'students', 'attendance'],
    load: async (db, ctx) => {
      const t = await attendanceToday(db, ctx);
      if (t.students === 0) return NOT_SET_UP;
      return { value: t.classesMarked, total: t.classes, href: screenFor.attendance('marked'), parts: classPresentParts(await classesToday(db, ctx), screenFor.attendanceClass) };
    },
  },

  // ---- Students ----------------------------------------------------------------
  {
    id: 'students.active', moduleId: 'students', roles: SCHOOL_ROLES, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['students'],
    load: async (db, ctx) => {
      const s = await studentCounts(db, ctx);
      return s.records === 0 ? NOT_SET_UP : { value: s.active, total: s.records, href: screenFor.students('active') };
    },
  },
  {
    id: 'students.waiting_consent', moduleId: 'students', roles: ENGAGEMENT, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['students'],
    load: async (db, ctx) => {
      const s = await studentCounts(db, ctx);
      return s.records === 0 ? NOT_SET_UP : { value: s.pending, total: s.active + s.pending, href: screenFor.students('pending_consent'), attention: s.pending > 0 };
    },
  },
  {
    // The active students (the list "Active students" opens), class by class, in one query.
    id: 'students.by_class', moduleId: 'students', roles: SCHOOL_ROLES, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['students', 'classes'],
    load: async (db, ctx) => {
      const { rows } = await db.query(
        `select c.class_id, c.name, c.section, count(*)::int as active
           from students s
           left join classes c on c.school_id = s.school_id and c.class_id = s.class_id
          where s.school_id = $1 and s.status = 'active'
          group by c.class_id, c.name, c.section, c.grade
          order by (c.class_id is null), ${classOrderSql('c')}, c.class_id`,
        [ctx.schoolId]
      );
      const parts = studentsByClassParts(rows.map((r) => ({ class_id: (r.class_id as string | null) ?? null, name: (r.name as string | null) ?? null, section: (r.section as string | null) ?? null, active: n(r.active) })));
      if (parts.length === 0) return { ...NOT_SET_UP, href: screenFor.students('active') };
      return { value: parts.reduce((a, p) => a + p.value, 0), href: screenFor.students('active'), parts };
    },
  },
  // Admitted over enquiries recorded this session, as a whole percent, out of the enquiries; the detail says how many
  // were admitted (W21-M1). The conversion table on the Admissions screen is the same call.
  {
    id: 'admissions.conversion', moduleId: 'admissions', roles: OFFICE, unit: 'percent', period: 'now', drill: 'figure', version: 1, sources: ['admission_enquiries', 'admission_events', 'academic_sessions'],
    load: async (db, ctx) => {
      // The office's own numbers: nobody else of the school reads an enquiry (as row level security holds).
      if (!OFFICE.includes(ctx.role)) return { ...NOT_SET_UP, href: CONVERSION_HREF };
      const c = await admissions(db, ctx);
      if (c.rate === null) return { ...NOT_SET_UP, href: CONVERSION_HREF };
      return { value: c.rate, total: c.total.enquiries, href: CONVERSION_HREF, parts: [{ key: 'admitted', value: c.total.admitted }] };
    },
  },
  {
    // The same enquiries as the conversion, step by step in the pipeline's order (FUNNEL): how many reached each.
    id: 'admissions.funnel', moduleId: 'admissions', roles: OFFICE, unit: 'percent', period: 'now', drill: 'figure', version: 1, sources: ['admission_enquiries', 'admission_events', 'academic_sessions'],
    load: async (db, ctx) => {
      if (!OFFICE.includes(ctx.role)) return { ...NOT_SET_UP, href: CONVERSION_HREF };
      const c = await admissions(db, ctx);
      if (c.rate === null) return { ...NOT_SET_UP, href: CONVERSION_HREF };
      return { value: c.rate, total: c.total.enquiries, href: CONVERSION_HREF, parts: FUNNEL.map((step) => ({ key: step, value: c.total[step] })) };
    },
  },

  // ---- Fees (finance roles only; never beside anything about learning) -----------
  {
    id: 'fees.collected', moduleId: 'fees', roles: FINANCE, unit: 'inr_paise', period: 'range', drill: 'rows', version: 1, sources: ['receipts'],
    load: async (db, ctx) => {
      const got = await collectedBetween(db as never, ctx.schoolId, ctx.range.from, ctx.range.to);
      return { value: got.minor, count: got.count, href: screenFor.collected(ctx.range), parts: [{ key: 'receipts', value: got.count }, { key: 'reversed', value: got.reversed }] };
    },
  },
  {
    // The same receipts as "Fees received", a day at a time (collectedByDay, the daily collection report's own
    // query): the days add up to that total.
    id: 'fees.collected_daily', moduleId: 'fees', roles: FINANCE, unit: 'inr_paise', period: 'range', drill: 'rows', version: 1, sources: ['receipts'],
    load: async (db, ctx) => {
      const days = await collectedByDay(db as never, ctx.schoolId, ctx.range.from, ctx.range.to);
      return { value: days.reduce((a, d) => a + d.minor, 0), count: days.reduce((a, d) => a + d.count, 0), href: screenFor.collected(ctx.range), series: collectedDaily(datesIn(ctx.range), days) };
    },
  },
  {
    id: 'fees.owed', moduleId: 'fees', roles: FINANCE, unit: 'inr_paise', period: 'now', drill: 'sum', version: 1, sources: ['fees_ledger', 'payments'],
    load: async (db, ctx) => {
      const f = await feeSummary(db, ctx);
      return f.raised ? { value: f.pendingMinor, href: screenFor.dues('owed') } : NOT_SET_UP;
    },
  },
  {
    id: 'fees.overdue', moduleId: 'fees', roles: FINANCE, unit: 'inr_paise', period: 'now', drill: 'rows', version: 1, sources: ['fees_ledger', 'payments'],
    load: async (db, ctx) => {
      const f = await feeSummary(db, ctx);
      return f.raised ? { value: f.overdueMinor, count: f.overdueCount, href: screenFor.dues('overdue'), attention: f.overdueCount > 0 } : NOT_SET_UP;
    },
  },
  {
    id: 'fees.promises_due', moduleId: 'fees', roles: FINANCE, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['fee_followups'],
    load: async (db, ctx) => {
      const due = (await promisesDue(db as never, ctx.schoolId)).length;
      return { value: due, href: screenFor.fees('promises'), attention: due > 0 };
    },
  },
  {
    id: 'fees.upi_to_verify', moduleId: 'fees', roles: FINANCE, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['payment_reports'],
    load: async (db, ctx) => {
      const waiting = (await waitingReports(db as never, ctx.schoolId)).length;
      return { value: waiting, href: screenFor.fees('verify'), attention: waiting > 0 };
    },
  },

  // ---- Daily Pulse and the needs-help queue -----------------------------------
  {
    id: 'pulse.sent', moduleId: 'pulse', roles: ENGAGEMENT, unit: 'count', period: 'range', drill: 'rows', version: 1, sources: ['pulse_messages', 'communication_log'],
    load: async (db, ctx) => {
      const sent = await pulseSent(db, ctx);
      return { value: sent.sent, href: screenFor.pulseSent(ctx.range), parts: [{ key: 'queued', value: sent.queued }, { key: 'held', value: sent.held }] };
    },
  },
  { id: 'pulse.understood', moduleId: 'pulse', roles: ENGAGEMENT, unit: 'count', period: 'range', drill: 'sum', version: 1, sources: ['pulse_messages', 'pulse_response_log'], load: async (db, ctx) => ({ value: (await pulseSent(db, ctx)).understood, href: screenFor.pulseSent(ctx.range) }) },
  { id: 'pulse.needs_help', moduleId: 'pulse', roles: ENGAGEMENT, unit: 'count', period: 'range', drill: 'sum', version: 1, sources: ['pulse_messages', 'pulse_response_log'], load: async (db, ctx) => ({ value: (await pulseSent(db, ctx)).needs_help, href: screenFor.pulseSent(ctx.range) }) },
  {
    id: 'followups.open', moduleId: 'pulse', roles: TEACHING, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['pulse_followups'],
    load: async (db, ctx) => {
      const open = (await listFollowups(db as never, ctx.schoolId)).open.length;
      return { value: open, href: '/app/pulse?tab=help', attention: open > 0 };
    },
  },

  // ---- Homework ----------------------------------------------------------------
  { id: 'homework.set', moduleId: 'homework', roles: TEACHING, unit: 'count', period: 'range', drill: 'rows', version: 1, sources: ['homework', 'homework_targets'], load: async (db, ctx) => ({ value: (await homework(db, ctx)).set, href: screenFor.homework('set', ctx.range) }) },
  {
    // Version 2: homework given to a section with nobody on its roll is not "due" and not "checked for everyone".
    id: 'homework.checked', moduleId: 'homework', roles: TEACHING, unit: 'count', period: 'range', drill: 'rows', version: 2, sources: ['homework_targets', 'homework_status', 'students'],
    load: async (db, ctx) => {
      const h = await homework(db, ctx);
      if (h.due === 0) return { state: 'no_data', value: null, total: 0, href: screenFor.homework('due', ctx.range) };
      return { value: h.checked, total: h.due, href: screenFor.homework('checked', ctx.range), parts: [{ key: 'checked', value: h.checked, href: screenFor.homework('checked', ctx.range) }, { key: 'unchecked', value: h.unchecked, href: screenFor.homework('unchecked', ctx.range) }] };
    },
  },
  { id: 'homework.not_done', moduleId: 'homework', roles: TEACHING, unit: 'count', period: 'range', drill: 'sum', version: 1, sources: ['homework_targets', 'homework_status', 'students'], load: async (db, ctx) => ({ value: (await homework(db, ctx)).notDoneMarks, href: screenFor.homework('not_done', ctx.range) }) },
  // Taught units over planned units across every class and subject with a syllabus map; the detail says how many
  // class-subjects are behind the session's elapsed share (W20-D). The table on the Syllabus screen is the same call.
  {
    id: 'syllabus.coverage', moduleId: 'academics', roles: OFFICE, unit: 'percent', period: 'now', drill: 'figure', version: 1, sources: ['syllabus_units', 'syllabus_progress', 'academic_sessions'],
    load: async (db, ctx) => {
      // A school-wide figure: only the office is answered, whatever the rows a narrower role could read (as leaveWaiting does).
      if (!OFFICE.includes(ctx.role)) return { ...NOT_SET_UP, href: '/app/syllabus' };
      const { total } = await coverage(db, ctx);
      if (total.percent === null) return { ...NOT_SET_UP, href: '/app/syllabus' };
      return { value: total.percent, total: total.classSubjects, href: '/app/syllabus', parts: [{ key: 'behind', value: total.behind }] };
    },
  },
  {
    // The same table, a class at a time: the school-wide figure is the number, each class's share is a part.
    id: 'syllabus.by_class', moduleId: 'academics', roles: OFFICE, unit: 'percent', period: 'now', drill: 'figure', version: 1, sources: ['syllabus_units', 'syllabus_progress', 'academic_sessions'],
    load: async (db, ctx) => {
      if (!OFFICE.includes(ctx.role)) return { ...NOT_SET_UP, href: '/app/syllabus' };
      const table = await coverage(db, ctx);
      if (table.total.percent === null) return { ...NOT_SET_UP, href: '/app/syllabus' };
      return { value: table.total.percent, total: table.total.classSubjects, href: '/app/syllabus', parts: coverageByClass(table.rows) };
    },
  },

  // ---- Messages to parents and what they cost ---------------------------------
  {
    // By state, with the meaning src/lib/whatsapp/delivery.ts gives each state: where the message is NOW.
    id: 'messages.total', moduleId: 'communication', roles: OFFICE, unit: 'count', period: 'range', drill: 'rows', version: 1, sources: ['communication_log'],
    load: async (db, ctx) => {
      const counts = await messageCounts(db, ctx);
      return { value: messagesInAll(counts), href: screenFor.messages(null, ctx.range), parts: MESSAGE_STATES.map((s) => ({ key: s, value: n(counts[s]), href: screenFor.messages(s, ctx.range) })) };
    },
  },
  {
    id: 'messages.failed', moduleId: 'communication', roles: OFFICE, unit: 'count', period: 'range', drill: 'rows', version: 1, sources: ['communication_log'],
    load: async (db, ctx) => {
      const failed = n((await messageCounts(db, ctx)).failed);
      return { value: failed, href: screenFor.messages('failed', ctx.range), attention: failed > 0 };
    },
  },
  {
    id: 'messages.held', moduleId: 'communication', roles: OFFICE, unit: 'count', period: 'range', drill: 'rows', version: 1, sources: ['communication_log'],
    load: async (db, ctx) => {
      const held = n((await messageCounts(db, ctx)).held);
      return { value: held, href: screenFor.messages('held', ctx.range), attention: held > 0 };
    },
  },
  {
    // This month's spend against the budget: schoolSpend, the function the Communication screen shows.
    id: 'whatsapp.spend', moduleId: 'communication', roles: OFFICE, unit: 'inr_paise', period: 'month', drill: 'figure', version: 1, sources: ['communication_log', 'schools'],
    load: async (db, ctx) => {
      const s = await schoolSpend(db as never, ctx.schoolId);
      if (s.budgetPaise === null) return { ...NOT_SET_UP, href: '/app/communication?tab=budget' };
      return { value: s.spentPaise, total: s.budgetPaise, href: '/app/communication?tab=budget', parts: [{ key: 'delivered', value: s.delivered }, { key: 'on_its_way', value: s.onItsWay }, { key: 'on_its_way_cost', value: s.onItsWayPaise, unit: 'inr_paise' }, { key: 'held_for_budget', value: s.heldForBudget }] };
    },
  },

  // ---- Parents: complaints, notices, meetings, events, answers -----------------
  // The complaints not yet closed, and those of them past their due time: the lists /app/complaints?show=open
  // and ?show=overdue show, counted.
  { id: 'complaints.open', moduleId: 'complaints', roles: ENGAGEMENT, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['complaints'], load: async (db, ctx) => ({ value: (await complaintCounts(db, ctx)).open, href: screenFor.complaints('open') }) },
  {
    id: 'complaints.overdue', moduleId: 'complaints', roles: ENGAGEMENT, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['complaints'],
    load: async (db, ctx) => {
      const overdue = (await complaintCounts(db, ctx)).overdue;
      return { value: overdue, href: screenFor.complaints('overdue'), attention: overdue > 0 };
    },
  },
  {
    // The notices that wait for approval: the list /app/communication?show=notices shows, counted.
    // Only the principal approves a notice, so it asks for the principal alone.
    id: 'notices.waiting', moduleId: 'communication', roles: ENGAGEMENT, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['class_notices'],
    load: async (db, ctx) => {
      const waiting = (await listNotices(db as never, ctx.schoolId, 'waiting')).length;
      return { value: waiting, href: screenFor.noticesWaiting(), attention: waiting > 0 && ctx.role === 'principal' };
    },
  },
  {
    // The meetings dated today or later and not cancelled: the list /app/ptm?show=coming shows, counted.
    id: 'ptm.coming', moduleId: 'ptm', roles: ENGAGEMENT, unit: 'count', period: 'coming', drill: 'rows', version: 1, sources: ['ptm_events', 'ptm_slots', 'ptm_bookings'],
    load: async (db, ctx) => {
      const coming = await listPtms(db as never, ctx.schoolId, ctx.today);
      return { value: coming.length, href: screenFor.ptmComing(), parts: [{ key: 'slots', value: coming.reduce((a, m) => a + m.slots, 0) }, { key: 'booked', value: coming.reduce((a, m) => a + m.booked, 0) }] };
    },
  },
  {
    // The events dated today or later and not cancelled: the list /app/events?show=coming shows, counted.
    id: 'events.coming', moduleId: 'events', roles: ENGAGEMENT, unit: 'count', period: 'coming', drill: 'rows', version: 1, sources: ['school_events', 'event_replies', 'communication_log'],
    load: async (db, ctx) => {
      const coming = await listEvents(db as never, ctx.schoolId, ctx.today);
      return { value: coming.length, href: screenFor.eventsComing(), parts: [{ key: 'invited', value: coming.reduce((a, e) => a + e.invited, 0) }, { key: 'yes', value: coming.reduce((a, e) => a + e.yes, 0) }, { key: 'no', value: coming.reduce((a, e) => a + e.no, 0) }] };
    },
  },
  {
    // The drafts nobody has approved or discarded: the list /app/parent-ai?show=drafts shows, counted.
    id: 'parent_ai.drafts', moduleId: 'parent-ai', roles: ENGAGEMENT, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['parent_ai_answers'],
    load: async (db, ctx) => {
      const drafts = (await listAnswers(db as never, ctx.schoolId, 'draft')).length;
      return { value: drafts, href: screenFor.answerDrafts(), attention: drafts > 0 };
    },
  },

  // ---- Running the school -------------------------------------------------------
  // The tickets of /app/help/ticket?show=open and ?show=waiting, counted as listed.
  { id: 'tickets.open', moduleId: 'raise-ticket', roles: SCHOOL_ROLES, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['support_tickets'], load: async (db, ctx) => ({ value: (await tickets(db, ctx, 'open')).length, href: screenFor.tickets('open') }) },
  {
    id: 'tickets.waiting', moduleId: 'raise-ticket', roles: SCHOOL_ROLES, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['support_tickets'],
    load: async (db, ctx) => {
      const waiting = (await tickets(db, ctx, 'waiting')).length;
      return { value: waiting, href: screenFor.tickets('waiting'), attention: waiting > 0 };
    },
  },

  // ---- Staff leave and covers (slices 8b and 8c) ---------------------------------
  // For running the day (docs/26 §3 rule 4): each is a count of a list the office already reads, in the order of
  // the days. Nothing here counts by person, compares people or keeps a history of who was away or who covered.
  {
    // The Staff screen's "waiting" list (leaveWaiting), counted: the list /app/staff?show=leave-waiting shows.
    // The reader's own request is on that list and is counted in the tile's number, but nobody decides their
    // own. So what asks for this person is the requests they MAY decide (`mayDecide`, the list's own word for
    // it): that count is the number the sentence under "Needs your attention" says, and it is the number My
    // Day's card says. The tile and the sentence differ only for a person whose own request waits.
    id: 'staff.leave_waiting', moduleId: 'staff', roles: OFFICE, unit: 'count', period: 'now', drill: 'rows', version: 1, sources: ['staff_leave'],
    load: async (db, ctx) => {
      const waiting = await leaveWaiting(db as never, { schoolId: ctx.schoolId, userId: ctx.userId, role: ctx.role as never }, ctx.today);
      const toDecide = waiting.filter((r) => r.mayDecide).length;
      return { value: waiting.length, href: screenFor.staffLeave('leave-waiting'), attention: toDecide > 0, attentionCount: toDecide };
    },
  },
  {
    // The people whose approved leave covers India's today: onLeave, which asks the database's one rule
    // (staff_on_leave). The list /app/staff?show=on-leave-today shows, counted.
    id: 'staff.on_leave_today', moduleId: 'staff', roles: OFFICE, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['staff_leave'],
    load: async (db, ctx) => ({ value: (await onLeave(db as never, ctx.schoolId, ctx.today)).length, href: screenFor.staffLeave('on-leave-today') }),
  },
  {
    // Staff presence (C572): the staff in school today (present or late) out of those expected (a working day, not on
    // approved leave), with late, absent, on leave and not yet marked as its parts. The register page opens on the
    // same rows (registerOn), so a tile and its list cannot disagree. Off until the principal has pinned the school's
    // point and switched it on: until then "not set up", never zero. Counts only; nothing here ranks a person.
    id: 'staff.presence_today', moduleId: 'staff', roles: OFFICE, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['staff_presence_config', 'staff_presence_days', 'staff_leave'],
    load: async (db, ctx) => {
      const href = screenFor.staffPresence();
      // The register is the office's: asked as anyone else it answers nothing before the database is asked (as leaveWaiting does).
      if (!OFFICE.includes(ctx.role as SchoolRole)) return { ...NOT_SET_UP, href };
      if (!(await presenceEnabled(db as never, ctx.schoolId))) return { ...NOT_SET_UP, href };
      const { counts } = await todayCounts(db as never, ctx.schoolId);
      const parts = [
        { key: 'present', value: counts.present, href }, { key: 'late', value: counts.late, href }, { key: 'absent', value: counts.absent, href },
        { key: 'on_leave', value: counts.onLeave, href }, { key: 'not_marked', value: counts.notMarked, href },
      ];
      return { value: counts.present + counts.late, total: counts.expected, href, parts };
    },
  },
  {
    // Today's periods of teachers on approved leave that have no teacher, out of all of today's periods of
    // teachers on leave: Proxy Auto's own reading of today (periodsToCover) with its own "Needs cover" rule
    // (needsCover), so the tile, the screen's badges and My Day's card cannot disagree. A holiday or a day the
    // school does not work has nothing to cover. With no timetable there is no period to count from: not set up.
    // It opens Proxy Auto on those periods alone (/app/proxy?show=needs-cover): the screen lists the periods
    // needsCover is true for, under a title that says the same "x of y".
    id: 'proxy.uncovered_today', moduleId: 'proxy', roles: ARRANGERS, unit: 'count', period: 'today', drill: 'rows', version: 1, sources: ['timetable_entries', 'staff_leave', 'substitutions'],
    load: async (db, ctx) => {
      if ((await db.query(`select exists (select 1 from timetable_entries where school_id = $1) as any`, [ctx.schoolId])).rows[0]?.any !== true) return NOT_SET_UP;
      const periods = await periodsToCover(db as never, ctx.schoolId, ctx.today);
      const open = periods.filter(needsCover).length;
      return { value: open, total: periods.length, href: screenFor.coverToday(), attention: open > 0 };
    },
  },
];
