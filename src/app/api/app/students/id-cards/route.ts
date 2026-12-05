import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession, canWriteMasterData } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { writeAuditLog } from '@/lib/audit/log';
import { generateToken } from '@/lib/capture/qr';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// POST { classId }: issue an ID card to every current student of the class who has none (C565, "Print cards for a
// class"). A student who already holds a card keeps it: nothing is reissued or revoked here. The office roles that
// issue one card (canWriteMasterData) issue these; one audit row with the class and the count, no names.
export async function POST(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  if (!canWriteMasterData(guard.claims.role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const classId = typeof body?.classId === 'string' && UUID.test(body.classId) ? body.classId : null;
  if (!classId) return NextResponse.json({ error: 'classId required' }, { status: 400 });

  try {
    const issued = await withTenantContext(guard.claims, async (client) => {
      const cls = await client.query(`select 1 from classes where school_id = $1 and class_id = $2`, [guard.claims.schoolId, classId]);
      if (!cls.rows[0]) return null;
      // The class's students are locked first, so a card issued from a student's own page at the same moment is not
      // issued twice.
      const { rows } = await client.query(
        `select s.student_id from students s
         where s.school_id = $1 and s.class_id = $2 and s.status in ('active', 'pending_consent')
           and not exists (select 1 from student_qr_tokens t where t.school_id = s.school_id and t.student_id = s.student_id and t.revoked_at is null)
         for update of s`,
        [guard.claims.schoolId, classId]
      );
      for (const r of rows) {
        await client.query(`insert into student_qr_tokens (school_id, student_id, token) values ($1, $2, $3)`, [guard.claims.schoolId, r.student_id, generateToken()]);
      }
      if (rows.length > 0) {
        await writeAuditLog(client, {
          schoolId: guard.claims.schoolId,
          actorUserId: guard.claims.sub,
          actorRole: guard.claims.role,
          eventAction: 'qr_token.issue_class',
          targetType: 'classes',
          targetId: classId,
          afterState: { issued: rows.length },
        });
      }
      return rows.length;
    });
    if (issued === null) return NextResponse.json({ error: 'class not found' }, { status: 404 });
    return NextResponse.json({ issued }, { status: 201 });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
