import { NextRequest, NextResponse } from 'next/server';
import { canAccessApp } from '@/lib/auth/guards';
import { withPlatformService } from '@/lib/auth/db';
import { kickJobs } from '@/lib/jobs/handlers';
import { jobQueue } from '@/lib/jobs/pg-queue';
import { t, type Lang } from '@/lib/i18n';
import { sessionOf } from '@/lib/auth/surfaces';
import { assistantsOpen, checkAuthorize, errorRedirect, grantAndCode, mayConnect, publicOrigin } from '@/lib/mcp/oauth';

// The person's answer on the consent page (docs/45 §2). Allowing needs, in this order: the School app's own session
// (never another area's), this same site as the sender, the principal's or the office admin's role (or a teacher's, once the
// principal allows teachers), no "view as a school", and the assistants switched on. One tap (C628): the person signed in on
// this device is the proof; no code is asked again. Instead every new connection is emailed to the person, with where to
// disconnect it. The request the assistant made is checked again here from its own words; nothing the page sends is trusted.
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
  // A parent's connection (the family MCP's address) is made only from the Family app (docs/51, C635).
  if (request.audience === 'family') return answer({ error: 'family_resource' }, 400);
  if (body?.decision !== 'allow') return answer({ redirect: errorRedirect(request.redirectUri, 'access_denied', request.state, origin) });
  const open = await assistantsOpen(claims.schoolId);
  if (!mayConnect(claims.role, open)) return answer({ error: 'role' }, 403);
  if (claims.impersonation) return answer({ error: 'impersonation' }, 403);
  if (!open.platform || !open.school) return answer({ error: 'switched_off' }, 403);
  const redirect = await grantAndCode(claims, request, origin);
  await tellConnected(claims, request.client.clientName, origin).catch(() => {}); // the notice never stops the connection // the notice never stops the connection
  return answer({ redirect });
}

// The email that says a new assistant was connected, in the person's language: which assistant, which school, and where
// to pause or disconnect it. Nothing from the school's records is in it.
async function tellConnected(claims: NonNullable<Awaited<ReturnType<typeof sessionOf>>>, client: string, origin: string): Promise<void> {
  const key = `email.send:assistant_connected:${claims.sub}:${Date.now()}`;
  // The platform connection: a school session may not queue an email itself (row level security on jobs).
  const queued = await withPlatformService(async (db) => {
    const r = (await db.query(`select u.email, u.ui_language, s.name from users u join schools s on s.school_id = $2 where u.user_id = $1`, [claims.sub, claims.schoolId])).rows[0];
    if (!r?.email) return false;
    const lang: Lang = r.ui_language === 'hi' ? 'hi' : 'en';
    const words = { client, school: String(r.name ?? '') };
    await jobQueue.enqueue(db, {
      type: 'email.send',
      idempotencyKey: key,
      schoolId: claims.schoolId,
      payload: {
        to: [r.email],
        template: 'assistant_connected',
        data: {
          subject: t(lang, 'mcp.connected.email.subject', words),
          lead: t(lang, 'mcp.connected.email.lead', words),
          notYou: t(lang, 'mcp.connected.email.notYou'),
          open: t(lang, 'mcp.connected.email.open'),
          url: `${origin}/app/account?tab=assistants`,
        },
      },
    });
    return true;
  });
  if (queued) await kickJobs([key]);
}
