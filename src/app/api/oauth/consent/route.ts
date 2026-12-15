import { NextRequest, NextResponse } from 'next/server';
import { canAccessApp } from '@/lib/auth/guards';
import { requireStepUp } from '@/lib/auth/step-up';
import { sessionOf } from '@/lib/auth/surfaces';
import { assistantsOpen, checkAuthorize, errorRedirect, grantAndCode, mayConnect, publicOrigin } from '@/lib/mcp/oauth';

// The person's answer on the consent page (docs/45 §2). Allowing needs, in this order: the School app's own session
// (never another area's), this same site as the sender, the principal's or the office admin's role (or a teacher's, once the principal allows teachers), a second factor at
// approval (the authenticator, or an emailed code for an account without one, C619), no "view as a school", the assistants switched on, and a step-up in the last 15 minutes. The request the
// assistant made is checked again here from its own words; nothing the page sends is trusted on its own.
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'no-store' };
const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(req: NextRequest) {
  const origin = publicOrigin(req.headers, req.nextUrl.origin);
  if (req.headers.get('origin') !== origin) return answer({ error: 'cross_site' }, 403);
  const claims = await sessionOf((name) => req.cookies.get(name)?.value, 'app');
  if (!claims || !canAccessApp(claims)) return answer({ error: 'not authenticated' }, 401);
  const body = (await req.json().catch(() => null)) as { decision?: unknown; query?: unknown } | null;
  const check = await checkAuthorize(new URLSearchParams(typeof body?.query === 'string' ? body.query : ''), origin);
  if (!check.ok) return 'show' in check ? answer({ error: check.show }, 400) : answer({ redirect: check.redirect });
  const { request } = check;
  if (body?.decision !== 'allow') return answer({ redirect: errorRedirect(request.redirectUri, 'access_denied', request.state, origin) });
  const open = await assistantsOpen(claims.schoolId);
  if (!mayConnect(claims.role, open)) return answer({ error: 'role' }, 403);
  if (claims.impersonation) return answer({ error: 'impersonation' }, 403);
  if (!open.platform || !open.school) return answer({ error: 'switched_off' }, 403);
  const stepUp = await requireStepUp(req, claims);
  if (stepUp) return stepUp;
  return answer({ redirect: await grantAndCode(claims, request, origin) });
}
