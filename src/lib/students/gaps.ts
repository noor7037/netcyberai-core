import type { PoolClient } from 'pg';

// What is missing on the roll (C578), for the Students strip: children on roll with no guardian linked (so no number
// to reach a family), and children on roll whose required consent (core records and the school's messages) is not on
// record, by the database's own rule, student_required_consents_granted(). Read in the reader's own session, so row
// level security decides whom it counts (a teacher, the children of her own classes). Counts only, never a list.
type Sql = Pick<PoolClient, 'query'>;

export type StudentGaps = { noGuardian: number; noConsent: number };

export async function studentGaps(db: Sql, schoolId: string): Promise<StudentGaps> {
  const r = (
    await db.query(
      `select count(*) filter (where not exists (select 1 from parent_student_map m join parents p on p.school_id = m.school_id and p.parent_id = m.parent_id and p.merged_into is null
                                                  where m.school_id = s.school_id and m.student_id = s.student_id))::int as no_guardian,
              count(*) filter (where not public.student_required_consents_granted(s.school_id, s.student_id))::int as no_consent
         from students s where s.school_id = $1 and s.status = 'active'`,
      [schoolId]
    )
  ).rows[0];
  return { noGuardian: Number(r?.no_guardian ?? 0), noConsent: Number(r?.no_consent ?? 0) };
}
