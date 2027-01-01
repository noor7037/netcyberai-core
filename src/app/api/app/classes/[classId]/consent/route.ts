import { NextRequest, NextResponse } from 'next/server';
import { canWriteMasterData } from '@/lib/auth/require-app-session';
import type { StaffRole } from '@/lib/auth/types';
import { parseSignedForms, recordSignedForms } from '@/lib/consent/class-consent';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';

// POST { children: [{ studentId, parentId, school, daily, afterNo }] }: the children of this class whose signed forms the
// office holds (C687). Answers with who was saved, who has since said no, and who could not be saved.
export async function POST(req: NextRequest, { params }: { params: { classId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    if (!canWriteMasterData(claims.role as StaffRole)) return ruleError(403, 'not_allowed');
    const forms = isUuid(params.classId) ? parseSignedForms(await readJson(req), isUuid) : null;
    if (!forms) return ruleError(400, 'not_sent_properly');
    return NextResponse.json(await recordSignedForms(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role as StaffRole }, params.classId, forms));
  });
}
