import { NextResponse } from 'next/server';
import type { PoolClient } from 'pg';
import { checkModuleAccess } from '@/lib/frameworks/entitlements';
import { SCHOOL_ROLES } from '@/lib/contracts/modules';
import { accessDenied, jsonError, ruleError, type AppClaims } from '@/lib/frameworks/route';
import type { Actor } from './store';

// What every payroll route does first (C573): the school has Payroll on, and the role is in the payroll office (the
// accountant, the principal, the school admin). A member of staff's own payslip is the one route that opens to every role.
export async function officeGate(db: PoolClient, claims: AppClaims, write: boolean): Promise<NextResponse | null> {
  const access = await checkModuleAccess(db, claims, 'payroll', { write });
  return access.ok ? null : accessDenied(access);
}
export async function staffGate(db: PoolClient, claims: AppClaims): Promise<NextResponse | null> {
  const access = await checkModuleAccess(db, claims, 'payroll', { roles: SCHOOL_ROLES });
  return access.ok ? null : accessDenied(access);
}

export const actorOf = (claims: AppClaims): Actor => ({ schoolId: claims.schoolId, userId: claims.sub, role: claims.role });

// One answer for a refused step: a plain code the screen turns into words.
export function refused(reason: string): NextResponse {
  if (reason === 'not_allowed') return ruleError(403, 'not_allowed');
  if (reason === 'not_found') return jsonError(404, 'not found', { code: reason });
  if (['wrong_state', 'blocked', 'stale', 'same_person', 'locked', 'covered', 'own'].includes(reason)) return jsonError(409, 'not done', { code: reason });
  return jsonError(400, 'not done', { code: reason });
}

export const isId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
