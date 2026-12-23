import { NextRequest, NextResponse } from 'next/server';
import { prepareModeration } from '@/lib/ai/platform';
import { callGate } from '@/lib/family/call-gate';
import { syllabusBoardOf } from '@/lib/family/children';
import { FamilySessionRevokedError, withFamilyContext, familyClaims } from '@/lib/family/db';
import { liveAiContext } from '@/lib/family/english/live';
import { familyModuleOn } from '@/lib/family/flags';
import { openCall, type CallClaims } from '@/lib/family/live-relay-call';
import { boardBlock, checkMaths, isToolName, memoryFor, searchBook } from '@/lib/family/live-relay-tools';
import { requestSchoolBooks } from '@/lib/family/school';
import { giveBackVoiceSeconds } from '@/lib/family/voice';

// The live call's tools and safety check (docs/54 §3 and §6, C656). Only our relay calls this, with the call's sealed
// secret (`Authorization: Bearer`), which no phone ever holds. The account and the child come from that secret alone,
// never from the body; the session is still checked live (a signed-out family's call gets nothing), and so are the
// call's gates. Bodies: { action: 'tool', name, args } → { answer, board? }; { action: 'moderate', user, assistant } →
// { safe } (no verdict when the check could not be made, and the relay then ends the live voice);
// { action: 'failed_start' } gives the block's seconds back. Nothing said is stored or logged.
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (error: string, status: number) => answer({ error }, status);
const SAID_MAX = 4000;

async function prepare(c: CallClaims) {
  const claims = familyClaims({ accountId: c.acct, tokenVersion: c.tv, device: c.device });
  const got = await withFamilyContext(claims, async (db) => {
    if (!(await familyModuleOn(db, 'tutor_call', c.acct))) return null;
    const call = await callGate(db, c.acct, c.child);
    return call.ok && call.child.childId === c.child ? { call } : null;
  });
  return got ? { claims, ...got } : null;
}

// Both sides' words, or a drawing's words, to the same safety check every answer to a child goes through. null: no check.
async function safety(c: CallClaims, claims: ReturnType<typeof familyClaims>, names: string[], turns: { user: string; assistant: string }) {
  const ready = await withFamilyContext(claims, async (db) => prepareModeration(db, await liveAiContext(db, c.acct, names), 'family.voice_call'));
  if (!ready.ok) return null;
  const verdict = await ready.moderation.check(turns);
  await withFamilyContext(claims, (db) => ready.moderation.record(db));
  return verdict;
}

export async function POST(req: NextRequest) {
  const c = openCall(req.headers.get('authorization')?.replace(/^Bearer /, ''));
  if (!c) return fail('not_allowed', 401);
  const body = (await req.json().catch(() => null)) as { action?: unknown; name?: unknown; args?: unknown; user?: unknown; assistant?: unknown } | null;
  if (!body || typeof body !== 'object') return fail('bad_request', 400);
  try {
    const got = await prepare(c);
    if (!got) return fail('not_allowed', 403);
    const { claims, call } = got;
    const names = call.children.map((x) => x.firstName);

    if (body.action === 'failed_start') {
      await withFamilyContext(claims, (db) => giveBackVoiceSeconds(db, c.acct, c.child, c.day, c.grant));
      return answer({ ok: true });
    }

    if (body.action === 'moderate') {
      const text = (v: unknown) => (typeof v === 'string' ? v.slice(-SAID_MAX) : '');
      const verdict = await safety(c, claims, names, { user: text(body.user), assistant: text(body.assistant) });
      return answer(verdict ? { safe: verdict.safe } : {});
    }

    if (body.action !== 'tool' || !isToolName(body.name)) return fail('bad_request', 400);
    const args = body.args && typeof body.args === 'object' && !Array.isArray(body.args) ? (body.args as Record<string, unknown>) : {};
    switch (body.name) {
      case 'show_on_board': {
        const block = boardBlock(args);
        if (!block) return answer({ answer: { shown: false, note: 'That could not be drawn. Explain it in words, or send one of the listed shapes.' } });
        // The drawing is the model's words on a child's screen: checked before it is shown.
        const verdict = await safety(c, claims, names, { user: 'Draw this on the board.', assistant: JSON.stringify(block) });
        return answer(verdict?.safe ? { answer: { shown: true }, board: [block] } : { answer: { shown: false } });
      }
      case 'search_book': {
        const schoolBooks = await requestSchoolBooks(claims, c.child).catch(() => [] as string[]);
        return answer({
          answer: await searchBook(args, { childId: c.child, classLevel: call.child.classLevel, board: syllabusBoardOf(call.child), language: call.language, subject: c.subject, schoolBooks }),
        });
      }
      case 'check_maths':
        return answer({ answer: checkMaths(args) });
      case 'recall':
        return answer({ answer: { memory: await withFamilyContext(claims, (db) => memoryFor(db, c.child, c.subject)) } });
      case 'end_or_hand_over':
        return answer({ answer: { ok: true, note: 'Say a short, kind goodbye.' } });
    }
  } catch (err) {
    if (err instanceof FamilySessionRevokedError) return fail('not_allowed', 401);
    return fail('failed', 503);
  }
}
