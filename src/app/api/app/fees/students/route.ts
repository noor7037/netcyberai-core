import { NextRequest, NextResponse } from 'next/server';
import { classLabel } from '@/lib/frameworks/class-label';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, ruleError } from '@/lib/frameworks/route';
import { FINANCE } from '@/lib/fees/structures';

// GET ?classId=: the students of a class the fee counter can take money for (C160).
// A student who has left may still owe, so every student ever placed in the class is listed.
// GET ?q=: the same students of the whole school, by a part of the name (C688): at the counter the office hears a
// child's name, not a class. The first FOUND_MAX by name, each with the class it is in.
const FOUND_MAX = 12;
export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!FINANCE.includes(claims.role)) return ruleError(403, 'not_allowed');
    const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
    if (q) {
      if (q.length < 2 || q.length > 80) return ruleError(400, 'not_sent_properly');
      const { rows } = await db.query(
        `select f.student_id, f.name, f.class_id, c.name as class_name, c.section
           from fee_billing_students() f
           left join classes c on c.school_id = f.school_id and c.class_id = f.class_id
          where f.school_id = $1 and f.name ilike $2 escape '\\'
          order by f.name, f.student_id limit ${FOUND_MAX}`,
        [claims.schoolId, `%${q.replace(/[\\%_]/g, '\\$&')}%`]
      );
      const students = (rows as { student_id: string; name: string; class_id: string | null; class_name: string | null; section: string | null }[]).map((r) => ({ student_id: r.student_id, name: r.name, class_id: r.class_id, class_label: classLabel(r.class_name, r.section) ?? null }));
      return NextResponse.json({ students });
    }
    const classId = req.nextUrl.searchParams.get('classId');
    if (!isUuid(classId)) return ruleError(400, 'not_sent_properly');
    const { rows } = await db.query(`select student_id, name from fee_billing_students() where school_id = $1 and class_id = $2 order by name`, [claims.schoolId, classId]);
    return NextResponse.json({ students: rows });
  });
}
