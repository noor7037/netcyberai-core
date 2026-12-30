import type { PoolClient } from 'pg';
import { weekFrom, weekOf } from '@/lib/contracts/group-weeks';
import type { FamilyPracticeGroup } from './school';

export type { FamilyPracticeGroup };

// The parent's part of a school's one-month improvement group (C669): how many days the child practised the group's
// subject this week, and the parent's one tap, "I have checked", once a week. Read and written in the family's own
// session; the school sees both only through public.improvement_home_weeks(), and only after the parent's yes.

type Db = Pick<PoolClient, 'query'>;
export type PracticeWeek = { childId: string; groupId: string; subject: string; week: number; days: number; checked: boolean };

// The same days the school's count uses: a question answered, a chapter test handed in, or a question to the tutor.
export async function practiceWeeks(db: Db, accountId: string, groups: readonly FamilyPracticeGroup[], today: string): Promise<PracticeWeek[]> {
  const out: PracticeWeek[] = [];
  for (const g of groups) {
    const week = weekOf(g.startsOn, g.endsOn, today);
    if (week === null) continue;
    const { rows } = await db.query(
      `select (select count(*)::int from (
                 select answered_on as day from family.attempts where account_id = $1 and child_id = $2 and subject = $3
                 union
                 select (submitted_at at time zone 'Asia/Kolkata')::date from family.chapter_test_attempts
                  where account_id = $1 and child_id = $2 and split_part(chapter_key, '.', 3) = $3
                 union
                 select (m.created_at at time zone 'Asia/Kolkata')::date from family.tutor_messages m
                   join family.tutor_conversations c on c.conversation_id = m.conversation_id
                  where m.account_id = $1 and m.child_id = $2 and m.role = 'child' and c.subject = $3
               ) d where d.day between $4::date and $5::date) as days,
              exists (select 1 from family.practice_checks where account_id = $1 and child_id = $2 and group_id = $6 and week = $7) as checked`,
      [accountId, g.childId, g.subject, weekFrom(g.startsOn, week), today, g.groupId, week]
    );
    out.push({ childId: g.childId, groupId: g.groupId, subject: g.subject, week, days: Number(rows[0].days), checked: rows[0].checked === true });
  }
  return out;
}

// The tap, for this week only. `groups` are the groups the school names for this parent's own children right now.
export async function checkPractice(db: Db, accountId: string, groups: readonly FamilyPracticeGroup[], childId: string, groupId: string, today: string): Promise<boolean> {
  const g = groups.find((x) => x.childId === childId && x.groupId === groupId);
  const week = g ? weekOf(g.startsOn, g.endsOn, today) : null;
  if (!g || week === null) return false;
  await db.query(`insert into family.practice_checks (account_id, child_id, group_id, week) values ($1, $2, $3, $4) on conflict do nothing`, [accountId, childId, groupId, week]);
  return true;
}
