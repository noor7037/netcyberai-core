import { NextRequest, NextResponse } from 'next/server';
import { callGate } from '@/lib/family/call-gate';
import { callContext, callScope, callWhere } from '@/lib/family/call-context';
import { coachBrain } from '@/lib/family/coach/pack';
import { requestSchoolBooks, requestStudyBrain } from '@/lib/family/school';
import { FamilySessionRevokedError, withFamilyContext, withFamilyGate, familyClaims } from '@/lib/family/db';
import { familyModuleOn } from '@/lib/family/flags';
import { liveAiContext } from '@/lib/family/english/live';
import { requireFamily } from '@/lib/family/request';
import { FAMILY_CHILD_COOKIE } from '@/lib/family/session';
import { giveBackVoiceSeconds, LIVE_GRANT_SECONDS, takeVoiceSeconds, voiceDay } from '@/lib/family/voice';
import { prepareRealtimeToken, type PreparedRealtime } from '@/lib/ai/platform';
import { indiaDate } from '@/lib/time/india';

// The call's realtime leg (W16-A4): POST → a short-lived client token for the provider Control chose for
// `family.voice_call`, with the provider's connect details, so the phone opens a live two-way voice straight to the
// provider. The audio never goes through this server (or Vercel); only this token does, and it expires in about a
// minute. Behind the call's gate (call-gate.ts: Class 1 up, the parent's study and voice consents, the voice module) and
// the child's speaking time for the day (the same seconds cap as the microphone). With no provider set up, or none with a
// realtime voice, the answer is 503 `{ error: 'not_switched_on' }` and the phone uses the chain (listen, answer, speak).
// A refusal reads the same on every path, so the screen never says why a provider is missing. No database connection is
// held while the provider mints (F1-3). The token is never cached, stored or logged.
// The chapter the child has open (`{ where: { kind: 'book_chapter' | 'book_topic', key, topicId? } }`, the ids the chapter
// reader's tutor sends) is checked here as chat checks it (call-context.ts): only a chapter of this child's own book
// counts, and its lesson text, read on the server, goes first in the voice's context. Anything else is ignored: no body,
// a bad shape or another child's chapter mints the same token as before.
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const fail = (error: string, status: number, extra: Record<string, unknown> = {}) => NextResponse.json({ error, ...extra }, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: NextRequest) {
  const g = await requireFamily(req);
  if (g.error) return g.error;
  const session = g.session;
  const chosen = req.cookies.get(FAMILY_CHILD_COOKIE)?.value;
  const claims = familyClaims(session);
  let grant = 0;
  let left = 0;
  let childId = '';
  // The block goes back to the day when the provider does not mint (nothing was spoken on it).
  const refund = () => withFamilyContext(claims, (db) => giveBackVoiceSeconds(db, session.accountId, childId, indiaDate(), grant)).catch(() => undefined);
  try {
    // docs/51 C1: the school's day (with the parent's school-link consent), read before the transaction as the
    // understand route reads it, so the live voice is told the same day as the typed tutor.
    const school = await requestStudyBrain(claims, chosen).catch(() => null);
    const body = (await req.json().catch(() => null)) as { where?: unknown } | null;
    const where = body && typeof body === 'object' ? callWhere(body.where) : null;
    // C561: the school's books are read only for a chapter named (as the understand route reads them for a place).
    const schoolBooks = where ? await requestSchoolBooks(claims, chosen).catch(() => [] as string[]) : [];
    const plan = await withFamilyContext(claims, async (db): Promise<Extract<PreparedRealtime, { ok: true }> | NextResponse> => {
      if (!(await familyModuleOn(db, 'tutor_call', session.accountId))) return fail('off', 403);
      const call = await callGate(db, session.accountId, chosen);
      if (!call.ok) return fail(call.error, call.status);
      const today = indiaDate();
      const day = await voiceDay(db, session.accountId, call.child.childId, today);
      if (day.left < 1) return fail('voice_cap', 429, { limit: day.limit, left: 0, maxSeconds: 0 });
      // Prepaid (the security review of 4 Nov): the block is taken from the day here, before the mint, so a token can
      // never outlive seconds the day has not spent, and minting again costs the next block.
      grant = Math.min(day.left, LIVE_GRANT_SECONDS);
      const used = await takeVoiceSeconds(db, session.accountId, call.child.childId, today, grant, day.limit);
      if (used === null) return fail('voice_cap', 429, { limit: day.limit, left: 0, maxSeconds: 0 });
      left = Math.max(0, day.limit - used);
      childId = call.child.childId;
      const ctx = await liveAiContext(db, session.accountId, call.children.map((c) => c.firstName));
      const { brain } = await coachBrain(db, session.accountId, call.child, school);
      const scope = where ? await callScope(call.child, schoolBooks, where).catch(() => null) : null;
      const prepared = await prepareRealtimeToken(db, ctx, 'family.voice_call', { language: call.language, maxSeconds: grant, context: callContext(scope, brain) });
      if (prepared.ok) return prepared;
      await giveBackVoiceSeconds(db, session.accountId, call.child.childId, today, grant);
      if (prepared.reason === 'cap_reached') return fail('ai_cap_reached', 429);
      // Not set up, not cleared, not capable: all one answer, and the phone uses the chain.
      return fail(prepared.reason === 'failed' ? 'failed' : 'not_switched_on', 503);
    });
    if (plan instanceof NextResponse) return plan;
    const sent = await plan.session.send();
    try {
      await withFamilyContext(claims, (db) => sent.record(db));
    } catch (err) {
      if (!(err instanceof FamilySessionRevokedError)) throw err;
      await withFamilyGate((db) => sent.record(db as never)).catch(() => {});
      return fail('not_signed_in', 401);
    }
    if (!sent.result.ok) {
      await refund();
      return fail('failed', 503);
    }
    const { provider, token, expiresAt, url, model } = sent.result.grant;
    return NextResponse.json({ provider, token, expiresAt, url, model, grantSeconds: grant, left }, { status: 200, headers: { 'Cache-Control': 'no-store, private' } });
  } catch (err) {
    if (grant > 0 && childId) await refund();
    if (err instanceof FamilySessionRevokedError) return fail('not_signed_in', 401);
    return fail('failed', 503);
  }
}
