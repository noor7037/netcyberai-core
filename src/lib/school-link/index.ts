import { createHash, randomInt } from 'crypto';
import { classLevelOf } from '@/lib/academics/syllabus-library';
import type { PoolClient } from 'pg';
import { withGuardianContext, withPlatformService, SchoolLinkGoneError, type FamilyClaims } from '@/lib/auth/db';
import { writeAuditLog } from '@/lib/audit/log';
import { loadFamilyHome } from '@/lib/parent-home/home';
import { CONNECT_CODE_ALPHABET, CONNECT_CODE_DAYS, type LinkedSchool, type PulseAnswer, type SchoolDayMark, type SchoolEvent, type SchoolExamPaper, type SchoolHomework, type SchoolNotice, type SchoolPeriod, type SchoolPulse, type SchoolResult, type FamilyRecognition, type SchoolSyllabus, type SchoolTaught, type SchoolTutors, type SchoolDatedTopic, type SchoolStudyBrain } from '@/lib/contracts/school-link';
import type { Mark, MarkKind, PaperComponent } from '@/lib/exams/papers';
import { childResult, type ResultPaper, type Shown } from '@/lib/exams/results';
import type { GradingScheme } from '@/lib/exams/scheme';
import { indiaDate } from '@/lib/time/india';
import type { SchoolProgress } from '@/lib/contracts/progress-report';
import { examTypesOf } from '@/lib/exams/exam-types';
import { hpcTitleOf } from '@/lib/exams/hpc-title';
import { groupByType, progressExams, progressWeighted, sessionFor } from '@/lib/exams/progress-report';
import { checkedPaperIds, childrenSeeResults, examSchedule, reportCardExamIds } from './marking';

// School Link (C230-AA; docs/family-app/03 §4): the only path from a Family app account to a school's records.
//   1. Issue: the principal or a school admin makes a single-use, 7-day connect code for one guardian. Only its SHA-256
//      is stored; the office reads the code once and gives it to the parent. Audited, never with the code.
//   2. Redeem: the parent enters it in the parent area; public.family_redeem_connect_code spends it and makes the
//      account's link in one call; the family role can never make a link itself, and a closed link stays closed.
//   3. Read: as that guardian (withGuardianContext), so the school's parent rules decide every row.
//   4. Unlink: by the family (its parent area) or the school (the guardian screen); either ends access at once.
// The Family app reaches this module only through src/lib/family/school.ts (check_family_boundary.py's door).

type Sql = Pick<PoolClient, 'query'>;
export { SchoolLinkGoneError };
export { childrenSeeResults, readSchoolPaper, readSchoolPagePicture, readSchoolReportCard, readSchoolHpc, PictureUnavailableError, ReportCardUnavailableError, type ReadAs } from './marking';
import type { ReadAs } from './marking';
// C689: leave, complaints and event answers, told as the guardian.
export { answerEvent, raiseComplaint, readTold, takeBackLeave, tellLeave, type ComplaintResult, type LeaveResult } from './tell';
// W20-A: fees, read and paid as the guardian.
export { claimFamilyPayment, readFamilyFees, readFeeReminderFeed, startFamilyPayment } from './fees';

// ---- the code ----------------------------------------------------------------------------------------------------------

export function makeConnectCode(): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += CONNECT_CODE_ALPHABET[randomInt(CONNECT_CODE_ALPHABET.length)];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

// What a parent typed, made comparable: case, spaces and dashes do not matter; anything else is not a code.
export function normalizeConnectCode(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const s = input.toUpperCase().replace(/[\s-]/g, '');
  if (s.length !== 8) return null;
  for (const ch of s) if (!CONNECT_CODE_ALPHABET.includes(ch)) return null;
  return s;
}

export const hashConnectCode = (normalized: string) => createHash('sha256').update(`ncf-connect:${normalized}`).digest('hex');

// ---- the school's side (a staff session: principal or school admin, in its own school) ----------------------------------

export type Staff = { userId: string; role: string; schoolId: string };
export const CONNECT_CODE_ROLES: readonly string[] = ['principal', 'school_admin'];

// A new code for one guardian of this school; any earlier unused code for the guardian stops working.
export async function issueConnectCode(db: Sql, staff: Staff, parentId: string): Promise<{ code: string; expiresAt: string } | 'not_found'> {
  const guardian = (await db.query(`select 1 from parents where parent_id = $1 and merged_into is null`, [parentId])).rows[0];
  if (!guardian) return 'not_found';
  await db.query(`update family_connect_codes set expires_at = now() where parent_id = $1 and used_at is null and expires_at > now()`, [parentId]);
  const code = makeConnectCode();
  const row = (
    await db.query(
      `insert into family_connect_codes (school_id, parent_id, code_hash, expires_at, created_by)
       values ($1, $2, $3, now() + make_interval(days => $4), $5) returning expires_at`,
      [staff.schoolId, parentId, hashConnectCode(normalizeConnectCode(code) as string), CONNECT_CODE_DAYS, staff.userId]
    )
  ).rows[0] as { expires_at: Date };
  const expiresAt = new Date(row.expires_at).toISOString();
  await writeAuditLog(db as PoolClient, {
    schoolId: staff.schoolId,
    actorUserId: staff.userId,
    actorRole: staff.role as never,
    eventAction: 'family.connect_code_issued',
    targetType: 'parents',
    targetId: parentId,
    afterState: { expires_at: expiresAt },
  });
  return { code, expiresAt };
}

// The school disconnects a guardian's Family app: their links close and any unused code stops working.
export async function disconnectGuardian(db: Sql, staff: Staff, parentId: string): Promise<{ closed: number }> {
  await db.query(`update family_connect_codes set expires_at = now() where parent_id = $1 and used_at is null and expires_at > now()`, [parentId]);
  const closed = Number((await db.query(`select family.revoke_school_links_for_guardian($1) as n`, [parentId])).rows[0]?.n ?? 0);
  await writeAuditLog(db as PoolClient, {
    schoolId: staff.schoolId,
    actorUserId: staff.userId,
    actorRole: staff.role as never,
    eventAction: 'family.school_link_revoked',
    targetType: 'parents',
    targetId: parentId,
    afterState: { closed, by: 'school' },
  });
  return { closed };
}

// ---- the family's side ------------------------------------------------------------------------------------------------

// Spends a code in the family's own transaction (the family role, its own account) and makes the account's link to
// that guardian, or keeps the open one; null when the code is unknown, used or expired.
export async function redeemConnectCode(db: Sql, accountId: string, typed: unknown): Promise<{ linkId: string; schoolName: string; replaced: number } | null> {
  const normalized = normalizeConnectCode(typed);
  if (!normalized) return null;
  const row = (await db.query(`select link_id, school_name, replaced from public.family_redeem_connect_code($1, $2)`, [hashConnectCode(normalized), accountId])).rows[0] as
    | { link_id: string; school_name: string; replaced: number }
    | undefined;
  return row ? { linkId: row.link_id, schoolName: row.school_name, replaced: Number(row.replaced) } : null;
}

type Claims = FamilyClaims;

// The guardian's children at the school, as the school shows them to that guardian today. `matched`: the students this
// app has matched to one of its children; only they get their class's homework (C329), notices and events (C331),
// timetable (C332), published results (C333), the Daily Pulse (C336) and the exam timetable (C351).
export async function readLinkedSchool(claims: Claims, linkId: string, opts: { matched?: readonly string[]; today?: string } = {}): Promise<LinkedSchool> {
  const today = opts.today ?? indiaDate();
  return withGuardianContext(claims, linkId, async (db, link) => {
    const home = await loadFamilyHome(db, link, today);
    const sent = new Map<
      string,
      { homework?: SchoolHomework[]; notices?: SchoolNotice[]; events?: SchoolEvent[]; timetable?: SchoolPeriod[]; results: SchoolResult[]; pulse?: { items: SchoolPulse[]; canAnswer: boolean }; examSchedule?: SchoolExamPaper[] }
    >();
    for (const c of home.children)
      if (opts.matched?.includes(c.studentId) && c.left) sent.set(c.studentId, { results: await publishedResults(db, c.studentId) });
      else if (opts.matched?.includes(c.studentId))
        sent.set(c.studentId, {
          homework: await classHomework(db, c.studentId, today),
          notices: await classNotices(db, c.studentId, today),
          events: await classEvents(db, c.studentId, today),
          timetable: await classTimetable(db, c.studentId),
          results: await publishedResults(db, c.studentId),
          pulse: await classPulse(db, c.studentId, link.parentId),
          examSchedule: await examSchedule(db, c.studentId),
        });
    return {
      schoolName: home.schoolName,
      awaitingConsent: home.awaitingConsent,
      children: home.children.map((c) => ({
        studentId: c.studentId,
        name: c.name,
        className: c.className ?? '',
        left: c.left,
        today: c.today,
        presentDays: c.presentDays,
        markedDays: c.markedDays,
        dueMinor: c.dueMinor,
        overdueMinor: c.overdueMinor,
        nextDue: c.nextDue,
        homework: sent.get(c.studentId)?.homework ?? null,
        notices: sent.get(c.studentId)?.notices ?? null,
        events: sent.get(c.studentId)?.events ?? null,
        timetable: sent.get(c.studentId)?.timetable ?? null,
        results: sent.get(c.studentId)?.results ?? null,
        pulse: sent.get(c.studentId)?.pulse ?? null,
        examSchedule: sent.get(c.studentId)?.examSchedule ?? null,
      })),
    };
  });
}

// The homework set for one student's class and section, due in the last week or later (or set in the last month with
// no due day), soonest first, and the teacher's done mark for this student. In the guardian's session the school's rules
// (school_link_homework.sql) let through only the guardian's own children's classes and done marks.
async function classHomework(db: Sql, studentId: string, today: string): Promise<SchoolHomework[]> {
  const { rows } = await db.query(
    `select sub.name as subject, coalesce(t.title, h.title) as title, coalesce(t.details, h.details) as details,
            coalesce(t.due_date, h.due_date)::text as due, st.done
       from students s
       join homework_targets t on t.school_id = s.school_id and t.class_id = s.class_id
       join homework h on h.school_id = t.school_id and h.homework_id = t.homework_id
       left join subjects sub on sub.school_id = h.school_id and sub.subject_id = h.subject_id
       left join homework_status st on st.school_id = t.school_id and st.target_id = t.target_id and st.student_id = s.student_id
      where s.student_id = $1
        and (coalesce(t.due_date, h.due_date) >= $2::date - 7 or (coalesce(t.due_date, h.due_date) is null and t.assigned_at >= $2::date - 30))
      order by coalesce(t.due_date, h.due_date) nulls last, t.assigned_at desc
      limit 10`,
    [studentId, today]
  );
  return (rows as { subject: string | null; title: string; details: string | null; due: string | null; done: boolean | null }[]).map((r) => ({
    subject: r.subject,
    title: r.title,
    details: r.details,
    due: r.due,
    done: r.done,
  }));
}

// The Daily Pulse sent for one student's class in the last 7 days, newest first, with this guardian's own answer. In the
// guardian's session the school's rules (school_link_pulse.sql) let through only sent messages of the guardian's own
// children's classes and the guardian's own answers; the class filter here keeps each child to their own class.
// canAnswer mirrors public.guardian_pulse_answer's consent check, which alone decides.
async function classPulse(db: Sql, studentId: string, parentId: string): Promise<{ items: SchoolPulse[]; canAnswer: boolean }> {
  const { rows } = await db.query(
    `select m.pulse_id, m.sent_on::text as sent_on, m.body_en, m.body_hi, m.sent_at > now() - interval '24 hours' as open,
            (select r.tier from pulse_response_log r
              where r.school_id = m.school_id and r.pulse_id = m.pulse_id and r.student_id = s.student_id and r.parent_id = $2
              order by r.responded_at desc limit 1) as tier
       from students s join pulse_messages m on m.school_id = s.school_id and m.class_id = s.class_id
      where s.student_id = $1 and m.status = 'sent' and m.sent_at > now() - interval '7 days'
      order by m.sent_at desc limit 7`,
    [studentId, parentId]
  );
  const consent = (
    await db.query(`select granted from consent_ledger where student_id = $1 and purpose = 'operational_communication' order by created_at desc limit 1`, [studentId])
  ).rows[0] as { granted: boolean } | undefined;
  const answerOf = (tier: number | null): PulseAnswer | null => (tier === 1 ? 'understood' : tier === 2 ? 'needs_help' : null);
  return {
    items: (rows as { pulse_id: string; sent_on: string; body_en: string; body_hi: string; open: boolean; tier: number | null }[]).map((r) => ({
      pulseId: r.pulse_id,
      sentOn: r.sent_on,
      body: { en: r.body_en, hi: r.body_hi },
      answer: answerOf(r.tier),
      open: r.open,
    })),
    canAnswer: consent?.granted === true,
  };
}

export type PulseAnswerResult = 'recorded' | 'already' | 'closed' | 'no_consent' | 'not_found';

// A guardian's answer from the app (C336, C230-AD): recorded by the database as a WhatsApp answer is, or refused there.
export async function answerPulse(claims: Claims, linkId: string, studentId: string, pulseId: string, answer: PulseAnswer): Promise<PulseAnswerResult> {
  return withGuardianContext(claims, linkId, async (db) => {
    const r = (await db.query(`select public.guardian_pulse_answer($1, $2, $3) as result`, [pulseId, studentId, answer])).rows[0] as { result: PulseAnswerResult };
    return r.result;
  });
}

export type FollowupRequestResult = 'recorded' | 'already' | 'no_consent' | 'not_found';

// "Ask the teacher to follow up" after a parent-teacher meeting (C337): the school's own follow-up queue, as the
// guardian; the database decides (public.guardian_followup_request).
export async function requestFollowup(claims: Claims, linkId: string, studentId: string): Promise<FollowupRequestResult> {
  return withGuardianContext(claims, linkId, async (db) => {
    const r = (await db.query(`select public.guardian_followup_request($1) as result`, [studentId])).rows[0] as { result: FollowupRequestResult };
    return r.result;
  });
}

export type SchoolNewsKind = 'homework' | 'notices' | 'results';
export type SchoolNews = Record<SchoolNewsKind, number>;

// What is new from the school for these students since the parent last looked at each kind (C338): homework set for
// their classes, notices sent to their classes or the whole school, results published for their classes. Counted as
// the guardian, from what the school's own rules let that guardian see (the same rules as the lists above).
export async function readSchoolNews(claims: Claims, linkId: string, studentIds: readonly string[], since: Record<SchoolNewsKind, string>): Promise<SchoolNews> {
  if (!studentIds.length) return { homework: 0, notices: 0, results: 0 };
  return withGuardianContext(claims, linkId, async (db) => {
    const one = async (sql: string, at: string) => Number(((await db.query(sql, [studentIds, at])).rows[0] as { n: number | string }).n);
    return {
      homework: await one(
        `select count(distinct t.target_id) as n from students s join homework_targets t on t.school_id = s.school_id and t.class_id = s.class_id
          where s.student_id = any($1::uuid[]) and s.status = 'active' and t.assigned_at > $2::timestamptz`,
        since.homework
      ),
      notices: await one(
        `select count(distinct n.notice_id) as n from students s join class_notices n on n.school_id = s.school_id and (n.class_id is null or n.class_id = s.class_id) and (n.student_id is null or n.student_id = s.student_id)
          where s.student_id = any($1::uuid[]) and s.status = 'active' and n.status = 'sent' and n.decided_at > $2::timestamptz`,
        since.notices
      ),
      // A result is new when it was published, or when the office made its report cards and progress reports and told the
      // families (exam_outputs, AJ-5): whichever came last.
      results: await one(
        `select count(distinct (g.exam_id, g.class_id)) as n from public.guardian_child_publications() g
          left join public.guardian_exam_outputs() o on o.exam_id = g.exam_id and o.class_id = g.class_id and o.version = g.version
          where g.student_id = any($1::uuid[]) and greatest(g.published_at, coalesce(o.made_at, g.published_at)) > $2::timestamptz`,
        since.results
      ),
    };
  });
}

// The recent notices for these matched students, for the Family app's notifications feed (W14-J): each with the school's
// name as the sender and the notice's own words. Read as the guardian, so the school's own rules and consent decide
// every row (a withdrawn consent leaves no child, and so no notice); the join keeps each notice to a class of the
// guardian's own matched children or the whole school.
export type FeedNotice = { noticeId: string; schoolName: string; body: string; sentAt: string };
export async function readSchoolNoticeFeed(claims: Claims, linkId: string, studentIds: readonly string[], days: number, limit = 5): Promise<FeedNotice[]> {
  if (!studentIds.length) return [];
  return withGuardianContext(claims, linkId, async (db) => {
    const { rows } = await db.query(
      `select distinct n.notice_id, sc.name as school_name, n.body, n.decided_at
         from students s
         join class_notices n on n.school_id = s.school_id and (n.class_id is null or n.class_id = s.class_id) and (n.student_id is null or n.student_id = s.student_id)
         join schools sc on sc.school_id = n.school_id
        where s.student_id = any($1::uuid[]) and s.status = 'active' and n.status = 'sent' and n.decided_at > now() - ($2::int * interval '1 day')
        order by n.decided_at desc, n.notice_id
        limit $3`,
      [[...studentIds], days, limit]
    );
    return (rows as { notice_id: string; school_name: string; body: string; decided_at: Date }[]).map((r) => ({ noticeId: r.notice_id, schoolName: r.school_name, body: r.body, sentAt: new Date(r.decided_at).toISOString() }));
  });
}

// Which of these guardians have the Family app linked, with the students their family matched to it (W14-J): the
// school's own question, answered by one definer function for the caller's own school (the principal and the school
// admin), which says no more than this. A notice's delivery log counts exactly these.
export async function linkedChildrenForNotice(db: Sql, parentIds: readonly string[]): Promise<{ parentId: string; studentId: string }[]> {
  if (!parentIds.length) return [];
  const { rows } = await db.query(`select parent_id, student_id from family.linked_children_for_notice($1::uuid[])`, [[...parentIds]]);
  return (rows as { parent_id: string; student_id: string }[]).map((r) => ({ parentId: r.parent_id, studentId: r.student_id }));
}

// The notices the principal approved in the last 30 days for one student's class or the whole school, newest first. In
// the guardian's session the school's rules (school_link_notices_events.sql) let through only sent notices of the
// guardian's own children's classes and the whole school; the class filter here keeps each child to their own class.
async function classNotices(db: Sql, studentId: string, today: string): Promise<SchoolNotice[]> {
  const { rows } = await db.query(
    `select n.body, (n.decided_at at time zone 'Asia/Kolkata')::date::text as sent_on, n.class_id is null as whole_school
       from class_notices n
      where n.status = 'sent'
        and n.school_id = (select s.school_id from students s where s.student_id = $1)
        and (n.class_id is null or n.class_id = (select s.class_id from students s where s.student_id = $1))
        and (n.student_id is null or n.student_id = $1)
        and n.decided_at >= $2::date - 30
      order by n.decided_at desc
      limit 5`,
    [studentId, today]
  );
  return (rows as { body: string; sent_on: string; whole_school: boolean }[]).map((r) => ({ body: r.body, sentOn: r.sent_on, wholeSchool: r.whole_school }));
}

// The events the office invited one student's class or the whole school to, from today on, soonest first (a cancelled
// one stays, marked cancelled, so the family knows). Drafts are never read.
async function classEvents(db: Sql, studentId: string, today: string): Promise<SchoolEvent[]> {
  const { rows } = await db.query(
    `select e.event_id, a.answer, public.guardian_self('events') is not null as can_answer, e.title, e.details, e.held_on::text as held_on, to_char(e.starts_at, 'HH24:MI') as starts_at,
            e.status = 'cancelled' as cancelled, cardinality(e.class_ids) = 0 as whole_school
       from school_events e left join public.guardian_event_answers() a on a.event_id = e.event_id
      where e.invited_at is not null and e.held_on >= $2::date
        and e.school_id = (select s.school_id from students s where s.student_id = $1)
        and (cardinality(e.class_ids) = 0 or (select s.class_id from students s where s.student_id = $1) = any (e.class_ids))
      order by e.held_on, e.starts_at nulls first
      limit 5`,
    [studentId, today]
  );
  return (rows as { event_id: string; answer: 'yes' | 'no' | null; can_answer: boolean; title: string; details: string; held_on: string; starts_at: string | null; cancelled: boolean; whole_school: boolean }[]).map((r) => ({
    eventId: r.event_id,
    answer: r.answer,
    canAnswer: r.can_answer,
    title: r.title,
    details: r.details,
    heldOn: r.held_on,
    startsAt: r.starts_at,
    cancelled: r.cancelled,
    wholeSchool: r.whole_school,
  }));
}

// One student's class timetable as the school published it, day by day and period by period. In the guardian's session
// the school's rules (school_link_timetable.sql) let through only the guardian's own children's classes.
async function classTimetable(db: Sql, studentId: string): Promise<SchoolPeriod[]> {
  const { rows } = await db.query(
    `select t.weekday::int as weekday, t.period::int as period, sub.name as subject
       from students s
       join timetable_entries t on t.school_id = s.school_id and t.class_id = s.class_id
       left join subjects sub on sub.school_id = t.school_id and sub.subject_id = t.subject_id
      where s.student_id = $1
      order by t.weekday, t.period`,
    [studentId]
  );
  return rows as SchoolPeriod[];
}

// One student's results as the school published them (C333): the publications in force come from
// guardian_child_publications(), which answers only for the session's guardian's own children, whatever class each is in
// today (C698), and never shows a publication's kept attendance or recognition; the papers, marks, remark and co-scholastic grades are read under the
// school's rules (school_link_marks.sql), which open only published ones. Graded by the scheme kept with the
// publication through childResult (src/lib/exams/results.ts), as the report card is. The five newest.
async function publishedResults(db: Sql, studentId: string): Promise<SchoolResult[]> {
  const pubs = (
    await db.query(
      `select g.exam_id, g.class_id, g.scheme, (g.published_at at time zone 'Asia/Kolkata')::date::text as published_on, e.name, e.term
         from public.guardian_child_publications() g
         join exams e on e.exam_id = g.exam_id
        where g.student_id = $1
        order by g.published_at desc
        limit 5`,
      [studentId]
    )
  ).rows as { exam_id: string; class_id: string; scheme: GradingScheme; published_on: string; name: string; term: string | null }[];
  const grade = (s: Shown) => (s.grade.kind === 'grade' ? s.grade.grade : null);
  const cards = pubs.length ? await reportCardExamIds(db, studentId) : new Set<string>();
  const own = pubs.length ? await ownRecognitionOf(db, studentId) : new Map<string, FamilyRecognition>();
  const results: SchoolResult[] = [];
  for (const pub of pubs) {
    const papers = (
      await db.query(
        `select p.paper_id, sub.name as subject, p.paper_date::text as paper_date, p.components
           from exam_papers p
           left join subjects sub on sub.school_id = p.school_id and sub.subject_id = p.subject_id
          where p.exam_id = $1 and p.class_id = $2
          order by sub.name, p.paper_id`,
        [pub.exam_id, pub.class_id]
      )
    ).rows.map((r: Record<string, unknown>) => ({ paperId: r.paper_id as string, subjectName: (r.subject as string | null) ?? '', date: r.paper_date as string | null, components: r.components as PaperComponent[] })) as ResultPaper[];
    const marks = (
      await db.query(`select paper_id, component, kind, score from marks where student_id = $1 and paper_id = any ($2::uuid[])`, [studentId, papers.map((p) => p.paperId)])
    ).rows as { paper_id: string; component: string; kind: MarkKind; score: string | null }[];
    const perPaper = papers.map((p) =>
      Object.fromEntries(marks.filter((m) => m.paper_id === p.paperId).map((m) => [m.component, { kind: m.kind, score: m.score === null ? null : Number(m.score) } satisfies Mark]))
    );
    const result = childResult(papers, perPaper, pub.scheme);
    // A subject whose approved script the family may open (C351): the row rules decide, the school's switch included.
    const checked = await checkedPaperIds(db, studentId, papers.map((p) => p.paperId));
    const remark = (await db.query(`select remark from report_remarks where exam_id = $1 and class_id = $2 and student_id = $3 limit 1`, [pub.exam_id, pub.class_id, studentId])).rows[0] as
      | { remark: string }
      | undefined;
    const co = (await db.query(`select area, grade from co_scholastic_grades where exam_id = $1 and class_id = $2 and student_id = $3 order by area`, [pub.exam_id, pub.class_id, studentId]))
      .rows as { area: string; grade: string }[];
    results.push({
      exam: pub.name,
      term: pub.term,
      publishedOn: pub.published_on,
      subjects: papers.map((p, i) => ({ name: p.subjectName, percent: result.papers[i].rounded, grade: grade(result.papers[i]), paperId: p.paperId, checked: checked.has(p.paperId) })),
      overall: { percent: result.overall.rounded, grade: grade(result.overall) },
      remark: remark?.remark ?? null,
      coScholastic: co,
      examId: pub.exam_id,
      reportCard: cards.has(pub.exam_id),
      ...(own.has(pub.exam_id) ? { recognition: own.get(pub.exam_id) } : {}),
    });
  }
  return results;
}

// W21-M4: the child's own Personal Best and Most Improved of each publication in force, by exam, as the publication
// kept them, through guardian_recognition() (the guardian's own consented child only; nothing while the school's plan
// does not have the feature). Each child is compared only with their own earlier results.
async function ownRecognitionOf(db: Sql, studentId: string): Promise<Map<string, FamilyRecognition>> {
  const rows = (await db.query(`select exam_id, kind, subject, now_percent, then_percent from public.guardian_recognition() where student_id = $1 order by subject`, [studentId])).rows as {
    exam_id: string;
    kind: 'personal_best' | 'most_improved';
    subject: string;
    now_percent: string | number;
    then_percent: string | number;
  }[];
  const out = new Map<string, FamilyRecognition>();
  for (const r of rows) {
    const got = out.get(r.exam_id) ?? { personalBest: [], mostImproved: null };
    if (r.kind === 'personal_best') got.personalBest.push({ subject: r.subject, now: Number(r.now_percent) });
    else got.mostImproved = { subject: r.subject, before: Number(r.then_percent), now: Number(r.now_percent) };
    out.set(r.exam_id, got);
  }
  return out;
}

// The child's own view of their results (C351, child mode): the published results and the coming exam papers of one
// matched student, only while the school lets children see their own results and holds the consent for the child's
// records; null otherwise. Calm by design: nothing here compares the child with anyone.
export async function readChildSchoolResults(claims: Claims, linkId: string, studentId: string): Promise<{ results: SchoolResult[]; examSchedule: SchoolExamPaper[] } | null> {
  const read = await withGuardianContext(claims, linkId, async (db, link) => {
    if (!(await consented(db, link.schoolId, studentId))) return null;
    return { schoolId: link.schoolId, results: await publishedResults(db, studentId), examSchedule: await examSchedule(db, studentId) };
  });
  if (!read || !(await childrenSeeResults(read.schoolId))) return null;
  return { results: read.results, examSchedule: read.examSchedule };
}

// A matched student's progress report (AJ-5): the exams of the current session whose class the school published AND whose
// report cards and progress reports the office made, grouped by the school's exam types, each graded by the scheme kept
// with its publication; read as the guardian, so the school's row rules decide every row. In the child's own view,
// nothing unless the school lets children see their results. The school's exam types are read by the platform role for
// the family's own verified school only, after the guardian's transaction (one connection at a time), as the setting
// for children's results is.
export async function readSchoolProgress(claims: Claims, linkId: string, studentId: string, as: ReadAs): Promise<SchoolProgress | null> {
  const read = await withGuardianContext(claims, linkId, async (db, link) => {
    if (!(await consented(db, link.schoolId, studentId))) return null;
    const session = await sessionFor(db, link.schoolId, null);
    // W21-M4: the child's Holistic Progress Card of this session, when the school published it.
    const hpc = session.sessionId
      ? ((await db.query(`select version, (published_at at time zone 'Asia/Kolkata')::date::text as published_on from public.guardian_hpc_cards() where student_id = $1 and session_id = $2`, [studentId, session.sessionId])).rows[0] as
          | { version: number; published_on: string }
          | undefined)
      : undefined;
    return { schoolId: link.schoolId, session, hpc, data: await progressExams(db, { schoolId: link.schoolId, studentId, sessionId: session.sessionId, source: 'guardian' }) };
  });
  if (!read) return null;
  if (as.childView && !(await childrenSeeResults(read.schoolId))) return null;
  const types = await withPlatformService((db) => examTypesOf(db, read.schoolId));
  const weighted = progressWeighted(read.data.material, types);
  const hpc = read.hpc ? { title: await withPlatformService((db) => hpcTitleOf(db, read.schoolId)), publishedOn: read.hpc.published_on, version: Number(read.hpc.version) } : null;
  return { session: read.session.label, groups: groupByType(read.data.exams, types), ...(weighted ? { weighted } : {}), ...(hpc ? { hpc } : {}) };
}

// The school's consent for this student's core records, as loadFamilyHome applies it: the latest decision granted, or a
// test school's fictional children (docs/31 §3 rule 3). Without it, nothing of the student is shown.
async function consented(db: Sql, schoolId: string, studentId: string): Promise<boolean> {
  const fixture = (await db.query(`select is_test_fixture from schools where school_id = $1`, [schoolId])).rows[0] as { is_test_fixture: boolean } | undefined;
  if (fixture?.is_test_fixture) return true;
  const last = (
    await db.query(`select granted from consent_ledger where purpose = 'core_records' and student_id = $1 order by created_at desc limit 1`, [studentId])
  ).rows[0] as { granted: boolean } | undefined;
  return last?.granted === true;
}

// Today's mark for one linked student, and the school's name: what the child's home shows (narrow, one small read).
export async function readSchoolToday(
  claims: Claims,
  linkId: string,
  studentId: string,
  today = indiaDate(),
  opts: { withResults?: boolean } = {}
): Promise<{ schoolName: string; today: SchoolDayMark | null; tonight: SchoolTaught[]; myResults: boolean } | null> {
  const read = await withGuardianContext(claims, linkId, async (db, link) => {
    if (!(await consented(db, link.schoolId, studentId))) return null;
    const student = (await db.query(`select 1 from students where student_id = $1 and status = 'active'`, [studentId])).rows[0];
    if (!student) return null;
    const school = (await db.query(`select name from schools where school_id = $1`, [link.schoolId])).rows[0] as { name: string } | undefined;
    const mark = (await db.query(`select status::text as status from attendance where student_id = $1 and date = $2::date limit 1`, [studentId, today])).rows[0] as { status: string } | undefined;
    const m = mark?.status === 'on_leave' ? 'leave' : mark?.status;
    return {
      schoolName: school?.name ?? '',
      today: (m === 'present' || m === 'absent' || m === 'late' || m === 'leave' ? m : null) as SchoolDayMark | null,
      tonight: await taughtToday(db, studentId, today),
      schoolId: link.schoolId,
      hasResults: opts.withResults ? await hasOwnResults(db, studentId) : false,
    };
  });
  if (!read) return null;
  const { schoolId, hasResults, ...rest } = read;
  // "My results" shows only while the school lets children see their own results (read after the guardian's part, and
  // only for the child's home, which asks: the push job's loop over every child does not).
  return { ...rest, myResults: hasResults && (await childrenSeeResults(schoolId)) };
}

// w16-b3 start
// One matched student's week for the weekly parent report (W16-B3): the days marked present (or late) of the days
// marked, and the results the school published for the student's class in those days, as the guardian, only while the
// school holds the consent for the child's records; null otherwise. Counts and the exam's name only.
export type SchoolWeek = { presentDays: number; markedDays: number; results: { exam: string; percent: number | null }[] };
export async function readSchoolWeek(claims: Claims, linkId: string, studentId: string, from: string, to: string): Promise<SchoolWeek | null> {
  return withGuardianContext(claims, linkId, async (db, link) => {
    if (!(await consented(db, link.schoolId, studentId))) return null;
    const days = (
      await db.query(
        `select (count(*) filter (where status::text in ('present', 'late')))::int as present, count(*)::int as marked
           from attendance where student_id = $1 and date >= $2::date and date <= $3::date`,
        [studentId, from, to]
      )
    ).rows[0] as { present: number; marked: number } | undefined;
    const results = (await publishedResults(db, studentId)).filter((r) => r.publishedOn >= from && r.publishedOn <= to).map((r) => ({ exam: r.exam, percent: r.overall.percent }));
    return { presentDays: Number(days?.present ?? 0), markedDays: Number(days?.marked ?? 0), results };
  });
}
// w16-b3 end

// Whether the child's own view has results or coming papers to show (C351): a result of the child's is published, or
// a paper is coming. Two small reads, as the guardian.
async function hasOwnResults(db: Sql, studentId: string): Promise<boolean> {
  const published = (
    await db.query(`select 1 from public.guardian_child_publications() where student_id = $1 limit 1`, [studentId])
  ).rows[0];
  if (published) return true;
  return Boolean((await db.query(`select 1 from public.guardian_exam_schedule() where student_id = $1 limit 1`, [studentId])).rows[0]);
}

// What one student's class covered today (C335, L10): the teacher's record, taught or in part, never delayed or not
// taught, never the teacher's note. In the guardian's session the school's rules (school_link_tonight.sql) let through
// only the guardian's own consented children's classes; the join keeps it to this child's class and school.
// Slice 3 (docs/48): the tutor's view of school for one linked child (SchoolStudyBrain), as the guardian, only while the
// school holds the consent for the child's records; null otherwise. Bounded: 12 missed topics, 15 recent ones.
export const BRAIN_MISSED_DAYS = 14;
export const BRAIN_RECENT_DAYS = 7;
export const BRAIN_NEEDS_WORK_BELOW = 50;
export async function readStudyBrain(claims: Claims, linkId: string, studentId: string, today = indiaDate()): Promise<SchoolStudyBrain | null> {
  return withGuardianContext(claims, linkId, async (db, link) => {
    if (!(await consented(db, link.schoolId, studentId))) return null;
    const student = (await db.query(`select 1 from students where student_id = $1 and status = 'active'`, [studentId])).rows[0];
    if (!student) return null;
    const mark = (await db.query(`select status::text as status from attendance where student_id = $1 and date = $2::date limit 1`, [studentId, today])).rows[0] as { status: string } | undefined;
    const m = mark?.status === 'on_leave' ? 'leave' : mark?.status;
    const dated = async (sql: string, params: unknown[]): Promise<SchoolDatedTopic[]> =>
      ((await db.query(sql, params)).rows as { date: string; subject: string | null; topic: string | null; chapter: string | null }[])
        .filter((r) => r.subject && r.topic)
        .map((r) => ({ date: r.date, subject: r.subject as string, topic: r.topic as string, chapter: r.chapter }));
    // The school's own syllabus topic first (catalogue words), the teacher's typed topic only when none was picked.
    const TAUGHT = `select p.date::text as date, sub.name as subject, coalesce(u.topic, nullif(btrim(p.topic), '')) as topic, u.chapter
                      from students s
                      join syllabus_progress p on p.school_id = s.school_id and p.class_id = s.class_id and p.status in ('taught', 'partial')
                      left join syllabus_units u on u.school_id = p.school_id and u.unit_id = p.unit_id
                      left join subjects sub on sub.school_id = p.school_id and sub.subject_id = p.subject_id`;
    const missed = await dated(
      `${TAUGHT}
        join attendance a on a.student_id = s.student_id and a.date = p.date and a.status::text in ('absent', 'leave', 'on_leave')
       where s.student_id = $1 and p.date < $2::date and p.date >= $2::date - $3::int
       order by p.date desc, sub.name limit 12`,
      [studentId, today, BRAIN_MISSED_DAYS]
    );
    const recent = await dated(
      `${TAUGHT}
       where s.student_id = $1 and p.date < $2::date and p.date >= $2::date - $3::int
       order by p.date desc, sub.name limit 15`,
      [studentId, today, BRAIN_RECENT_DAYS]
    );
    const results = (await publishedResults(db, studentId)).sort((a, b) => b.publishedOn.localeCompare(a.publishedOn)).slice(0, 2);
    const needsWork = results.flatMap((r) =>
      r.subjects.filter((x) => x.percent !== null && x.percent < BRAIN_NEEDS_WORK_BELOW).map((x) => ({ subject: x.name, percent: Math.round(x.percent as number), exam: r.exam, publishedOn: r.publishedOn }))
    );
    return { today: { date: today, mark: (m === 'present' || m === 'absent' || m === 'late' || m === 'leave' ? m : null) as SchoolDayMark | null, taught: await taughtToday(db, studentId, today) }, missed, recent, needsWork };
  });
}

async function taughtToday(db: Sql, studentId: string, today: string): Promise<SchoolTaught[]> {
  const { rows } = await db.query(
    `select sub.name as subject, coalesce(nullif(btrim(p.topic), ''), u.topic) as topic, u.chapter
       from students s
       join syllabus_progress p on p.school_id = s.school_id and p.class_id = s.class_id
       left join syllabus_units u on u.school_id = p.school_id and u.unit_id = p.unit_id
       left join subjects sub on sub.school_id = p.school_id and sub.subject_id = p.subject_id
      where s.student_id = $1 and p.date = $2::date and p.status in ('taught', 'partial')
      order by sub.name, p.created_at`,
    [studentId, today]
  );
  return (rows as { subject: string | null; topic: string | null; chapter: string | null }[])
    .filter((r) => r.subject && r.topic)
    .map((r) => ({ subject: r.subject as string, topic: r.topic as string, chapter: r.chapter }));
}

// One linked student's class syllabus, as the school published it (syllabus_units), subject by subject; nothing without
// the school's consent for the student.
export async function readSchoolSyllabus(claims: Claims, linkId: string, studentId: string, today = indiaDate()): Promise<SchoolSyllabus> {
  return withGuardianContext(claims, linkId, async (db, link) => {
    if (!(await consented(db, link.schoolId, studentId))) return { subjects: [], tonight: [] };
    const rows = (
      await db.query(
        `select sub.name as subject, u.chapter, u.topic
           from students s
           join syllabus_units u on u.class_id = s.class_id and u.school_id = s.school_id
           join subjects sub on sub.subject_id = u.subject_id
          where s.student_id = $1
          order by sub.name, u.position`,
        [studentId]
      )
    ).rows as { subject: string; chapter: string; topic: string }[];
    const subjects: SchoolSyllabus['subjects'] = [];
    for (const r of rows) {
      let s = subjects.find((x) => x.name === r.subject);
      if (!s) subjects.push((s = { name: r.subject, chapters: [] }));
      let c = s.chapters.find((x) => x.title === r.chapter);
      if (!c) s.chapters.push((c = { title: r.chapter, topics: [] }));
      c.topics.push(r.topic);
    }
    return { subjects, tonight: await taughtToday(db, studentId, today) };
  });
}

// C666: the days of a consented student's coming papers, from today, for the parent's connected assistant: the subject and
// the day only, never the exam's name (a school may put its own in it) or the seat number.
export async function readExamDates(claims: Claims, linkId: string, studentId: string, today: string): Promise<{ subject: string; date: string }[]> {
  return withGuardianContext(claims, linkId, async (db, link) => {
    if (!(await consented(db, link.schoolId, studentId))) return [];
    return (await examSchedule(db, studentId)).filter((p) => p.date >= today).map((p) => ({ subject: p.subject, date: p.date }));
  });
}

// C561: the ids of the books the linked student's school reads for the student's own class (a publisher's book in place of
// the board's), read as the guardian (school_books_no_parent lets a guardian read the books of their own children's
// school). Only for a consented child.
export async function readSchoolBooks(claims: Claims, linkId: string, studentId: string): Promise<string[]> {
  return withGuardianContext(claims, linkId, async (db, link) => {
    if (!(await consented(db, link.schoolId, studentId))) return [];
    const cls = (await db.query(`select c.grade, c.name from students s join classes c on c.school_id = s.school_id and c.class_id = s.class_id where s.student_id = $1`, [studentId])).rows[0] as
      | { grade: string | null; name: string }
      | undefined;
    const level = cls ? classLevelOf(cls.grade, cls.name) : null;
    if (level === null) return [];
    const rows = (await db.query(`select book_id from school_books where class_level = $1 order by subject`, [level])).rows as { book_id: string }[];
    return rows.map((r) => r.book_id);
  });
}

// W16-A3 begin
// The Tutor Hall's school part (W16-A3): the school's own tutors that are on, and the platform tutors it switched off, for
// a guardian with at least one consented child. Read as the guardian through public.school_tutors_for_guardian(), which
// decides every row; a link the school closed meanwhile is SchoolLinkGoneError. No voice, no author: name, subject,
// style, language and tint only.
export async function readSchoolTutors(claims: Claims, linkId: string): Promise<SchoolTutors> {
  return withGuardianContext(claims, linkId, async (db) => {
    const { rows } = await db.query(`select tutor_id, platform_key, name, subject, style, language, tint, enabled, school_name from public.school_tutors_for_guardian()`);
    const all = rows as { tutor_id: string; platform_key: string | null; name: string | null; subject: string | null; style: string | null; language: 'en' | 'hi' | 'both' | null; tint: SchoolTutors['tutors'][number]['tint'] | null; enabled: boolean; school_name: string }[];
    return {
      schoolName: all[0]?.school_name ?? '',
      tutors: all
        .filter((r) => r.platform_key === null && r.enabled && r.name && r.style && r.language && r.tint)
        .map((r) => ({ id: r.tutor_id, name: r.name as string, subject: r.subject, style: r.style as string, language: r.language as 'en' | 'hi' | 'both', tint: r.tint as SchoolTutors['tutors'][number]['tint'] })),
      hiddenPlatform: all.filter((r) => r.platform_key !== null && !r.enabled).map((r) => r.platform_key as string),
    };
  });
}
// w16-a3 end
// W20-E start
// Parent-teacher meetings from the Family app (H5), as the guardian: src/lib/school-link/ptm.ts.
export { bookFamilySlot, cancelFamilyBooking, familyPtmFeed, familyPtmFor, type FamilyBookResult, type FamilyCancelResult, type GuardianPtm, type GuardianPtmBooked } from './ptm';
// W20-E end
// W21-M7 start
// Certificate requests from the Family app, as the guardian: src/lib/school-link/certificates.ts.
export { familyCertificateLink, familyCertificatesFeed, familyCertificatesFor, openFamilyCertificate, requestFamilyCertificate, type FamilyCertificateResult, type GuardianRequest, type OpenedFile } from './certificates';
// W21-M7 end

// C669: the running improvement groups (the one-month pilot) of the guardian's own children, so the family app can ask the
// parent once and show the weekly tap. Which child, the subject and the dates only: no test, mark or other child.
export type PracticeGroup = { studentId: string; groupId: string; subject: string; startsOn: string; endsOn: string };
export async function readPracticeGroups(claims: Claims, linkId: string): Promise<PracticeGroup[]> {
  return withGuardianContext(claims, linkId, async (db) => {
    const { rows } = await db.query(`select student_id, group_id, subject, starts_on::text as starts_on, ends_on::text as ends_on from public.guardian_improvement_groups()`);
    return (rows as Record<string, string>[]).map((r) => ({ studentId: r.student_id, groupId: r.group_id, subject: r.subject, startsOn: r.starts_on, endsOn: r.ends_on }));
  });
}
