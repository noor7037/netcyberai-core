import type { PoolClient } from 'pg';
import { chronicList, familyNoticeBody } from '@/lib/attendance/chronic';
import { CHRONIC, type ChronicReason } from '@/lib/early-warning/chronic-absence';
import type { RuleCounts, RuleSettings } from '../catalog';

// Rule 1, version 1: a student absent 3 school days in a row (docs/29 section 3). The rule itself is the chronic absence
// rule's own (src/lib/early-warning/chronic-absence.ts, its "consecutive" reason, up to the latest day marked); this file
// only turns what it finds into the two things Automation may make:
//   - a CARD for the student's class teacher: "call or check on the child", with the days, one open card a student;
//   - a DRAFT to the family, from the same words the principal's "Tell the family" uses (familyNoticeBody), which WAITS
//     for the principal. The family is told once in CHRONIC.tellOnceInDays days for the same student: no draft when the
//     family was told that way, or a draft was made, in that time.
// A card closes when the student is no longer in a streak (back in school).

const KEY = 'absent_3_days';

export async function runAbsent3Days(db: PoolClient, ctx: { schoolId: string; today: string; settings: RuleSettings }): Promise<RuleCounts> {
  const { schoolId, today } = ctx;
  const counts: RuleCounts = { found: 0, cardsOpened: 0, cardsClosed: 0, draftsWritten: 0, draftsSkipped: 0, noClassTeacher: 0 };
  const streaks = (await chronicList(db, schoolId, today))
    .map((row) => ({ row, streak: row.reasons.find((r): r is Extract<ChronicReason, { kind: 'consecutive' }> => r.kind === 'consecutive') }))
    .filter((x) => x.streak !== undefined);
  counts.found = streaks.length;
  const ids = streaks.map((x) => x.row.studentId);

  // Back in school: the card is done.
  counts.cardsClosed = (await db.query(
    `update automation_cards set state = 'done', closed_at = now() where school_id = $1 and rule_key = $2 and state = 'open' and not (student_id = any ($3::uuid[])) returning card_id`,
    [schoolId, KEY, ids]
  )).rows.length;

  for (const { row, streak } of streaks) {
    if (!streak) continue;
    const teacher = (await db.query(`select class_teacher_id from classes where school_id = $1 and class_id = $2`, [schoolId, row.classId])).rows[0]?.class_teacher_id as string | null | undefined;
    if (!teacher) counts.noClassTeacher += 1;
    // The days themselves: the latest absent marks up to the day the streak ended on.
    const dates = (await db.query(
      `select date::text as d from attendance where school_id = $1 and student_id = $2 and status = 'absent' and date <= $3::date order by date desc limit $4`,
      [schoolId, row.studentId, streak.endedOn, streak.days]
    )).rows.map((r) => r.d as string).reverse();
    const card = await db.query(
      `insert into automation_cards (school_id, rule_key, student_id, class_id, for_user_id, reason, evidence)
       values ($1, $2, $3, $4, $5, 'absent_streak', $6::jsonb)
       on conflict (school_id, rule_key, student_id) where state = 'open' do nothing returning card_id`,
      [schoolId, KEY, row.studentId, row.classId, teacher ?? null, JSON.stringify({ days: streak.days, endedOn: streak.endedOn, dates })]
    );
    counts.cardsOpened += card.rows.length;

    if (ctx.settings.familyDraft === false) continue;
    // Told (by "Tell the family") or drafted within the last 7 days, or one is already waiting: no new draft.
    const recent = (await db.query(
      `select 1 from automation_drafts where school_id = $1 and rule_key = $2 and student_id = $3
          and (state = 'waiting' or (created_at at time zone 'Asia/Kolkata')::date > $4::date - $5::int) limit 1`,
      [schoolId, KEY, row.studentId, today, CHRONIC.tellOnceInDays]
    )).rows[0];
    if (recent || row.tellAgainOn) {
      counts.draftsSkipped += 1;
      continue;
    }
    const first = row.name.trim().split(/\s+/)[0] ?? row.name;
    const made = await db.query(
      `insert into automation_drafts (school_id, rule_key, student_id, class_id, body) values ($1, $2, $3, $4, $5)
       on conflict (school_id, rule_key, student_id) where state = 'waiting' do nothing returning draft_id`,
      [schoolId, KEY, row.studentId, row.classId, familyNoticeBody(first, streak)]
    );
    counts.draftsWritten += made.rows.length;
  }
  return counts;
}
