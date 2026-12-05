import { NextRequest, NextResponse } from 'next/server';
import { writeAuditLog } from '@/lib/audit/log';
import { withPlatformService } from '@/lib/auth/db';
import { appRoute, jsonError, ruleError } from '@/lib/frameworks/route';
import { bankCsv, openBank } from '@/lib/payroll/bank';
import { actorOf, isId, officeGate } from '@/lib/payroll/route-help';
import { PAYERS, bankNets } from '@/lib/payroll/store';

// GET ?skipMissing=1: the payment list of an approved or paid month as a generic CSV (C573): name, account, IFSC, amount, narration.
// Bank-specific formats come later, each from the bank's own document. It is the one place a full account number leaves the
// server, for the people who pay. Each amount is the person's net from the same lines their payslip shows, so the file's total
// is the payslips' total to the paisa. A person with no bank details stops the file unless skipMissing is sent.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { runId: string } }) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, false);
    if (denied) return denied;
    if (!PAYERS.includes(claims.role)) return ruleError(403, 'not_allowed');
    if (!isId(params.runId)) return ruleError(400, 'not_sent_properly');
    const actor = actorOf(claims);
    const nets = await bankNets(db, actor, params.runId);
    if (!nets) return jsonError(409, 'not done', { code: 'wrong_state' });
    const banks = await withPlatformService((p) => openBank(p, claims.schoolId, nets.rows.map((r) => r.payeeId)));
    if (!banks) return jsonError(503, 'the bank details cannot be opened', { code: 'no_encryption_key' });
    const file = bankCsv(nets.run.month, nets.rows, banks, req.nextUrl.searchParams.get('skipMissing') === '1');
    if (!file.ok) return jsonError(409, 'not done', { code: file.reason, names: file.names });
    await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'payroll.bank_file_exported', targetType: 'payroll_runs', targetId: params.runId, afterState: { month: nets.run.month, people: file.count, totalMinor: file.totalMinor, skipped: file.skipped.length } });
    return new NextResponse(file.csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="salary-${nets.run.month}.csv"`, 'Cache-Control': 'no-store',
        'X-Payroll-Total-Minor': String(file.totalMinor), 'X-Payroll-People': String(file.count), 'X-Payroll-Skipped': String(file.skipped.length),
      },
    });
  });
}
