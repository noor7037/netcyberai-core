import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { chapterText } from '@/lib/family/book-search';
import { newTicket, type RelaySetup } from '@/lib/family/live-relay-core';
import { insertTicket, liveBrief, RELAY_BLOCK_SECONDS, relayUrl, resumeKeyFor, sealCall, toolUrl } from '@/lib/family/live-relay-call';
import { memoryFor } from '@/lib/family/live-relay-tools';
import { isSubject } from '@/lib/family/subjects';
import { callGate } from '@/lib/family/call-gate';
import { callContext, callScope, callSubject, callWhere } from '@/lib/family/call-context';
import { coachBrain } from '@/lib/family/coach/pack';
import { requestSchoolBooks, requestStudyBrain } from '@/lib/family/school';
import { FamilySessionRevokedError, withFamilyContext, withFamilyGate, familyClaims } from '@/lib/family/db';
import { familyModuleOn } from '@/lib/family/flags';
import { liveAiContext } from '@/lib/family/english/live';
import { requireFamily } from '@/lib/family/request';
import { FAMILY_CHILD_COOKIE } from '@/lib/family/session';
import { giveBackVoiceSeconds, LIVE_GRANT_SECONDS, takeVoiceSeconds, voiceDay } from '@/lib/family/voice';
import { isRelayedRoute, prepareModeration, prepareRealtimeToken, prepareRelayedCall, relayAuth, type PreparedRealtime } from '@/lib/ai/platform';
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
// With `family.voice_call` on a relayed provider (Vertex AI, C656) no token is made: the answer is the relay's address
// and a one-time ticket (`{ relay, ticket, callId, grantSeconds, left }`). The locked setup, the opening brief and the
// sign-in stay on our servers, sealed in the ticket's row for the relay: of a service account key only a short access
// token, made afresh (or still fresh) for every ticket, with no database connection held. Without a safety check set up,
// there is no live voice.
// `subject` is the call's subject and `callId` names the call a later block belongs to.
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// A relayed call, planned in the first transaction; the sign-in is made after it, then the ticket is written.
type Relayed = { relay: string; key: string; provider: string; setup: Omit<RelaySetup, 'auth'> };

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
    const body = (await req.json().catch(() => null)) as { where?: unknown; subject?: unknown; callId?: unknown } | null;
    const where = body && typeof body === 'object' ? callWhere(body.where) : null;
    // C561: the school's books are read only for a chapter named (as the understand route reads them for a place).
    const schoolBooks = where ? await requestSchoolBooks(claims, chosen).catch(() => [] as string[]) : [];
    const callId = typeof body?.callId === 'string' && /^[0-9a-f-]{36}$/.test(body.callId) ? body.callId : randomUUID();
    const plan = await withFamilyContext(claims, async (db): Promise<Extract<PreparedRealtime, { ok: true }> | Relayed | NextResponse> => {
      if (!(await familyModuleOn(db, 'tutor_call', session.accountId))) return fail('off', 403);
      const call = await callGate(db, session.accountId, chosen);
      if (!call.ok) return fail(call.error, call.status);
      const today = indiaDate();
      const day = await voiceDay(db, session.accountId, call.child.childId, today);
      if (day.left < 1) return fail('voice_cap', 429, { limit: day.limit, left: 0, maxSeconds: 0 });
      const relayed = await isRelayedRoute(db, 'family.voice_call');
      // Prepaid (the security review of 4 Nov): the block is taken from the day here, before the mint, so a token can
      // never outlive seconds the day has not spent, and minting again costs the next block.
      grant = Math.min(day.left, relayed ? RELAY_BLOCK_SECONDS : LIVE_GRANT_SECONDS);
      const used = await takeVoiceSeconds(db, session.accountId, call.child.childId, today, grant, day.limit);
      if (used === null) return fail('voice_cap', 429, { limit: day.limit, left: 0, maxSeconds: 0 });
      left = Math.max(0, day.limit - used);
      childId = call.child.childId;
      const ctx = await liveAiContext(db, session.accountId, call.children.map((c) => c.firstName));
      const { brain } = await coachBrain(db, session.accountId, call.child, school);
      const scope = where ? await callScope(call.child, schoolBooks, where).catch(() => null) : null;
      // Nothing was taken but the seconds: give them back and answer.
      const no = async (res: NextResponse) => {
        await giveBackVoiceSeconds(db, session.accountId, call.child.childId, today, grant);
        return res;
      };
      if (relayed) {
        const relay = relayUrl();
        // A live voice cannot be checked before it speaks: with no check after each turn there is no live voice.
        if (!relay || !(await prepareModeration(db, ctx, 'family.voice_call')).ok) return no(fail('not_switched_on', 503));
        const live = await prepareRelayedCall(db, ctx, 'family.voice_call');
        if (!live.ok) return no(live.reason === 'cap_reached' ? fail('ai_cap_reached', 429) : fail(live.reason === 'failed' ? 'failed' : 'not_switched_on', 503));
        const subject = where ? callSubject(where) : isSubject(body?.subject) ? (body.subject as string) : null;
        const subjectName = subject ?? 'general';
        const system = liveBrief({
          language: call.language,
          subject: subjectName,
          about: scope?.about ?? null,
          chapter: scope && where ? (await chapterText(where.key, call.language).catch(() => '')) || scope.text : '',
          brain,
          memory: await memoryFor(db, call.child.childId, subjectName),
          childFirstNames: ctx.childFirstNames,
          parentEmail: ctx.parentEmail,
        });
        return {
          relay,
          key: live.apiKey,
          provider: live.provider,
          setup: {
            model: live.model,
            system,
            toolUrl: toolUrl(),
            callToken: sealCall({ acct: session.accountId, tv: session.tokenVersion, device: claims.device ?? null, child: call.child.childId, call: callId, subject: subjectName, day: today, grant, exp: Date.now() + (grant + 180) * 1000 }),
            resumeKey: resumeKeyFor(session.accountId, call.child.childId, callId),
            grantSeconds: grant,
          },
        };
      }
      const prepared = await prepareRealtimeToken(db, ctx, 'family.voice_call', { language: call.language, maxSeconds: grant, context: callContext(scope, brain) });
      if (prepared.ok) return prepared;
      await giveBackVoiceSeconds(db, session.accountId, call.child.childId, today, grant);
      if (prepared.reason === 'cap_reached') return fail('ai_cap_reached', 429);
      // Not set up, not cleared, not capable: all one answer, and the phone uses the chain.
      return fail(prepared.reason === 'failed' ? 'failed' : 'not_switched_on', 503);
    });
    if (plan instanceof NextResponse) return plan;
    if ('setup' in plan) {
      const auth = await relayAuth(plan.key);
      if (!auth) {
        await refund();
        return fail('failed', 503);
      }
      const ticket = newTicket();
      await withFamilyContext(claims, (db) => insertTicket(db, session.accountId, ticket, { ...plan.setup, auth }));
      return NextResponse.json({ provider: plan.provider, relay: plan.relay, ticket, callId, grantSeconds: grant, left }, { status: 200, headers: { 'Cache-Control': 'no-store, private' } });
    }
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
