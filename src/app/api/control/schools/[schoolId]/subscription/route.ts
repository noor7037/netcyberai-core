import { optionalReason } from '@/lib/audit/optional-reason';
import { NextRequest, NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/require-super-admin';
import { recordPayment, schoolBilling, schoolPayments } from '@/lib/control/billing';
import { amountDue } from '@/lib/control/billing-amount';
import { rupeesFromBody, termInputFromBody } from '@/lib/control/billing-input';
import { asLiveStaff } from '@/lib/control/billing-route';
import { addTerm, endTerm, listTerms, setBillingPeriod } from '@/lib/control/billing-terms';
import { extendTrial, listTrials, startTrial, trialHistory } from '@/lib/control/trial';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { applyPlan } from '@/lib/frameworks/plans';

// One school's subscription (docs/26 slice 8e, C204; terms and the amount due, C212). NetCyberAI staff only. The
// school is the one in the address.
//   GET   its plan, paid-until day and access, every payment recorded for it, its terms (newest first), and the
//         amount due for one period with its working (students counted, minimum, price, discount)
//   POST  { action: 'payment', amountRupees, paidOn, coversUntil, reference, note?, correctsPaymentId? }
//         a payment taken outside the app; with correctsPaymentId it corrects that earlier row (nothing is ever edited).
//         Answers the paid-until day, the school's access now, and handGraceEnded: true when the payment brought the
//         school up to date and so ended a grace period that had been set by hand.
//   POST  { action: 'plan', planId, reason }   puts the school on a plan: exactly that plan's modules
//   POST  { action: 'period', period: 'month' | 'year', reason }   the period the school pays for
//   POST  { action: 'term', kind: 'price' | 'complimentary' | 'discount' | 'minimum', priceMonthRupees, priceYearRupees
//         | moduleId | percent | minimumStudents, startsOn, endsOn?, reason }   a term; it ends one of its kind it overlaps
//   POST  { action: 'end_term', termId, endsOn, reason }   brings a term's last day forward
//   POST  { action: 'trial_start', endsOn?, planId?, reason }   starts the school's free month today (C226, docs/30):
//         to day 30 unless another last day is given, then the plan given (else the school's plan)
//   POST  { action: 'trial_extend', endsOn, reason }   moves the free month's last day later
// GET also answers the school's free month (or null) and its history, each reason with it (Control only).
export const dynamic = 'force-dynamic';

// A free month's refusal as the screen's error code ('ends_on' is the free month's own wording).
const trialCode = (reason: string) => (reason === 'ends_on' ? 'trial_ends_on' : reason);

export async function GET(req: NextRequest, { params }: { params: { schoolId: string } }) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  if (!isUuid(params.schoolId)) return NextResponse.json({ error: 'school not found' }, { status: 404 });
  const run = await asLiveStaff(guard.claims, async (db) => {
    const school = await schoolBilling(db, params.schoolId);
    if (!school) return null;
    const trial = (await listTrials(db, undefined, params.schoolId))[0] ?? null;
    return { school, payments: await schoolPayments(db, params.schoolId), terms: await listTerms(db, params.schoolId), amount: await amountDue(db, params.schoolId), trial, trialHistory: await trialHistory(db, params.schoolId) };
  });
  if ('refused' in run) return run.refused;
  if (!run.value) return NextResponse.json({ error: 'school not found' }, { status: 404 });
  return NextResponse.json(run.value, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest, { params }: { params: { schoolId: string } }) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  if (!isUuid(params.schoolId)) return NextResponse.json({ error: 'school not found' }, { status: 404 });
  const b = await req.json().catch(() => null);
  if (typeof b !== 'object' || b === null) return NextResponse.json({ error: 'not sent properly' }, { status: 400 });

  if (b.action === 'payment') {
    const amount = rupeesFromBody(b.amountRupees);
    if (amount === undefined || amount === null) return NextResponse.json({ error: 'the payment was not recorded', code: 'amount' }, { status: 400 });
    const run = await asLiveStaff(guard.claims, (db) =>
      recordPayment(db, { userId: guard.claims.sub }, params.schoolId, { amountMinor: amount, paidOn: b.paidOn, coversUntil: b.coversUntil, reference: b.reference, note: b.note, correctsPaymentId: b.correctsPaymentId })
    );
    if ('refused' in run) return run.refused;
    const r = run.value;
    if (r.ok) return NextResponse.json({ ok: true, paidUntil: r.paidUntil, accessMode: r.accessMode, handGraceEnded: r.handGraceEnded }, { status: 201 });
    return NextResponse.json({ error: 'the payment was not recorded', code: r.reason }, { status: r.reason === 'not_found' ? 404 : 400 });
  }

  if (b.action === 'plan') {
    const reason = optionalReason(b.reason, 500);
    if (!reason) return NextResponse.json({ error: 'the plan was not changed', code: 'reason' }, { status: 400 });
    if (typeof b.planId !== 'string') return NextResponse.json({ error: 'the plan was not changed', code: 'plan' }, { status: 400 });
    const run = await asLiveStaff(guard.claims, async (db) => {
      if (!(await db.query(`select 1 from schools where school_id = $1`, [params.schoolId])).rows[0]) return { ok: false as const, error: 'not_found' as const };
      return applyPlan(db, params.schoolId, b.planId, { userId: guard.claims.sub, role: guard.claims.role }, reason);
    });
    if ('refused' in run) return run.refused;
    const r = run.value;
    if (r.ok) return NextResponse.json({ ok: true, modules: r.modules.length, switchedOff: r.switchedOff.length });
    return NextResponse.json({ error: 'the plan was not changed', code: r.error === 'not_found' ? 'not_found' : r.error === 'plan retired' ? 'retired' : r.error === 'test schools only' ? 'test_only' : 'plan' }, { status: r.error === 'not_found' ? 404 : 400 });
  }

  if (b.action === 'period') {
    const run = await asLiveStaff(guard.claims, (db) => setBillingPeriod(db, { userId: guard.claims.sub }, params.schoolId, { period: b.period, reason: b.reason }));
    if ('refused' in run) return run.refused;
    const r = run.value;
    if (r.ok) return NextResponse.json({ ok: true, period: r.period });
    return NextResponse.json({ error: 'the period was not changed', code: r.reason }, { status: r.reason === 'not_found' ? 404 : 400 });
  }

  if (b.action === 'term' || b.action === 'end_term') {
    const input = b.action === 'term' ? termInputFromBody(b) : null;
    if (input && !input.ok) return NextResponse.json({ error: 'the term was not saved', code: input.reason }, { status: 400 });
    const by = { userId: guard.claims.sub };
    const run = await asLiveStaff(guard.claims, (db) => (input?.ok ? addTerm(db, by, params.schoolId, input.value) : endTerm(db, by, params.schoolId, { termId: b.termId, endsOn: b.endsOn, reason: b.reason })));
    if ('refused' in run) return run.refused;
    const r = run.value;
    if (r.ok) return NextResponse.json({ ok: true, termId: r.termId, replaced: r.replaced.length, switchedOn: r.switchedOn, switchedOff: r.switchedOff }, { status: b.action === 'term' ? 201 : 200 });
    return NextResponse.json({ error: 'the term was not saved', code: r.reason }, { status: r.reason === 'not_found' ? 404 : 400 });
  }

  if (b.action === 'trial_start') {
    const by = { userId: guard.claims.sub, role: guard.claims.role };
    const run = await asLiveStaff(guard.claims, (db) => startTrial(db, by, params.schoolId, { endsOn: b.endsOn, planId: b.planId, reason: b.reason }));
    if ('refused' in run) return run.refused;
    const r = run.value;
    if (r.ok) return NextResponse.json({ ok: true, endsOn: r.endsOn, planId: r.planId, modules: r.modules.length }, { status: 201 });
    return NextResponse.json({ error: 'the free month was not started', code: trialCode(r.reason) }, { status: r.reason === 'not_found' ? 404 : r.reason === 'trial_used' ? 409 : 400 });
  }

  if (b.action === 'trial_extend') {
    const by = { userId: guard.claims.sub, role: guard.claims.role };
    const run = await asLiveStaff(guard.claims, (db) => extendTrial(db, by, params.schoolId, { endsOn: b.endsOn, reason: b.reason }));
    if ('refused' in run) return run.refused;
    const r = run.value;
    if (r.ok) return NextResponse.json({ ok: true, endsOn: r.endsOn });
    return NextResponse.json({ error: 'the free month was not extended', code: trialCode(r.reason) }, { status: r.reason === 'not_found' ? 404 : 400 });
  }
  return NextResponse.json({ error: 'not sent properly' }, { status: 400 });
}
