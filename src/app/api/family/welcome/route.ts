import { NextRequest, NextResponse } from 'next/server';
import { accountSummary } from '@/lib/family/account';
import { addChild, boardIsOffered, checkChild, type ChildProblem } from '@/lib/family/children';
import { consentState, recordParentTap } from '@/lib/family/consent';
import { pinProblem, setPin } from '@/lib/family/pin';
import { familyRun, jsonBody, requireFamily } from '@/lib/family/request';
import { FAMILY_CHILD_COOKIE, FAMILY_PARENT_COOKIE, FAMILY_PARENT_TTL_SECONDS, FAMILY_SESSION_TTL_SECONDS, familyCookieOptions, signParentMode } from '@/lib/family/session';

// The parent's one screen after the email code (C650): the agree tap, the parent PIN and the first child, written
// together in one transaction. Body: { tap: true, pin, firstName, classLevel, board, stream?, stateCode? }. Every
// field is checked before anything is written, and every problem is returned at once. An account that already has a
// PIN gets nothing here (409 pin_exists): it never gets parent mode without the PIN; the page sends it to the step
// that remains.
export async function POST(req: NextRequest) {
  const body = await jsonBody(req);
  if (body.tap !== true) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  const g = await requireFamily(req);
  if (g.error) return g.error;
  // The parent's PIN is never used on a child's own phone (C342).
  if (g.session.device) return NextResponse.json({ error: 'child_phone' }, { status: 403 });
  const pinWrong = pinProblem(body.pin);
  return familyRun(g.session, async (db) => {
    // The account's row is held for the rest of the transaction, so two taps at once cannot both pass the PIN check.
    await db.query(`select 1 from family.accounts where account_id = $1 for update`, [g.session.accountId]);
    const account = await accountSummary(db, g.session.accountId);
    if (account?.hasPin) return NextResponse.json({ error: 'pin_exists' }, { status: 409 });
    // The app language is the one the parent is using and the explanation style follows it; the parent area changes both.
    const lang = account?.uiLanguage ?? 'en';
    const checked = checkChild({ ...body, language: lang, style: lang === 'hi' ? 'hinglish' : 'en' }, 'shape');
    const problems: (ChildProblem | 'pin')[] = checked.ok ? [] : [...checked.problems];
    if (pinWrong) problems.push('pin');
    // The board must be one the database offers (content.boards), not only well formed.
    if (!problems.includes('board') && !(await boardIsOffered(db, String(body.board)))) problems.push('board');
    if (problems.length || !checked.ok) return NextResponse.json({ error: 'invalid', problems, pin: pinWrong }, { status: 400 });
    const child = await addChild(db, g.session.accountId, checked.child);
    if (child === 'too_many') return NextResponse.json({ error: 'too_many' }, { status: 409 });
    if (!(await consentState(db, g.session.accountId)).study_core) await recordParentTap(db, g.session.accountId, 'study_core', true);
    await setPin(db, g.session.accountId, String(body.pin));
    const res = NextResponse.json({ child }, { status: 201 });
    res.cookies.set(FAMILY_PARENT_COOKIE, await signParentMode(g.session), familyCookieOptions(FAMILY_PARENT_TTL_SECONDS));
    res.cookies.set(FAMILY_CHILD_COOKIE, child.childId, familyCookieOptions(FAMILY_SESSION_TTL_SECONDS));
    return res;
  });
}
