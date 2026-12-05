import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireAppSession } from '@/lib/auth/require-app-session';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { createLoginAccount, deleteLoginAccount } from '@/lib/auth/admin-actions';
import { makePassword } from '@/lib/auth/usernames';
import { parseSchoolLogin } from '@/lib/auth/school-logins';
import { writeAuditLog } from '@/lib/audit/log';

// Staff → "Create a login" (founder, C564): the principal or school admin makes a colleague's sign-in on the spot,
// beside "Invite staff", as the founder does in Control (C230-D): a name, a role, a sign-in name (a username or an
// email) and a password, typed or made here. The account is made in Supabase Auth already confirmed (no email is
// sent), then the person's users row and membership in this school, in one transaction; if that fails the account
// is deleted again. The school is always the signed-in person's own (claims.schoolId), never one from the body. The
// password is in this one answer only: never stored by this app, never logged, never in the audit row.
//
// No step-up here, on purpose (C564, the same rule as F1-1b/C260): a new login for a new person hands over no one
// else's access, exactly like "Invite staff" (which also asks nothing again) and Control's own "Create a login" for a
// new person. Step-up guards acting on an existing person's sign-in (switching it off, on, or deleting it:
// /api/app/users/[userId]), and that route asks for it. "View as" may not make logins (as it may not invite).
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req: NextRequest) {
  const guard = await requireAppSession(req);
  if ('error' in guard) return guard.error;
  const { claims } = guard;
  if (claims.impersonation || (claims.role !== 'principal' && claims.role !== 'school_admin')) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const parsed = parseSchoolLogin(claims.role, await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: 'not created', code: parsed.problem }, { status: 400, headers: NO_STORE });
  const { login } = parsed;
  const password = login.password ?? makePassword(randomBytes(64));
  const schoolId = claims.schoolId;

  try {
    // The same email for two people of one school is refused before Supabase makes anything (W14-B).
    const sameEmail = await withTenantContext(claims, async (client) =>
      (
        await client.query(
          `select 1 from users u
            where lower(u.email) = lower($2)
              and (u.school_id = $1 or exists (select 1 from memberships m where m.user_id = u.user_id and m.school_id = $1))
            limit 1`,
          [schoolId, login.signIn.email]
        )
      ).rows.length > 0
    );
    if (sameEmail) return NextResponse.json({ error: 'not created', code: 'taken' }, { status: 409, headers: NO_STORE });

    const created = await createLoginAccount(login.signIn.email, password);
    if (!created.ok) {
      // A missing server key is the platform's to fix: the school is told only that, never the setting's name.
      const status = created.failure === 'service_key' ? 503 : created.failure === 'already_registered' ? 409 : created.failure === 'email' ? 400 : 502;
      return NextResponse.json({ error: 'not created', code: created.failure }, { status, headers: NO_STORE });
    }

    let membershipId: string;
    try {
      membershipId = await withTenantContext(claims, async (client) => {
        await client.query(
          `insert into users (user_id, school_id, email, role, display_name, is_active, token_version)
           values ($1, $2, $3, $4, $5, true, 0)`,
          [created.userId, schoolId, login.signIn.email, login.role, login.name]
        );
        const { rows } = await client.query(`insert into memberships (user_id, school_id, role) values ($1, $2, $3) returning membership_id`, [created.userId, schoolId, login.role]);
        const id = rows[0].membership_id as string;
        // An invitation still waiting for the same email is replaced by this login (W11-B): withdrawn, so its job
        // stops trying and the page no longer lists it as waiting.
        await client.query(`update staff_invitations set status = 'revoked', updated_at = now() where school_id = $1 and email_key = lower($2) and status = 'pending'`, [
          schoolId,
          login.signIn.email,
        ]);
        await writeAuditLog(client, {
          schoolId,
          actorUserId: claims.sub,
          actorRole: claims.role,
          eventAction: 'membership.login_created',
          targetType: 'memberships',
          targetId: id,
          // Ids, the role and the kind of sign-in name only: never the name, the sign-in name or the password.
          afterState: { role: login.role, targetUserId: created.userId, signInKind: login.signIn.kind, by: 'school' },
        });
        return id;
      });
    } catch (err) {
      // No account is left with no school: the Supabase account goes too.
      await deleteLoginAccount(created.userId);
      throw err;
    }

    return NextResponse.json(
      { userId: created.userId, membershipId, role: login.role, name: login.name, signIn: login.signIn.kind === 'username' ? login.signIn.username : login.signIn.email, password },
      { status: 201, headers: NO_STORE }
    );
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}
