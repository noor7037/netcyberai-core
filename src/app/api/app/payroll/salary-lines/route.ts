import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { actorOf, isId, officeGate, refused } from '@/lib/payroll/route-help';
import { addSalaryLine } from '@/lib/payroll/store';

// POST { payeeId, headName, kind, calc, amountMinor | percentBp + ofHeads, countsForStatutory?, effectiveFrom } (C573): one head of
// a person's pay, from a date. A change is a new row; an earlier row is never edited. Amounts are whole paise, rates whole
// basis points. Nobody sets their own pay.
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    if (!b || !isId(b.payeeId) || typeof b.headName !== 'string' || typeof b.kind !== 'string' || typeof b.calc !== 'string' || typeof b.effectiveFrom !== 'string') return ruleError(400, 'not_sent_properly');
    const done = await addSalaryLine(db, actorOf(claims), b.payeeId, {
      headName: b.headName, kind: b.kind, calc: b.calc, effectiveFrom: b.effectiveFrom,
      ...(typeof b.amountMinor === 'number' ? { amountMinor: b.amountMinor } : {}), ...(typeof b.percentBp === 'number' ? { percentBp: b.percentBp } : {}),
      ...(Array.isArray(b.ofHeads) ? { ofHeads: b.ofHeads.filter((x): x is string => typeof x === 'string') } : {}), countsForStatutory: b.countsForStatutory === true,
    });
    return done.ok ? NextResponse.json({ ok: true }, { status: 201 }) : refused(done.reason);
  });
}
