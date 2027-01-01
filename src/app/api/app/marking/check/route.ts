import { NextRequest, NextResponse } from 'next/server';
import { appRoute, readJson, ruleError } from '@/lib/frameworks/route';
import { getLang } from '@/lib/i18n/server';
import { checkScreen, removeClassTest, startClassTest } from '@/lib/marking/class-test';
import { actorOf, mayRead, refusal } from '@/lib/marking/http';

// "Check copies" (C684).
//   GET   the classes and subjects this person may mark for, with the papers of each that wait
//   POST  { action: 'start', classId, subjectId, name?, setup, questions, paperId? }   makes the class test with its
//         questions → { ok, paperId }. paperId: the screen's own id for it, so a save sent twice makes one test
//         { action: 'remove', paperId }   a class test begun by mistake, while it has no marks and no copies → { ok }
// The database decides who may (start_class_test, remove_class_test).
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    if (!mayRead(claims)) return ruleError(403, 'not_allowed');
    const data = await checkScreen(db, actorOf(claims));
    if (!data) return ruleError(403, 'not_allowed');
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  });
}

export async function POST(req: NextRequest) {
  return appRoute(req, async ({ claims, db }) => {
    const b = await readJson(req);
    if (!b) return ruleError(400, 'not_sent_properly');
    if (!mayRead(claims)) return ruleError(403, 'not_allowed');
    if (b.action === 'start') {
      const r = await startClassTest(db, actorOf(claims), b, getLang(claims.sub).lang);
      if (r.ok) return NextResponse.json({ ok: true, paperId: r.paperId });
      return refusal(r.reason, { ...(r.at === undefined ? {} : { at: r.at }), ...(r.field === undefined ? {} : { field: r.field }) });
    }
    if (b.action === 'remove') {
      const r = await removeClassTest(db, actorOf(claims), typeof b.paperId === 'string' ? b.paperId : '');
      return r.ok ? NextResponse.json({ ok: true }) : refusal(r.reason);
    }
    return ruleError(400, 'not_sent_properly');
  });
}
