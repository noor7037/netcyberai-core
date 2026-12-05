import { NextRequest, NextResponse } from 'next/server';
import { writeAuditLog } from '@/lib/audit/log';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { actorOf, isId, officeGate, refused } from '@/lib/payroll/route-help';
import { addPayee, setPayeeActive, syncPayees } from '@/lib/payroll/store';

// POST { action: 'sync' } brings the school's staff accounts in as payees; { action: 'add', name, designation? } adds a person with
// no login (a cook, a driver, a guard); { action: 'active', payeeId, active } makes a person inactive or active again (C573).
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const denied = await officeGate(db, claims, true);
    if (denied) return denied;
    const b = await readJson(req);
    const actor = actorOf(claims);
    if (b?.action === 'sync') {
      const added = await syncPayees(db, actor);
      if (added > 0) await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'payroll.payees_synced', targetType: 'payroll_payees', afterState: { added } });
      return NextResponse.json({ ok: true, added });
    }
    if (b?.action === 'add' && typeof b.name === 'string') {
      const done = await addPayee(db, actor, { name: b.name, designation: typeof b.designation === 'string' ? b.designation : null });
      return done.ok ? NextResponse.json({ ok: true, payeeId: done.payeeId }, { status: 201 }) : refused(done.reason);
    }
    if (b?.action === 'active' && isId(b.payeeId) && typeof b.active === 'boolean') {
      const done = await setPayeeActive(db, actor, b.payeeId, b.active);
      return done.ok ? NextResponse.json({ ok: true }) : refused(done.reason);
    }
    return ruleError(400, 'not_sent_properly');
  });
}
