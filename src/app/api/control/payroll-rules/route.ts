import { NextRequest, NextResponse } from 'next/server';
import { withPlatformService } from '@/lib/auth/db';
import { requireSuperAdmin } from '@/lib/auth/require-super-admin';
import { addPtTable, addStatutoryRule, loadRules } from '@/lib/payroll/store';

// The statutory rules for every school, typed by NetCyberAI (C573): the platform role only. GET lists the provident fund and ESI rules
// and the professional tax tables. POST { kind: 'pf' | 'esi', employeeBp, employerBp, wageCeilingMinor?, ceilingMode, source,
// effectiveFrom } adds a rule; POST { kind: 'pt', state, effectiveFrom, source, slabs } adds a state's professional tax table.
// A rule has the notification or Act it comes from and the date it applies from, and is never overwritten: a change is a new row
// from a new date. NO number is built in or loaded by default; until a rule is here, a person flagged for it blocks their month.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  return NextResponse.json(await withPlatformService((db) => loadRules(db)), { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || typeof b.kind !== 'string' || typeof b.effectiveFrom !== 'string' || typeof b.source !== 'string') return NextResponse.json({ error: 'not sent properly' }, { status: 400 });
  const by = { userId: guard.claims.sub };
  const done = await withPlatformService(async (db) => {
    if (b.kind === 'pt') {
      if (typeof b.state !== 'string' || !Array.isArray(b.slabs)) return { ok: false as const, reason: 'not_sent_properly' };
      const slabs = (b.slabs as Record<string, unknown>[]).map((s) => ({ fromMinor: s?.fromMinor as number, toMinor: (s?.toMinor ?? null) as number | null, amountMinor: s?.amountMinor as number }));
      return addPtTable(db, { userId: by.userId, schoolId: null, role: null }, { state: b.state, effectiveFrom: b.effectiveFrom as string, source: b.source as string, slabs });
    }
    if (typeof b.employeeBp !== 'number' || typeof b.employerBp !== 'number' || typeof b.ceilingMode !== 'string' || (b.wageCeilingMinor !== undefined && b.wageCeilingMinor !== null && typeof b.wageCeilingMinor !== 'number')) return { ok: false as const, reason: 'not_sent_properly' };
    return addStatutoryRule(db, by, { kind: b.kind as string, employeeBp: b.employeeBp, employerBp: b.employerBp, wageCeilingMinor: (b.wageCeilingMinor as number | null | undefined) ?? null, ceilingMode: b.ceilingMode, source: b.source as string, effectiveFrom: b.effectiveFrom as string });
  });
  return done.ok ? NextResponse.json({ ok: true }, { status: 201 }) : NextResponse.json({ error: 'the rule was not saved', code: done.reason }, { status: 400 });
}
