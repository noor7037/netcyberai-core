import { NextRequest, NextResponse } from 'next/server';
import { FEES_PARTS } from '@/lib/fees/page-data';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { appRoute, jsonError, readJson, ruleError } from '@/lib/frameworks/route';
import { proposeCorrections, type CorrectionItem } from '@/lib/fees/corrections';
import { FINANCE } from '@/lib/fees/structures';

// Fee corrections (C695): a wrong due is put right with a reason.
//   GET   the batches waiting for a decision and the last ones decided
//   POST  propose one batch; from the principal or the school admin it is applied at once
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!FINANCE.includes(claims.role)) return ruleError(403, 'not_allowed');
    return NextResponse.json(await FEES_PARTS.corrections(db, { schoolId: claims.schoolId, role: claims.role }));
  });
}

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const body = await readJson(req);
    const raw = Array.isArray(body?.items) ? (body.items as { feeId?: unknown; kind?: unknown; netMinor?: unknown }[]) : null;
    const check = body?.check as { classId?: unknown; sessionId?: unknown; month?: unknown } | undefined;
    if (typeof body?.reason !== 'string' || body.reason.length > 1000 || !raw || raw.length > 2000 || (check !== undefined && (!isUuid(check?.classId) || !isUuid(check?.sessionId) || typeof check?.month !== 'string' || !MONTH.test(check.month)))) return ruleError(400, 'not_sent_properly');
    const items: CorrectionItem[] = [];
    for (const i of raw) {
      const kind = (['cancel', 'amount', 'recalculate'] as const).find((k) => k === i?.kind);
      if (!isUuid(i?.feeId) || !kind || (kind === 'amount' && (typeof i.netMinor !== 'number' || !Number.isInteger(i.netMinor)))) return ruleError(400, 'not_sent_properly');
      items.push(kind === 'amount' ? { feeId: i.feeId as string, kind, netMinor: i.netMinor as number } : { feeId: i.feeId as string, kind });
    }
    const result = await proposeCorrections(db, { schoolId: claims.schoolId, userId: claims.sub, role: claims.role }, { reason: body.reason, items, check: check as { classId: string; sessionId: string; month: string } | undefined });
    if (result.ok) return NextResponse.json({ batchId: result.batchId, lines: result.lines, applied: result.applied, keptMinor: result.keptMinor, refused: result.refused }, { status: 201 });
    if (result.reason === 'not_allowed') return ruleError(403, 'not_allowed');
    return jsonError(400, 'the correction was not made', { code: result.reason, refused: result.refused ?? [] });
  });
}
