import type { PoolClient } from 'pg';
import { classOrderSql } from '@/lib/classes/class-order';

// The class Attendance opens on for a teacher (C686), so nobody picks from a list what the school already knows: the
// class they are the class teacher of, or the only class they teach. A teacher of several classes who is no class
// teacher still chooses: opening on one of them could have the wrong class marked.
export function classToOpen(classes: readonly { class_id: string; own: boolean }[]): string | null {
  const own = classes.find((c) => c.own);
  return own?.class_id ?? (classes.length === 1 ? classes[0].class_id : null);
}

// The classes the database lets this teacher mark (teacher_scope_attendance, C144), in the school's order.
export async function teacherClassToOpen(db: { query: PoolClient['query'] }, schoolId: string, userId: string): Promise<string | null> {
  const { rows } = await db.query(
    `select c.class_id, coalesce(c.class_teacher_id = $2, false) as own
       from classes c
      where c.school_id = $1
        and (c.class_teacher_id = $2
             or exists (select 1 from teacher_subjects ts join teachers t on t.school_id = ts.school_id and t.teacher_id = ts.teacher_id
                         where ts.school_id = c.school_id and ts.class_id = c.class_id and t.user_id = $2))
      order by ${classOrderSql('c')}, c.class_id`,
    [schoolId, userId]
  );
  return classToOpen(rows);
}
