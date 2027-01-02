import { withFamilyContext, type FamilyClaims } from './db';
import { activeChild, listChildren } from './children';
import { consentState } from './consent';
import type { PoolClient } from 'pg';
import { subjectUnder } from '@/lib/contracts/subject-names';
import type { Subject } from '@/lib/contracts/subjects';
import type { SchoolProgress } from '@/lib/contracts/progress-report';
import type { SchoolFeeClaimResult, SchoolFeePay, SchoolFeeReminder, SchoolFees, SchoolTutors } from '@/lib/contracts/school-link';
import type { EventAnswer, LeaveReason, LinkedSchool, PulseAnswer, SchoolCheckedPaper, SchoolDayMark, SchoolExamPaper, SchoolResult, SchoolStudyBrain, SchoolSyllabus, SchoolTaught, TellSchool } from '@/lib/contracts/school-link';
import {
  answerPulse,
  readStudyBrain,
  bookFamilySlot,
  cancelFamilyBooking,
  familyCertificateLink,
  familyCertificatesFeed,
  familyCertificatesFor,
  familyPtmFeed,
  familyPtmFor,
  openFamilyCertificate,
  answerEvent,
  raiseComplaint,
  readTold,
  takeBackLeave,
  tellLeave,
  type ComplaintResult,
  type LeaveResult,
  requestFamilyCertificate,
  type FamilyCertificateResult,
  type GuardianRequest,
  type OpenedFile,
  claimFamilyPayment,
  readFamilyFees,
  readFeeReminderFeed,
  startFamilyPayment,
  type FamilyBookResult,
  type FamilyCancelResult,
  type GuardianPtm,
  type GuardianPtmBooked,
  PictureUnavailableError,
  childrenSeeResults,
  readChildSchoolResults,
  readLinkedSchool,
  readSchoolNews,
  readSchoolNoticeFeed,
  readSchoolPagePicture,
  readSchoolPaper,
  readSchoolProgress,
  readSchoolReportCard,
  readSchoolHpc,
  ReportCardUnavailableError,
  readSchoolSyllabus,
  readSchoolBooks,
  readExamDates,
  readSchoolTutors,
  readPracticeGroups,
  type PracticeGroup,
  readSchoolToday,
  readSchoolWeek,
  redeemConnectCode,
  requestFollowup,
  SchoolLinkGoneError,
  type FeedNotice,
  type FollowupRequestResult,
  type PulseAnswerResult,
  type SchoolNews,
  type SchoolNewsKind,
  type SchoolWeek,
} from '@/lib/school-link';

// The family's side of School Link (C230-AA; docs/family-app/03 §4): the links an account holds and which family child
// is which student. The school's records are read only through src/lib/school-link (as the guardian), never copied
// here. A family with no link keeps the whole standalone app; a link adds the school's part and unlinking takes it
// away in the same request, while the child's own learning stays.

type Sql = Pick<PoolClient, 'query'>;
type Claims = FamilyClaims;

export type FamilySchoolLink = { linkId: string; schoolId: string; linkedAt: string; children: { childId: string; studentId: string }[] };
// At most this many code tries a day per account, so a code cannot be guessed (8 characters of 32, single use).
export const CONNECT_TRIES_PER_DAY = 10;

export async function activeLinks(db: Sql, accountId: string): Promise<FamilySchoolLink[]> {
  const links = (
    await db.query(`select link_id, school_id, linked_at from family.school_links where account_id = $1 and revoked_at is null order by linked_at`, [accountId])
  ).rows as { link_id: string; school_id: string; linked_at: Date }[];
  if (links.length === 0) return [];
  const kids = (await db.query(`select link_id, child_id, student_id from family.child_links where account_id = $1`, [accountId])).rows as {
    link_id: string;
    child_id: string;
    student_id: string;
  }[];
  return links.map((l) => ({
    linkId: l.link_id,
    schoolId: l.school_id,
    linkedAt: new Date(l.linked_at).toISOString(),
    children: kids.filter((k) => k.link_id === l.link_id).map((k) => ({ childId: k.child_id, studentId: k.student_id })),
  }));
}

export type ConnectResult = { ok: true; linkId: string; schoolName: string; replaced: number } | { ok: false; reason: 'bad_code' | 'too_many_tries' };

// The parent enters the code the school gave them. A code is spent once; the same guardian linked twice keeps one link.
export async function connectSchool(db: Sql, accountId: string, typed: unknown, today: string): Promise<ConnectResult> {
  const tries = (
    await db.query(
      `insert into family.connect_attempts (account_id, tried_on, n) values ($1, $2, 1)
       on conflict (account_id, tried_on) do update set n = family.connect_attempts.n + 1 returning n`,
      [accountId, today]
    )
  ).rows[0] as { n: number };
  if (Number(tries.n) > CONNECT_TRIES_PER_DAY) return { ok: false, reason: 'too_many_tries' };
  const spent = await redeemConnectCode(db, accountId, typed);
  if (!spent) return { ok: false, reason: 'bad_code' };
  return { ok: true, linkId: spent.linkId, schoolName: spent.schoolName, replaced: spent.replaced };
}

// Which family child is which school child: the parent chooses, never a guess. `pairs` names every school child of
// the link; a null child leaves that school child unlinked. A family child is linked to one school child at most.
export async function setChildLinks(
  db: Sql,
  accountId: string,
  linkId: string,
  schoolStudentIds: readonly string[],
  pairs: readonly { studentId: string; childId: string | null }[]
): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'bad_request' }> {
  const link = (await db.query(`select 1 from family.school_links where link_id = $1 and account_id = $2 and revoked_at is null`, [linkId, accountId])).rows[0];
  if (!link) return { ok: false, reason: 'not_found' };
  const chosen = pairs.filter((p) => p.childId !== null) as { studentId: string; childId: string }[];
  if (pairs.some((p) => !schoolStudentIds.includes(p.studentId))) return { ok: false, reason: 'bad_request' };
  if (new Set(chosen.map((p) => p.childId)).size !== chosen.length || new Set(pairs.map((p) => p.studentId)).size !== pairs.length) return { ok: false, reason: 'bad_request' };
  const own = new Set(((await db.query(`select child_id from family.children where account_id = $1`, [accountId])).rows as { child_id: string }[]).map((r) => r.child_id));
  if (chosen.some((p) => !own.has(p.childId))) return { ok: false, reason: 'bad_request' };
  await db.query(`delete from family.child_links where link_id = $1 and account_id = $2`, [linkId, accountId]);
  // A family child linked under another link of this account moves to this one (the parent chose it here).
  if (chosen.length) await db.query(`delete from family.child_links where account_id = $1 and child_id = any($2::uuid[])`, [accountId, chosen.map((p) => p.childId)]);
  for (const p of chosen) {
    await db.query(`insert into family.child_links (child_id, link_id, account_id, student_id) values ($1, $2, $3, $4)`, [p.childId, linkId, accountId, p.studentId]);
  }
  return { ok: true };
}

// The family ends a link: the school's part disappears at once; the children's own learning stays.
export async function unlinkSchool(db: Sql, accountId: string, linkId: string): Promise<boolean> {
  const closed = (
    await db.query(`update family.school_links set revoked_at = now(), revoked_by = 'family' where link_id = $1 and account_id = $2 and revoked_at is null returning 1`, [linkId, accountId])
  ).rows[0];
  if (!closed) return false;
  await db.query(`delete from family.child_links where link_id = $1 and account_id = $2`, [linkId, accountId]);
  return true;
}

// Read the school's part, as the guardian. A link the school closed meanwhile reads as gone (null), never as an error.
export async function linkedSchool(claims: Claims, linkId: string, matched: readonly string[] = []): Promise<LinkedSchool | null> {
  try {
    return await readLinkedSchool(claims, linkId, { matched });
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// C685: what /family/school shows without the parent PIN: the school's part for the one child using the app now, as the
// guardian. A child may be holding this phone, so results never come with it: `results` only says where they open,
// 'open' while the school lets children see their own (the child's results page, as before), 'pin' while it does not (the
// parent area), null with none published. The child's fees, meetings and daily message each have their own route.
export type OpenSchool = { linkId: string; schoolName: string; child: Omit<LinkedSchool['children'][number], 'results'>; results: 'open' | 'pin' | null };
export async function schoolWithoutPin(claims: Claims, links: readonly FamilySchoolLink[], childId: string): Promise<OpenSchool[]> {
  const out: OpenSchool[] = [];
  for (const l of links) {
    const studentId = l.children.find((c) => c.childId === childId)?.studentId;
    if (!studentId) continue;
    const school = await linkedSchool(claims, l.linkId, [studentId]);
    const own = school?.children.find((c) => c.studentId === studentId);
    if (!school || !own) continue;
    const { results, ...child } = own;
    // The school's own setting decides, for a child who has left too (C712), as on the child's results page.
    const open = !!results && results.length > 0 && (await childrenSeeResults(l.schoolId));
    out.push({ linkId: l.linkId, schoolName: school.schoolName, child, results: !results || results.length === 0 ? null : open ? 'open' : 'pin' });
  }
  return out;
}

// W14-G: the school's numbers for the parent area's Overview, from the same read the School tab uses (linkedSchool), so
// nothing new is stored or asked of the school. Only the guardian's own children appear (the read decides), and a
// family with no school link gets an empty list. Homework and results come only for a child this app has matched.
export type SchoolOverviewRow = {
  studentId: string;
  name: string;
  left: boolean;
  attendance: { present: number; marked: number } | null;
  dueMinor: number;
  results: number | null;
  homeworkDue: number | null;
};
export type SchoolOverview = { linkId: string; schoolName: string; children: SchoolOverviewRow[] };

export function schoolOverview(links: readonly { linkId: string; school: LinkedSchool }[], today: string): SchoolOverview[] {
  return links.map(({ linkId, school }) => ({
    linkId,
    schoolName: school.schoolName,
    // A child who has left is here only while something is owed (C712).
    children: school.children.filter((c) => !c.left || c.dueMinor > 0).map((c) => ({
      studentId: c.studentId,
      name: c.name,
      left: c.left !== null,
      attendance: c.markedDays > 0 ? { present: c.presentDays, marked: c.markedDays } : null,
      dueMinor: c.dueMinor,
      results: c.results ? c.results.length : null,
      homeworkDue: c.homework ? c.homework.filter((h) => h.done !== true && (h.due === null || h.due >= today)).length : null,
    })),
  }));
}

// The parent answers the school's Daily Pulse for a child this app has matched (C336). The database decides the rest:
// the guardian's own consented child, a message sent to the child's class in the last 24 hours, the school's consent for
// messages; a link the school closed meanwhile is not_found.
export async function answerSchoolPulse(
  claims: Claims,
  links: readonly FamilySchoolLink[],
  input: { linkId: string; studentId: string; pulseId: string; answer: PulseAnswer }
): Promise<PulseAnswerResult> {
  const matched = links.some((l) => l.linkId === input.linkId && l.children.some((c) => c.studentId === input.studentId));
  if (!matched) return 'not_found';
  try {
    return await answerPulse(claims, input.linkId, input.studentId, input.pulseId, input.answer);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return 'not_found';
    throw e;
  }
}

// The family child's matched school student, if any (the parent chose it; never a guess).
export function matchedStudent(links: readonly FamilySchoolLink[], childId: string): { linkId: string; studentId: string } | null {
  return links.flatMap((l) => l.children.filter((c) => c.childId === childId).map((c) => ({ linkId: l.linkId, studentId: c.studentId })))[0] ?? null;
}

// After a parent-teacher meeting (C337): the parent asks the child's teacher to follow up, in the school's own queue.
// Only for a child matched to a connected school's student; the database decides the rest (consent for messages).
export async function askSchoolFollowup(claims: Claims, links: readonly FamilySchoolLink[], childId: string): Promise<FollowupRequestResult> {
  const m = matchedStudent(links, childId);
  if (!m) return 'not_found';
  try {
    return await requestFollowup(claims, m.linkId, m.studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return 'not_found';
    throw e;
  }
}

// A matched child's day at school, for the child's home: null when not matched, gone, or without the school's consent.
export async function schoolTodayFor(
  claims: Claims,
  links: readonly FamilySchoolLink[],
  childId: string,
  opts: { withResults?: boolean } = {}
): Promise<{ schoolName: string; today: SchoolDayMark | null; tonight: SchoolTaught[]; myResults: boolean } | null> {
  const m = links.flatMap((l) => l.children.filter((c) => c.childId === childId).map((c) => ({ linkId: l.linkId, studentId: c.studentId })))[0];
  if (!m) return null;
  try {
    return await readSchoolToday(claims, m.linkId, m.studentId, undefined, opts);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// Slice 3 (docs/48): the tutor's view of school for a matched child: null when not matched, gone, or without the
// school's consent. Topics and dates only (SchoolStudyBrain).
export async function studyBrainFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string): Promise<SchoolStudyBrain | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await readStudyBrain(claims, m.linkId, m.studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// C669: the running improvement groups of the children matched to the account's schools. A school that closed its link
// meanwhile has none.
export type FamilyPracticeGroup = PracticeGroup & { childId: string };
export async function practiceGroupsFor(claims: Claims, links: readonly FamilySchoolLink[]): Promise<FamilyPracticeGroup[]> {
  const out: FamilyPracticeGroup[] = [];
  for (const l of links.filter((x) => x.children.length > 0)) {
    const groups = await readPracticeGroups(claims, l.linkId).catch((e) => {
      if (e instanceof SchoolLinkGoneError) return [];
      throw e;
    });
    for (const g of groups) for (const c of l.children) if (c.studentId === g.studentId) out.push({ ...g, childId: c.childId });
  }
  return out;
}

export async function schoolSyllabusFor(claims: Claims, linkId: string, studentId: string): Promise<SchoolSyllabus | null> {
  try {
    return await readSchoolSyllabus(claims, linkId, studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// C561: the school books of a linked child: the ids of the books the child's school reads for the child's own class
// (src/lib/family/books.ts picks them over the board's book). Empty for a child with no school link, a link the school
// closed, or a child not yet consented.
export async function schoolBooksFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string): Promise<string[]> {
  const m = links.flatMap((l) => l.children.filter((c) => c.childId === childId).map((c) => ({ linkId: l.linkId, studentId: c.studentId })))[0];
  if (!m) return [];
  try {
    return await readSchoolBooks(claims, m.linkId, m.studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return [];
    throw e;
  }
}

// C666: the days of the matched child's coming papers; empty when the school closed the link.
export async function examDatesFor(claims: Claims, link: { linkId: string; studentId: string }, today: string): Promise<{ subject: string; date: string }[]> {
  try {
    return await readExamDates(claims, link.linkId, link.studentId, today);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return [];
    throw e;
  }
}

// The school books of the child a family request is for (the chosen child, as activeChild picks it), read once before
// the request's own transaction: the family's links, then the school's books as the guardian. Empty with no link.
export async function requestSchoolBooks(claims: Claims, chosen: string | undefined): Promise<string[]> {
  const got = await withFamilyContext(claims, async (db) => {
    const links = await activeLinks(db, claims.accountId);
    if (links.length === 0) return null;
    const child = activeChild(await listChildren(db, claims.accountId), chosen);
    return child ? { links, childId: child.childId } : null;
  });
  return got ? schoolBooksFor(claims, got.links, got.childId) : [];
}

// Slice 3 (docs/48): the school part of the Student Daily Brain for the child a family request is for, read once before
// the request's own transaction, as requestSchoolBooks does. Null with no link, a link the school closed, no school
// consent, or no parent's yes to school_link (C617).
export async function requestStudyBrain(claims: Claims, chosen: string | undefined): Promise<SchoolStudyBrain | null> {
  const got = await withFamilyContext(claims, async (db) => {
    if (!(await consentState(db, claims.accountId)).school_link) return null;
    const links = await activeLinks(db, claims.accountId);
    if (links.length === 0) return null;
    const child = activeChild(await listChildren(db, claims.accountId), chosen);
    return child ? { links, childId: child.childId } : null;
  });
  return got ? studyBrainFor(claims, got.links, got.childId) : null;
}

// A school names its subjects in its own words ("Maths", "SST", "गणित", "English II"); the app's subject ids are fixed.
// They match by the platform's one table of names (src/lib/contracts/subject-names.ts); anything else is not guessed.
export const schoolSubjectIs = (schoolName: string, subjectId: string): boolean => subjectUnder(schoolName) === subjectId;

// The app's own subject for a school subject's name, when they match (for its colour and its name in the family's
// language); null otherwise, never guessed.
export const appSubjectFor = (schoolName: string): Subject | null => subjectUnder(schoolName);

// The school syllabus a child matched to a school student reads in Study, for one of the app's subjects; null when the
// child is not matched, the link is gone, or the school has no units for that subject. `links` come from activeLinks()
// in the family's own transaction, read before this (one connection at a time).
export async function schoolChaptersFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string, subjectId: string): Promise<{ title: string; topics: string[] }[] | null> {
  return (await schoolStudyFor(claims, links, childId, subjectId)).chapters;
}

// For Study, one read: the syllabus of the school a child is matched in (null when not matched, or the link is gone).
export async function childSchoolSyllabus(claims: Claims, links: readonly FamilySchoolLink[], childId: string): Promise<SchoolSyllabus | null> {
  const m = links.flatMap((l) => l.children.filter((c) => c.childId === childId).map((c) => ({ linkId: l.linkId, studentId: c.studentId })))[0];
  return m ? schoolSyllabusFor(claims, m.linkId, m.studentId) : null;
}

// The app's subjects the school wrote chapters for or taught today (C720): each gets its tab, whatever the child's board lists.
export const schoolSyllabusSubjects = (syllabus: SchoolSyllabus | null): Subject[] => [
  ...new Set([...(syllabus?.subjects ?? []).filter((x) => x.chapters.length > 0).map((x) => x.name), ...(syllabus?.tonight ?? []).map((t) => t.subject)].flatMap((name) => subjectUnder(name) ?? [])),
];

// One subject of it: the school's chapters (null when none), and what the class covered today in it for tonight's practice
// (C335, L10; empty when nothing). A subject the school teaches in parts (Algebra, Geometry) shows every part's chapters,
// each under the school's own name for the part.
export function schoolStudyOf(syllabus: SchoolSyllabus | null, subjectId: string): { chapters: { title: string; topics: string[] }[] | null; tonight: SchoolTaught[] } {
  const parts = (syllabus?.subjects ?? []).filter((x) => x.chapters.length > 0 && schoolSubjectIs(x.name, subjectId));
  const chapters = parts.flatMap((x) => (parts.length > 1 ? x.chapters.map((c) => ({ ...c, title: `${x.name}: ${c.title}` })) : x.chapters));
  return { chapters: chapters.length > 0 ? chapters : null, tonight: (syllabus?.tonight ?? []).filter((t) => schoolSubjectIs(t.subject, subjectId)) };
}

export async function schoolStudyFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string, subjectId: string) {
  return schoolStudyOf(await childSchoolSyllabus(claims, links, childId), subjectId);
}

// ---- what is new from the school, and what the parent hears of (M3-8a, C338) ------------------------------------------

export const NEWS_KINDS: readonly SchoolNewsKind[] = ['homework', 'notices', 'results'];
// The kinds a parent can turn off: the school's three, tonight's practice and plan (pushed in M3-8b), and the two Future
// tab messages (a deadline coming, something new for the child's class).
export const NOTIFY_KINDS = ['homework', 'notices', 'results', 'tonight', 'future_deadline', 'future_new'] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];
export type { SchoolNews, SchoolWeek };

export async function notifyOff(db: Sql, accountId: string): Promise<NotifyKind[]> {
  const { rows } = await db.query(`select kind from family.notify_off where account_id = $1`, [accountId]);
  return NOTIFY_KINDS.filter((k) => rows.some((r) => r.kind === k));
}

export async function setNotify(db: Sql, accountId: string, kind: NotifyKind, on: boolean): Promise<void> {
  if (on) await db.query(`delete from family.notify_off where account_id = $1 and kind = $2`, [accountId, kind]);
  else await db.query(`insert into family.notify_off (account_id, kind) values ($1, $2) on conflict do nothing`, [accountId, kind]);
}

export type SeenRow = { linkId: string; kind: SchoolNewsKind; seenAt: string };
export async function readSeen(db: Sql, accountId: string): Promise<SeenRow[]> {
  const { rows } = await db.query(`select link_id, kind, seen_at from family.school_seen where account_id = $1`, [accountId]);
  return (rows as { link_id: string; kind: SchoolNewsKind; seen_at: Date }[]).map((r) => ({ linkId: r.link_id, kind: r.kind, seenAt: new Date(r.seen_at).toISOString() }));
}

// The parent has looked at the school's part: everything up to now is seen, for the account's own open link only. `kinds`:
// only what the screen showed (C685: the page without the PIN shows no results).
export async function markSchoolSeen(db: Sql, accountId: string, linkId: string, kinds: readonly SchoolNewsKind[] = NEWS_KINDS): Promise<boolean> {
  const own = (await db.query(`select 1 from family.school_links where link_id = $1 and account_id = $2 and revoked_at is null`, [linkId, accountId])).rows[0];
  if (!own) return false;
  for (const kind of kinds) {
    await db.query(
      `insert into family.school_seen (account_id, link_id, kind, seen_at) values ($1, $2, $3, now()) on conflict (account_id, link_id, kind) do update set seen_at = excluded.seen_at`,
      [accountId, linkId, kind]
    );
  }
  return true;
}

// What is new from the connected schools for the matched children, kind by kind, leaving out the kinds the parent
// turned off. A kind never looked at counts from when the link was made, so a new link does not arrive with a pile.
export async function schoolNewsFor(claims: Claims, links: readonly FamilySchoolLink[], seen: readonly SeenRow[], off: readonly NotifyKind[]): Promise<SchoolNews & { total: number }> {
  const sum: SchoolNews = { homework: 0, notices: 0, results: 0 };
  for (const l of links) {
    if (!l.children.length) continue;
    const since = Object.fromEntries(NEWS_KINDS.map((k) => [k, seen.find((x) => x.linkId === l.linkId && x.kind === k)?.seenAt ?? l.linkedAt])) as Record<SchoolNewsKind, string>;
    try {
      const n = await readSchoolNews(claims, l.linkId, l.children.map((c) => c.studentId), since);
      for (const k of NEWS_KINDS) if (!off.includes(k)) sum[k] += n[k];
    } catch (e) {
      if (!(e instanceof SchoolLinkGoneError)) throw e;
    }
  }
  return { ...sum, total: sum.homework + sum.notices + sum.results };
}

// The notices the connected schools sent in the last days to the matched children's classes, newest first, each with the
// school's name and the notice's own words (W14-J), as the guardian: the school's own rules and consent decide every
// row. Left out when the parent turned notices off, and for a link the school has closed.
export const NOTICE_FEED_DAYS = 14;
export async function schoolNoticesFor(claims: Claims, links: readonly FamilySchoolLink[], off: readonly NotifyKind[]): Promise<FeedNotice[]> {
  if (off.includes('notices')) return [];
  const out: FeedNotice[] = [];
  for (const l of links) {
    if (!l.children.length) continue;
    try {
      out.push(...(await readSchoolNoticeFeed(claims, l.linkId, l.children.map((c) => c.studentId), NOTICE_FEED_DAYS)));
    } catch (e) {
      if (!(e instanceof SchoolLinkGoneError)) throw e;
    }
  }
  return out.sort((a, b) => b.sentAt.localeCompare(a.sentAt)).slice(0, 5);
}

// One link's news since the given times, as the guardian (the push job, M3-8b, C339); null when the school closed the
// link meanwhile.
export async function readSchoolNewsFor(claims: Claims, link: FamilySchoolLink, since: Record<SchoolNewsKind, string>): Promise<SchoolNews | null> {
  try {
    return await readSchoolNews(claims, link.linkId, link.children.map((c) => c.studentId), since);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// ---- Checked papers and the exam timetable (AI answer-sheet marking, C351) --------------------------------------------

export { PictureUnavailableError };

// One checked paper of a family child matched to a school student: as the guardian, in the parent area (parentView) or
// the child's own view, which also needs the school to let children see their results. null when the child is not
// matched, the link is gone, or the paper is not one the family may open.
export async function schoolPaperFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string, paperId: string, as: { childView: boolean }): Promise<SchoolCheckedPaper | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await readSchoolPaper(claims, m.linkId, m.studentId, paperId, as);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// The child's own results and coming papers (child mode): null when not matched, gone, or not allowed by the school.
export async function childResultsFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string): Promise<{ results: SchoolResult[]; examSchedule: SchoolExamPaper[] } | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await readChildSchoolResults(claims, m.linkId, m.studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// w16-b3 start
// A family child's school week for the weekly parent report (W16-B3): attendance days and the results published, as the
// guardian; null when the child is not matched, the link is gone or the school holds no consent.
export async function schoolWeekFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string, from: string, to: string): Promise<SchoolWeek | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await readSchoolWeek(claims, m.linkId, m.studentId, from, to);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}
// w16-b3 end

// A family child's progress report (AJ-5) in the parent area (parentView) or the child's own view, which also needs the
// school to let children see their results: the child's published exams of the current session whose report cards and
// progress reports the office made, by exam type. null when the child is not matched, the link is gone, or not allowed.
export async function schoolProgressFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string, as: { childView: boolean }): Promise<SchoolProgress | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await readSchoolProgress(claims, m.linkId, m.studentId, as);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// A page picture of a checked script (the page route). The family's own links are tried in turn, each for its matched
// students only; in the child's own view (`childId`), only that child's student, and only while the school lets
// children see their results. null when no link of this family may see the page.
export async function schoolPagePicture(claims: Claims, links: readonly FamilySchoolLink[], pageId: string, as: { childId: string | null }): Promise<Uint8Array | null> {
  for (const l of links) {
    const students = l.children.filter((c) => as.childId === null || c.childId === as.childId).map((c) => c.studentId);
    if (!students.length) continue;
    try {
      const bytes = await readSchoolPagePicture(claims, l.linkId, students, pageId, { childView: as.childId !== null });
      if (bytes) return bytes;
    } catch (e) {
      if (!(e instanceof SchoolLinkGoneError)) throw e;
    }
  }
  return null;
}

// A family child's report card of one published exam (W14-F): the file the school made when it published the class,
// read as the guardian, for this family's own matched child only. In the child's own view, only while the school lets
// children see their results. null when the child is not matched, the link is gone, or there is no such card.
export { ReportCardUnavailableError };
export async function schoolReportCardFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string, examId: string, as: { childView: boolean }): Promise<{ bytes: Uint8Array; fileName: string } | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await readSchoolReportCard(claims, m.linkId, m.studentId, examId, as);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// W21-M4: a family child's Holistic Progress Card of the school's current session, the file the school made when it
// published the class's cards, read as the guardian for this family's own matched child only; in the child's own view,
// only while the school lets children see their results. null when not matched, the link is gone, or there is none.
export async function schoolHpcFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string, as: { childView: boolean }): Promise<{ bytes: Uint8Array; fileName: string } | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await readSchoolHpc(claims, m.linkId, m.studentId, as);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// ---- the Tutor Hall's school part (W16-A3) ---------------------------------------------------------------------------------

// What each of the family's linked schools adds to the Tutor Hall: its own tutors that are on, and the platform tutors it
// switched off. As the guardian, so the school's rules and the consent for a child decide; a link the school closed
// meanwhile adds nothing. One school at a time.
export async function schoolTutorsFor(claims: Claims, links: readonly FamilySchoolLink[]): Promise<SchoolTutors[]> {
  const out: SchoolTutors[] = [];
  for (const l of links) {
    try {
      const got = await readSchoolTutors(claims, l.linkId);
      if (got.tutors.length > 0 || got.hiddenPlatform.length > 0) out.push(got);
    } catch (e) {
      if (!(e instanceof SchoolLinkGoneError)) throw e;
    }
  }
  return out;
}

// W20-E start
// ---- Parent-teacher meetings (H5) ---------------------------------------------------------------------------------------
// The meetings of a school child's class that the guardian may book, a booking and its cancellation, as the guardian of
// one of the account's own links (withGuardianContext checks the link is this account's and open). null / not_found when
// the school closed the link meanwhile. The confirmation and the day-before reminder go to the account's own email.
export type { GuardianPtm, GuardianPtmBooked, FamilyBookResult, FamilyCancelResult };

export async function ptmNotifyFor(db: Sql, accountId: string): Promise<{ email: string | null; lang: 'en' | 'hi' }> {
  const a = (await db.query(`select email, ui_language from family.accounts where account_id = $1`, [accountId])).rows[0] as { email: string | null; ui_language: string } | undefined;
  const email = String(a?.email ?? '').trim();
  return { email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null, lang: a?.ui_language === 'hi' ? 'hi' : 'en' };
}

export async function schoolPtmFor(claims: Claims, linkId: string, studentId: string): Promise<GuardianPtm[] | null> {
  try {
    return await familyPtmFor(claims, linkId, studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

export async function bookSchoolPtm(claims: Claims, linkId: string, input: { studentId: string; slotId: string }, notify: { email: string | null; lang: 'en' | 'hi' }): Promise<FamilyBookResult> {
  try {
    return await bookFamilySlot(claims, linkId, input, notify);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return { ok: false, reason: 'not_found' };
    throw e;
  }
}

export async function cancelSchoolPtm(claims: Claims, linkId: string, bookingId: string): Promise<FamilyCancelResult> {
  try {
    return await cancelFamilyBooking(claims, linkId, bookingId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return { ok: false, reason: 'not_found' };
    throw e;
  }
}

// The family child's bookings still to come, for the notifications feed (left out when the parent turned notices off).
export async function schoolPtmFeedFor(claims: Claims, links: readonly FamilySchoolLink[], off: readonly NotifyKind[]): Promise<GuardianPtmBooked[]> {
  if (off.includes('notices')) return [];
  const out: GuardianPtmBooked[] = [];
  for (const l of links) {
    if (!l.children.length) continue;
    try {
      out.push(...(await familyPtmFeed(claims, l.linkId, l.children.map((c) => c.studentId))));
    } catch (e) {
      if (!(e instanceof SchoolLinkGoneError)) throw e;
    }
  }
  return out;
}
// W20-E end

// ---- fees (W20-A, H1) --------------------------------------------------------------------------------------------------

// A matched child's fees as the guardian: the dues with their concession, the receipts, and how to pay by UPI. null when
// the child is not matched, the link is gone, or the school does not show the child to this guardian.
export async function schoolFeesFor(claims: Claims, links: readonly FamilySchoolLink[], childId: string): Promise<SchoolFees | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await readFamilyFees(claims, m.linkId, m.studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// "Pay by UPI" for a matched child: the family's payment link at the school (made when there is none). null as above,
// or when the school does not take UPI to its own account, or nothing is owed.
export async function schoolFeesPay(claims: Claims, links: readonly FamilySchoolLink[], childId: string): Promise<SchoolFeePay | null> {
  const m = matchedStudent(links, childId);
  if (!m) return null;
  try {
    return await startFamilyPayment(claims, m.linkId, m.studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

// "I have paid" with the UPI reference: a claim the school checks in its own bank before anything is credited.
export async function schoolFeesClaim(claims: Claims, links: readonly FamilySchoolLink[], childId: string, utr: string): Promise<SchoolFeeClaimResult> {
  const m = matchedStudent(links, childId);
  if (!m) return 'not_found';
  try {
    return await claimFamilyPayment(claims, m.linkId, m.studentId, utr);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return 'not_found';
    throw e;
  }
}

// The fee reminders the schools sent these matched children's families in the last days, for the feed (newest first).
// Left out with the school's notices when the parent turned notices off.
export const FEE_REMINDER_FEED_DAYS = 14;
export async function schoolFeeRemindersFor(claims: Claims, links: readonly FamilySchoolLink[], off: readonly NotifyKind[]): Promise<SchoolFeeReminder[]> {
  if (off.includes('notices')) return [];
  const out: SchoolFeeReminder[] = [];
  for (const l of links) {
    if (!l.children.length) continue;
    try {
      out.push(...(await readFeeReminderFeed(claims, l.linkId, l.children.map((c) => c.studentId), FEE_REMINDER_FEED_DAYS)));
    } catch (e) {
      if (!(e instanceof SchoolLinkGoneError)) throw e;
    }
  }
  return out.sort((a, b) => b.sentOn.localeCompare(a.sentOn)).slice(0, 3);
}

// W21-M7 start
// ---- Certificate requests (docs/42, Documents) ---------------------------------------------------------------------------
// A guardian asks for a certificate for their own child, sees where it stands, and downloads it by a signed, expiring,
// once-only link, all as the guardian of one of the account's own links. null / not_found when the school closed the
// link meanwhile.
export type { FamilyCertificateResult, GuardianRequest, OpenedFile };

export async function schoolCertificatesFor(claims: Claims, linkId: string, studentId: string): Promise<GuardianRequest[] | null> {
  try {
    return await familyCertificatesFor(claims, linkId, studentId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

export async function requestSchoolCertificate(claims: Claims, linkId: string, input: { studentId: string; kind: unknown; reason: unknown }): Promise<FamilyCertificateResult> {
  try {
    return await requestFamilyCertificate(claims, linkId, input);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return { ok: false, reason: 'not_found' };
    throw e;
  }
}

export async function schoolCertificateLink(claims: Claims, linkId: string, requestId: string): Promise<{ url: string; minutes: number } | null> {
  try {
    return await familyCertificateLink(claims, linkId, requestId);
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return null;
    throw e;
  }
}

export async function openSchoolCertificate(claims: Claims, token: unknown): Promise<OpenedFile | 'bad' | 'gone' | 'unavailable'> {
  return openFamilyCertificate(claims, token);
}

// The family child's ready certificates, for the notifications feed (left out when the parent turned notices off).
export async function schoolCertificateFeedFor(claims: Claims, links: readonly FamilySchoolLink[], off: readonly NotifyKind[]): Promise<GuardianRequest[]> {
  if (off.includes('notices')) return [];
  const out: GuardianRequest[] = [];
  for (const l of links) {
    if (!l.children.length) continue;
    try {
      out.push(...(await familyCertificatesFeed(claims, l.linkId, l.children.map((c) => c.studentId))));
    } catch (e) {
      if (!(e instanceof SchoolLinkGoneError)) throw e;
    }
  }
  return out;
}
// W21-M7 end

// What a parent tells the school (C689), for a link still open; one the school or the family has closed is "not found".
async function whileLinked<T>(fn: () => Promise<T>): Promise<T | 'not_found'> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof SchoolLinkGoneError) return 'not_found';
    throw e;
  }
}
export const toldSchool = (claims: Claims, linkId: string, studentId: string): Promise<TellSchool | 'not_found'> => whileLinked(() => readTold(claims, linkId, studentId));
export const tellSchoolLeave = (claims: Claims, linkId: string, input: { studentId: string; from: string; to: string; reason: LeaveReason }): Promise<LeaveResult> => whileLinked(() => tellLeave(claims, linkId, input));
export const takeBackSchoolLeave = (claims: Claims, linkId: string, leaveId: string): Promise<'withdrawn' | 'not_found'> => whileLinked(() => takeBackLeave(claims, linkId, leaveId));
export const raiseSchoolComplaint = (claims: Claims, linkId: string, input: { studentId: string; text: string }): Promise<ComplaintResult> => whileLinked(() => raiseComplaint(claims, linkId, input));
export const answerSchoolEvent = (claims: Claims, linkId: string, input: { studentId: string; eventId: string; answer: EventAnswer }): Promise<'recorded' | 'not_found'> => whileLinked(() => answerEvent(claims, linkId, input));
