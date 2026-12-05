import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { invitableRoles } from '@/lib/onboarding/invitations';
import { UUID_RE } from '@/lib/onboarding/public-http';
import { writeAuditLog } from '@/lib/audit/log';

// "Withdraw" an invitation of the school that has not been sent yet, or that stopped for NetCyberAI support (C564).
// Its job then stops trying (the job reads the status first). An invitation already sent has made the person's
// account; that person is in the staff list below, where "Turn off login" or "Delete login" acts on it. Only an
// invitation for a role the signed-in person may invite (a school admin cannot withdraw a principal's). RLS keeps it to
// the signed-in school; another school's id is "not found", the same as one that does not exist.
export async function DELETE(req: NextRequest, { params }: { params: { invitationId: string } }) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  const { claims } = guard;
  const roles = invitableRoles(claims.role);
  if (!roles.length || claims.impersonation) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!UUID_RE.test(params.invitationId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  try {
    const withdrawn = await withTenantContext(claims, async (db) => {
      const { rows } = await db.query(
        `update staff_invitations set status = 'revoked', updated_at = now()
          where invitation_id = $1 and school_id = $2 and status in ('pending', 'needs_founder') and role::text = any($3::text[])
          returning invitation_id`,
        [params.invitationId, claims.schoolId, roles]
      );
      if (!rows.length) return false;
      await writeAuditLog(db, {
        schoolId: claims.schoolId,
        actorUserId: claims.sub,
        actorRole: claims.role,
        eventAction: 'staff_invitation.revoke',
        targetType: 'staff_invitations',
        targetId: params.invitationId,
        afterState: { status: 'revoked' },
      });
      return true;
    });
    if (!withdrawn) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    return NextResponse.json({ status: 'withdrawn' });
  } catch (err) {
    const res = sessionErrorResponse(err);
    if (res) return res;
    throw err;
  }
}
