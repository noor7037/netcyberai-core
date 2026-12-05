import { parseNewLogin, type NewLogin, type NewLoginProblem } from '@/lib/control/logins';
import type { StaffRole } from './types';

// The school's own "Create a login", "Turn off login", "Turn on again" and "Delete login" (founder, C564): the
// principal or school admin does on the Staff page what only the founder's Control panel could do. The rules are
// here, once, so the routes and the tests read the same ones.
//
// Who may give which role: the same as who may invite whom (C98). A principal gives school_admin, teacher,
// accountant and academic_coordinator; a school admin the last three. Nobody here makes a principal (the founder
// does) or a parent (a parent's login names a guardian record, made in Control or by the family app).
const GIVEN_BY: Partial<Record<StaffRole, NewLogin['role'][]>> = {
  principal: ['school_admin', 'teacher', 'accountant', 'academic_coordinator'],
  school_admin: ['teacher', 'accountant', 'academic_coordinator'],
};

export function schoolLoginRoles(actor: StaffRole): NewLogin['role'][] {
  return GIVEN_BY[actor] ?? [];
}

// The Control parser, with the two things a school's screen never sends taken away: a guardian (`parentId`) and an
// existing person's id (`userId`, which would hand a seeded person's identity to a new sign-in). The role must be one
// the signed-in person may give.
export function parseSchoolLogin(actor: StaffRole, body: unknown): { ok: true; login: NewLogin } | { ok: false; problem: NewLoginProblem } {
  const b = body && typeof body === 'object' ? { ...(body as Record<string, unknown>) } : {};
  if (!schoolLoginRoles(actor).includes(b.role as NewLogin['role'])) return { ok: false, problem: 'role' };
  delete b.parentId;
  delete b.userId;
  return parseNewLogin(b);
}

// The staff roles whose login a school may switch off, on, or delete. A parent's login and a platform admin are not
// the Staff page's (and a platform admin is never listed in a school: listSchoolAccounts).
const STAFF_ROLES: readonly string[] = ['principal', 'school_admin', 'teacher', 'accountant', 'academic_coordinator'];

export type LoginAction = 'off' | 'on' | 'delete';
export type LoginActionRefusal = 'own_account' | 'not_allowed' | 'last_principal';

// May `actor` act on `target`'s login in their own school? (The route found `target` inside the actor's own school
// first; another school's id is "not found" before this is asked.)
//   - never on yourself: a principal cannot lock themselves out, or delete their own sign-in by mistake;
//   - only a principal acts on a principal's login (a school admin cannot switch off the person above them);
//   - never the school's last active principal: someone must be left who can run the school's accounts.
export function loginActionRefusal(
  actor: { sub: string; role: StaffRole },
  target: { userId: string; role: string; isActive: boolean },
  action: LoginAction,
  activePrincipals: number
): LoginActionRefusal | null {
  if (!schoolLoginRoles(actor.role).length) return 'not_allowed';
  if (target.userId === actor.sub) return 'own_account';
  if (!STAFF_ROLES.includes(target.role)) return 'not_allowed';
  if (target.role === 'principal' && actor.role !== 'principal') return 'not_allowed';
  if (target.role === 'principal' && action !== 'on' && target.isActive && activePrincipals <= 1) return 'last_principal';
  return null;
}
