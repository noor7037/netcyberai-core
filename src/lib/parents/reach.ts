import type { PoolClient } from 'pg';
import { normalizePhone } from '@/lib/whatsapp/phone';

// How far the school reaches its families (C578), for the Parents strip: of the guardians on the school's list, how many
// have no Family app connected, how many have a child whose consent to the school's messages is not on record, and how
// many numbers have said STOP on WhatsApp. For the principal and the school admin only (they connect the Family app
// and hold the consent ledger); the database's own rules still decide each read. Counts of the whole school's guardians,
// never a list of people.
type Sql = Pick<PoolClient, 'query'>;

export const REACH_ROLES: readonly string[] = ['principal', 'school_admin'];
export type ParentReach = { guardians: number; noFamilyApp: number; noMessageConsent: number; whatsappStopped: number };

export async function parentReach(db: Sql, schoolId: string): Promise<ParentReach> {
  const guardians = (await db.query(`select parent_id, phone from parents where school_id = $1 and merged_into is null`, [schoolId])).rows as { parent_id: string; phone: string | null }[];
  const ids = guardians.map((g) => g.parent_id);
  const linked = ids.length ? new Set(((await db.query(`select distinct parent_id from family.linked_children_for_notice($1::uuid[])`, [ids])).rows as { parent_id: string }[]).map((r) => r.parent_id)) : new Set<string>();
  // A guardian with at least one child whose latest operational_communication row is not a grant (or who has none).
  const noConsent = Number(
    (
      await db.query(
        `select count(distinct m.parent_id)::int as n
           from parent_student_map m
           join parents p on p.school_id = m.school_id and p.parent_id = m.parent_id and p.merged_into is null
           join students s on s.school_id = m.school_id and s.student_id = m.student_id and s.status in ('active', 'pending_consent')
          where m.school_id = $1
            and coalesce((select cl.granted from consent_ledger cl where cl.school_id = m.school_id and cl.student_id = m.student_id and cl.purpose = 'operational_communication' order by cl.created_at desc limit 1), false) = false`,
        [schoolId]
      )
    ).rows[0]?.n ?? 0
  );
  const stopped = new Set(((await db.query(`select phone from whatsapp_opt_outs where school_id = $1 and lifted_at is null`, [schoolId])).rows as { phone: string }[]).map((r) => r.phone));
  const whatsappStopped = guardians.filter((g) => {
    const n = g.phone ? normalizePhone(g.phone) : null;
    return n !== null && stopped.has(n);
  }).length;
  return { guardians: guardians.length, noFamilyApp: guardians.filter((g) => !linked.has(g.parent_id)).length, noMessageConsent: noConsent, whatsappStopped };
}
