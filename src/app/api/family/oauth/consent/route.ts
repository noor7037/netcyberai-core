import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { emailSenderFromEnv, noReplyFromAddress } from '@/lib/email/sender';
import { listChildren } from '@/lib/family/children';
import { checkPin } from '@/lib/family/pin';
import { familyRead, jsonBody, requireFamily } from '@/lib/family/request';
import { t, type Lang } from '@/lib/i18n';
import { checkAuthorize, errorRedirect, familyGrantAndCode, parentsOpen, publicOrigin } from '@/lib/mcp/family-oauth';

// A parent's answer on the connect page (docs/51 §8; C615, C633, C635). Allowing needs, in this order: the Family app's
// own session (on a child's own phone, only that child: C641), this same site as the sender, the assistant's request checked
// again from its own words (the family MCP's address, read only), the parents' switch on, one child of this account, and
// the parent PIN entered on this screen (a wrong PIN counts towards the PIN's own wait). Then a 30-day, read-only grant
// for that one child, and an email to the parent saying which assistant was connected and where to disconnect it.
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'no-store' };
// Every answer ends the remembered request from sign-in (middleware's ncf_connect).
const answer = (body: unknown, status = 200) => {
  const res = NextResponse.json(body, { status, headers: NO_STORE });
  res.cookies.set('ncf_connect', '', { path: '/family', maxAge: 0 });
  return res;
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const origin = publicOrigin(req.headers, req.nextUrl.origin);
  if (req.headers.get('origin') !== origin) return answer({ error: 'cross_site' }, 403);
  const g = await requireFamily(req);
  if (g.error) return g.error;
  const body = await jsonBody(req);
  const check = await checkAuthorize(new URLSearchParams(typeof body.query === 'string' ? body.query : ''), origin);
  if (!check.ok) return 'show' in check ? answer({ error: check.show }, 400) : answer({ redirect: check.redirect });
  const { request } = check;
  if (request.audience !== 'family') return answer({ error: 'not_family' }, 400);
  if (body.decision !== 'allow') return answer({ redirect: errorRedirect(request.redirectUri, 'access_denied', request.state, origin) });
  if (!(await parentsOpen())) return answer({ error: 'switched_off' }, 403);
  const childId = typeof body.childId === 'string' && UUID.test(body.childId) ? body.childId : null;
  const pin = typeof body.pin === 'string' && /^\d{6}$/.test(body.pin) ? body.pin : null;
  if (!childId) return answer({ error: 'child' }, 400);
  // A child's own phone (C641) may connect only its own child; the parent PIN below is still required.
  if (g.session.device && g.session.device.childId !== childId) return answer({ error: 'child' }, 403);
  if (!pin) return answer({ error: 'wrong' }, 400);
  const accountId = g.session.accountId;
  // The PIN and the child, in the account's own transaction (a wrong try is kept).
  const seen = await familyRead(g.session, async (db) => {
    const pinCheck = await checkPin(db, accountId, pin);
    if (pinCheck.status !== 'ok') return { pin: pinCheck } as const;
    const own = (await listChildren(db, accountId)).some((c) => c.childId === childId);
    const acc = (await db.query(`select email, ui_language from family.accounts where account_id = $1`, [accountId])).rows[0];
    return { pin: pinCheck, own, email: acc?.email ? String(acc.email) : null, lang: (acc?.ui_language === 'hi' ? 'hi' : 'en') as Lang } as const;
  });
  if (!seen) return answer({ error: 'not_signed_in' }, 401);
  if (seen.pin.status === 'wait') return answer({ error: 'wait', minutes: seen.pin.minutes }, 429);
  if (seen.pin.status !== 'ok') return answer({ error: seen.pin.status }, 403);
  if (!('own' in seen) || !seen.own) return answer({ error: 'child' }, 404);
  const redirect = await familyGrantAndCode({ accountId, childId }, request, origin);
  if (seen.email) await tellConnected(seen.email, seen.lang, request.client.clientName, origin).catch(() => {}); // the notice never stops the connection
  return answer({ redirect });
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
// Which assistant was connected and where to disconnect it. No child's name and nothing from the child's records.
async function tellConnected(to: string, lang: Lang, client: string, origin: string): Promise<void> {
  const sender = emailSenderFromEnv();
  if (!sender) return;
  const url = `${origin}/family/parent`;
  const subject = t(lang, 'fam.mcp.email.subject', { client });
  const lead = t(lang, 'fam.mcp.email.lead', { client });
  const notYou = t(lang, 'fam.mcp.email.notYou');
  await sender.send({
    to: [to],
    from: noReplyFromAddress(),
    subject,
    text: `${lead}\n\n${notYou}\n${url}`,
    html: `<p>${esc(lead)}</p><p>${esc(notYou)}</p><p><a href="${esc(url)}">${esc(url)}</a></p>`,
    // The key names no address: a hash of the recipient, the assistant and the minute.
    idempotencyKey: `family_assistant_connected:${createHash('sha256').update(`${to}|${client}|${new Date().toISOString().slice(0, 16)}`).digest('hex').slice(0, 32)}`,
  });
}
