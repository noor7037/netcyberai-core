import { NextRequest, NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/require-super-admin';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { loadFamilyCounts } from '@/lib/control/family-counts';
import { inviteFamilies, listInvitations, readInviteOnly, removeInvitation, setInviteOnly } from '@/lib/control/family-invitations';
import { readDrawDaily, readPlatformTutors, readPlusOpen, readSubjectList, readTutorCaps, readVoiceAllowance, savePlatformTutor, setDrawDaily, setPlusOpen, setSubjectList, setTutorCaps, setVoiceAllowance } from '@/lib/control/family-settings';
import { requireAiControl } from '@/lib/ai/control-guard';

// Control → Family: counts only, through family.control_counts(). The founder only.
//   GET   the counts, the subjects open to every child (C298) and those that show checked explanations only (C300)
//   POST  { action: 'open_subjects' | 'reviewed_only', subjects: [...] }  set one of the two lists; the founder with the
//         authenticator (aal2), as Control → AI; audited
//   POST  { action: 'plus_open', open: true | false }  Family Plus open to every family for a pilot (C337); the same
//         way
//   POST  { action: 'voice_allowance', chars: n }  the daily voice allowance per family, in characters (C388); the
//         same way
//   POST  { action: 'draw_daily', drawings: n }  the Draw tab's new drawings per child per day (C513); the same way
//   POST  { action: 'tutor_caps', textTurns, voiceMinutes, photoDoubts, plusMultiplier, reason }  the tutor's daily caps
//         per child and the Plus multiplier (W16-B4); the same way, with the founder's reason in the audit row
//   GET ?list=invitations&q=&offset=  the invited emails (C694): addresses, so only with the authenticator (aal2)
//   POST  { action: 'invite_only', on: true | false }  only invited families can open a new account (C694)
//   POST  { action: 'invite_add', emails: '...' }  invite the emails in one pasted text
//   POST  { action: 'invite_remove', email }  take one email off the list; an account already made stays
// Both run in the founder's own transaction (the platform role, the account checked live), as the counts do.
export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.get('list') === 'invitations') {
    const strong = await requireAiControl(req);
    if ('error' in strong) return strong.error;
    try {
      const query = req.nextUrl.searchParams.get('q') ?? '';
      const offset = Number(req.nextUrl.searchParams.get('offset') ?? 0);
      return NextResponse.json(await withTenantContext(strong.claims, (db) => listInvitations(db, { query, offset })));
    } catch (err) {
      const res = sessionErrorResponse(err);
      if (res) return res;
      throw err;
    }
  }
  const guard = await requireSuperAdmin(req);
  if ('error' in guard) return guard.error;
  try {
    return NextResponse.json(
      await withTenantContext(guard.claims, async (db) => ({ ...(await loadFamilyCounts(db)), openSubjects: await readSubjectList(db, 'open'), reviewedOnly: await readSubjectList(db, 'reviewed_only'), plusOpen: await readPlusOpen(db), voiceChars: await readVoiceAllowance(db), tutorCaps: await readTutorCaps(db), drawDaily: await readDrawDaily(db), inviteOnly: await readInviteOnly(db) }))
    );
  } catch (err) {
    const res = sessionErrorResponse(err);
    if (res) return res;
    throw err;
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireAiControl(req);
  if ('error' in guard) return guard.error;
  const b = await req.json().catch(() => null);
  if (b?.action === 'invite_only' || b?.action === 'invite_add' || b?.action === 'invite_remove') {
    try {
      const by = { userId: guard.claims.sub };
      const result = await withTenantContext(guard.claims, async (db) =>
        b.action === 'invite_only' ? setInviteOnly(db, by, b.on) : b.action === 'invite_add' ? inviteFamilies(db, by, b.emails) : removeInvitation(db, by, b.email)
      );
      return 'code' in result ? NextResponse.json({ error: result.code }, { status: result.code === 'not_found' ? 404 : 400 }) : NextResponse.json(result);
    } catch (err) {
      const res = sessionErrorResponse(err);
      if (res) return res;
      throw err;
    }
  }
  if (b?.action === 'plus_open' || b?.action === 'voice_allowance' || b?.action === 'draw_daily') {
    try {
      const result =
        b.action === 'plus_open'
          ? await withTenantContext(guard.claims, (db) => setPlusOpen(db, { userId: guard.claims.sub }, b.open))
          : b.action === 'draw_daily'
            ? await withTenantContext(guard.claims, (db) => setDrawDaily(db, { userId: guard.claims.sub }, b.drawings))
            : await withTenantContext(guard.claims, (db) => setVoiceAllowance(db, { userId: guard.claims.sub }, b.chars));
      return result.ok ? NextResponse.json(result) : NextResponse.json({ error: result.code }, { status: 400 });
    } catch (err) {
      const res = sessionErrorResponse(err);
      if (res) return res;
      throw err;
    }
  }
  //   POST { action: 'tutor_save', key?, nameEn, nameHi, styleEn, styleHi, subject, language, enabled, reason }  a platform tutor
  //         added (no key) or changed (its key); the same way; answers the whole list (2 Nov)
  if (b?.action === 'tutor_save') {
    try {
      const result = await withTenantContext(guard.claims, async (db) => {
        const r = await savePlatformTutor(db, { userId: guard.claims.sub }, b);
        return r.ok ? { ok: true as const, tutor: r.tutor, tutors: await readPlatformTutors(db) } : r;
      });
      return result.ok ? NextResponse.json(result) : NextResponse.json({ error: result.code }, { status: result.code === 'not_found' ? 404 : 400 });
    } catch (err) {
      const res = sessionErrorResponse(err);
      if (res) return res;
      throw err;
    }
  }
  // w16-b4 start
  if (b?.action === 'tutor_caps') {
    try {
      const result = await withTenantContext(guard.claims, (db) => setTutorCaps(db, { userId: guard.claims.sub }, b));
      return result.ok ? NextResponse.json(result) : NextResponse.json({ error: result.code }, { status: 400 });
    } catch (err) {
      const res = sessionErrorResponse(err);
      if (res) return res;
      throw err;
    }
  }
  // w16-b4 end
  const list = b?.action === 'open_subjects' ? 'open' : b?.action === 'reviewed_only' ? 'reviewed_only' : null;
  if (!list) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  try {
    const result = await withTenantContext(guard.claims, (db) => setSubjectList(db, { userId: guard.claims.sub }, list, b.subjects));
    return result.ok ? NextResponse.json(result) : NextResponse.json({ error: result.code }, { status: 400 });
  } catch (err) {
    const res = sessionErrorResponse(err);
    if (res) return res;
    throw err;
  }
}
