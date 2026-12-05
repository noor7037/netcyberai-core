import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession } from '@/lib/auth/require-app-session';
import { requireStepUp } from '@/lib/auth/step-up';
import { withPlatformService, withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { signOutEverywhere } from '@/lib/auth/account';
import { removeLoginAccount } from '@/lib/auth/admin-actions';
import { isUserId, SCHOOL_ACCOUNT_ADMINS } from '@/lib/auth/staff-accounts';
import { loginActionRefusal, type LoginAction } from '@/lib/auth/school-logins';
import { writeAuditLog } from '@/lib/audit/log';
import type { AppSessionClaims } from '@/lib/auth/types';

// Staff → a person's login (founder, C564): the principal or school admin turns a colleague's login off, on again,
// or deletes it, without the founder.
//   PATCH {active:false}  "Turn off login": the person's membership of this school is switched off and they are
//                         signed out everywhere at once (token_version moves on, which withTenantContext checks on
//                         every request, their sessions are revoked and remembered devices forgotten).
//   PATCH {active:true}   "Turn on again": the membership (and the person, when switched off) back on.
//   DELETE                "Delete login": switched off and signed out as above, and the sign-in itself goes: the
//                         Supabase account is deleted and the email cleared (so the same sign-in name can be given
//                         again). The users row and membership stay, switched off: attendance, marks, leave and the
//                         audit trail still name the person. When the person also works at another school, only this
//                         school's membership is switched off; their sign-in is theirs and stays.
//
// The person is looked up inside the signed-in school only (another school's id is simply "not found", the same
// answer as an id that does not exist). Never yourself, never a principal by a school admin, never the school's last
// active principal (loginActionRefusal).
//
// Step-up (F1-1b, C260): acting on another person's sign-in asks for the authenticator again, exactly as the founder's
// own deactivate / reactivate / remove do in Control (/api/control/users/[userId]/account-action). So a stolen cookie
// alone cannot lock a school's staff out or let a switched-off person back in. "View as" never passes it.
export const dynamic = 'force-dynamic';

type Target = { membershipId: string; role: string; isActive: boolean };

async function act(req: NextRequest, claims: AppSessionClaims, userId: string, readAction: () => Promise<LoginAction | null>): Promise<NextResponse> {
  if (!SCHOOL_ACCOUNT_ADMINS.includes(claims.role) || claims.impersonation) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!isUserId(userId)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const action = await readAction();
  if (!action) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const stepUp = await requireStepUp(req, claims);
  if (stepUp) return stepUp;
  const schoolId = claims.schoolId;

  try {
    // "Delete login": does the person also belong to another school? A school's own session cannot see other
    // schools' memberships, so this one fixed count is read as the platform (an id in, a number out), before the
    // school's own transaction. The person is checked to be in this school inside it; a person not in it is "not
    // found" whatever this count says.
    const elsewhere =
      action === 'delete'
        ? await withPlatformService(async (p) => Number((await p.query(`select count(*)::int as n from memberships where user_id = $1 and school_id <> $2`, [userId, schoolId])).rows[0].n))
        : 0;
    const done = await withTenantContext(claims, async (client) => {
      // The school's principals are locked first, so two principals switching each other off at the same moment
      // cannot both pass the "last principal" check.
      await client.query(`select 1 from memberships where school_id = $1 and role = 'principal' for update`, [schoolId]);
      const t = (
        await client.query(
          `select m.membership_id, m.role::text as role, (m.is_active and u.is_active) as is_active
             from memberships m join users u on u.user_id = m.user_id
            where m.school_id = $1 and m.user_id = $2 and u.role <> 'super_admin'
            order by m.is_active desc
            limit 1
              for update of m`,
          [schoolId, userId]
        )
      ).rows[0] as { membership_id: string; role: string; is_active: boolean } | undefined;
      if (!t) return { refusal: 'not_found' as const };
      const target: Target = { membershipId: t.membership_id, role: t.role, isActive: t.is_active };
      const activePrincipals = Number(
        (
          await client.query(
            `select count(*)::int as n from memberships m join users u on u.user_id = m.user_id
              where m.school_id = $1 and m.role = 'principal' and m.is_active and u.is_active`,
            [schoolId]
          )
        ).rows[0].n
      );
      const refusal = loginActionRefusal(claims, { userId, role: target.role, isActive: target.isActive }, action, activePrincipals);
      if (refusal) return { refusal };

      let deleteAccount = false;
      if (action === 'on') {
        await client.query(`update memberships set is_active = true where membership_id = $1`, [target.membershipId]);
        // RLS lets a school change only the users rows it is home to; a person from another school is left as is.
        await client.query(`update users set is_active = true, updated_at = now() where user_id = $1 and school_id = $2 and not is_active`, [userId, schoolId]);
      } else {
        await client.query(`update memberships set is_active = false where membership_id = $1`, [target.membershipId]);
        if (action === 'delete') {
          if (elsewhere === 0) {
            deleteAccount = true;
            await client.query(`update users set is_active = false, email = null, updated_at = now() where user_id = $1 and school_id = $2`, [userId, schoolId]);
          }
        }
      }
      await writeAuditLog(client, {
        schoolId,
        actorUserId: claims.sub,
        actorRole: claims.role,
        eventAction: action === 'off' ? 'user.deactivated' : action === 'on' ? 'user.reactivated' : 'user.login_deleted',
        targetType: 'users',
        targetId: userId,
        beforeState: { membershipActive: target.isActive },
        // Ids and flags only (C224): never the name, the email or the sign-in name.
        afterState: { membershipId: target.membershipId, role: target.role, accountDeleted: deleteAccount, by: 'school' },
      });
      return { deleteAccount };
    });

    if ('refusal' in done) {
      const status = done.refusal === 'not_found' ? 404 : done.refusal === 'not_allowed' ? 403 : 409;
      return NextResponse.json({ error: done.refusal }, { status });
    }
    // Every session of the person ends now, after the transaction that holds the rows.
    const signedOut = action === 'on' ? 0 : await signOutEverywhere(userId);
    if (done.deleteAccount && !(await removeLoginAccount(userId))) {
      // The membership is already off and every session ended: the person cannot get in. Only the Supabase account
      // is left; trying again removes it.
      return NextResponse.json({ error: 'account_not_deleted', signedOut }, { status: 502 });
    }
    return NextResponse.json({ status: 'done', action, signedOut, ...(action === 'delete' ? { accountDeleted: done.deleteAccount } : {}) });
  } catch (err) {
    const res = sessionErrorResponse(err);
    if (res) return res;
    throw err;
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { userId: string } }) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  return act(req, guard.claims, params.userId, async () => {
    const body = await req.json().catch(() => null);
    return typeof body?.active === 'boolean' ? (body.active ? 'on' : 'off') : null;
  });
}

export async function DELETE(req: NextRequest, { params }: { params: { userId: string } }) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  return act(req, guard.claims, params.userId, async () => 'delete');
}
