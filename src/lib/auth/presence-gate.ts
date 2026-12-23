import { withBackendConnection, withTenantContext } from './db';
import { log } from '@/lib/observability/log';
import { gateSignIn, noteSignOut, PRESENCE_ROLES, type Geo, type SignInVerdict } from '@/lib/staff/presence';
import type { SessionClaims } from './types';

// Staff presence at sign-in and sign-out (C572, FEAT-TCH-01 part D). Both read the school's own settings in the
// person's own session; both answer in one place so the sign-in routes and the sign-out route cannot drift apart.
//
//   - SIGN-IN is refused only for a member of staff of a school with presence on, its point pinned, the sign-in gate
//     switched on (off by default), who has accepted the notice, and whose reading is outside the radius, too weak,
//     marked as a spoofed location, or missing, with no off-site permission from the office. A Control session, a family
//     sign-in, an impersonated session and a school with the switch off are never touched (nothing is even read).
//   - A failure to ask (the database is not reachable) lets the person in: the gate is a convenience of the school's
//     attendance, never a lock that shuts a school out. The failure is logged.
//   - SIGN-OUT IS NEVER BLOCKED. This only notes a check-out, and any problem is swallowed.

const eligible = (claims: SessionClaims) => claims.schoolId !== null && !claims.impersonation && PRESENCE_ROLES.includes(claims.role);

export async function presenceGateFor(claims: SessionClaims, geo: Geo | null): Promise<SignInVerdict> {
  if (!eligible(claims)) return { allow: true };
  try {
    return await withTenantContext(claims, (db) => gateSignIn(db, { schoolId: claims.schoolId!, userId: claims.sub, role: claims.role as never }, geo));
  } catch (err) {
    log('warn', 'staff_presence.gate_unavailable', { error: err instanceof Error ? err.name : 'error' });
    return { allow: true };
  }
}

// A refused sign-in must leave no session behind: the one just made is ended.
export async function endSession(sessionId: string): Promise<void> {
  await withBackendConnection((client) => client.query(`update sessions set revoked_at = now() where session_id = $1`, [sessionId]));
}

export async function noteSignOutFor(claims: SessionClaims, geo: Geo | null): Promise<void> {
  if (!geo || !eligible(claims)) return;
  try {
    // Never long: a person who is leaving waits at most a few seconds for this note.
    const noted = withTenantContext(claims, (db) => noteSignOut(db, { schoolId: claims.schoolId!, userId: claims.sub, role: claims.role as never }, geo));
    noted.catch(() => undefined);
    await Promise.race([noted, new Promise((resolve) => setTimeout(resolve, 5000))]);
  } catch (err) {
    log('warn', 'staff_presence.signout_note_failed', { error: err instanceof Error ? err.name : 'error' });
  }
}
