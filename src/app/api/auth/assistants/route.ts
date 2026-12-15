import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { canAccessApp } from '@/lib/auth/guards';
import { requireStepUp } from '@/lib/auth/step-up';
import { sessionOf } from '@/lib/auth/surfaces';
import type { AppSessionClaims } from '@/lib/auth/types';
import { assistantsOpen, CONNECT_ROLES, disconnect, recentCalls, setSchoolSwitch, setTeacherSwitch, standingGrants } from '@/lib/mcp/oauth';

// "Connected assistants" on the account page (docs/45 §2): the staff MCP grants still standing. A person sees and
// disconnects their own; the principal and the office admin see and disconnect any of the school's, and switch
// assistants off (or on again, after a step-up) for the whole school. The principal alone lets teachers connect. Disconnecting needs no step-up: it only takes
// access away. The School app's own session only.
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'no-store' };
const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

async function session(req: NextRequest): Promise<AppSessionClaims | null> {
  const claims = await sessionOf((name) => req.cookies.get(name)?.value, 'app');
  return claims && canAccessApp(claims) && !claims.mcp ? claims : null;
}

export async function GET(req: NextRequest) {
  const claims = await session(req);
  if (!claims) return answer({ error: 'not authenticated' }, 401);
  const office = CONNECT_ROLES.includes(claims.role);
  try {
    const grants = await standingGrants(claims.schoolId, claims.sub, office);
    // C622: what the assistants looked up (the tool, the areas, rows sent), never the question or the answer.
    const calls = await recentCalls(claims.schoolId, claims.sub, office);
    // Names of the people who connected, read as this person in their own school (and their session checked live).
    const ids = [...new Set([...grants.map((g) => g.userId), ...calls.map((c) => c.userId)])];
    const names = await withTenantContext(claims, async (db) =>
      ids.length ? new Map((await db.query(`select user_id, display_name from users where school_id = $1 and user_id = any($2::uuid[])`, [claims.schoolId, ids])).rows.map((r) => [String(r.user_id), String(r.display_name ?? '')])) : new Map<string, string>()
    );
    const view = grants.map((g) => ({ grantId: g.grantId, clientName: g.clientName, createdAt: g.createdAt, lastUsedAt: g.lastUsedAt, calls30d: g.calls30d, mine: g.userId === claims.sub, byName: names.get(g.userId) ?? '' }));
    const activity = calls.map((c) => ({ at: c.at, clientName: c.clientName, tool: c.tool, areas: c.areas, rows: c.rows, outcome: c.outcome, mine: c.userId === claims.sub, byName: names.get(c.userId) ?? '' }));
    return answer({ grants: view, activity, office, principal: claims.role === 'principal', open: await assistantsOpen(claims.schoolId) });
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
}

export async function POST(req: NextRequest) {
  if (req.headers.get('origin') !== req.nextUrl.origin) return answer({ error: 'cross_site' }, 403);
  const claims = await session(req);
  if (!claims) return answer({ error: 'not authenticated' }, 401);
  const office = CONNECT_ROLES.includes(claims.role);
  const body = (await req.json().catch(() => null)) as { action?: unknown; grantId?: unknown; enabled?: unknown } | null;
  try {
    await withTenantContext(claims, async () => null); // the session, checked live
  } catch (err) {
    const resp = sessionErrorResponse(err);
    if (resp) return resp;
    throw err;
  }
  if (body?.action === 'disconnect' && typeof body.grantId === 'string') {
    const done = await disconnect(body.grantId, { userId: claims.sub, schoolId: claims.schoolId, office });
    return done ? answer({ ok: true }) : answer({ error: 'not_found' }, 404);
  }
  if (body?.action === 'school' && typeof body.enabled === 'boolean') {
    if (!office) return answer({ error: 'forbidden' }, 403);
    if (body.enabled) {
      if (claims.impersonation) return answer({ error: 'forbidden' }, 403);
      const stepUp = await requireStepUp(req, claims);
      if (stepUp) return stepUp;
    }
    await setSchoolSwitch(claims.schoolId, body.enabled, claims.sub);
    return answer({ ok: true });
  }
  // Teachers' assistants (Slice 2B, docs/47): the principal's own choice, not the office's. On asks for the
  // authenticator; off takes access away at once and needs none.
  if (body?.action === 'teachers' && typeof body.enabled === 'boolean') {
    if (claims.role !== 'principal') return answer({ error: 'forbidden' }, 403);
    if (body.enabled) {
      if (claims.impersonation) return answer({ error: 'forbidden' }, 403);
      const stepUp = await requireStepUp(req, claims);
      if (stepUp) return stepUp;
    }
    await setTeacherSwitch(claims.schoolId, body.enabled, claims.sub);
    return answer({ ok: true });
  }
  return answer({ error: 'bad_request' }, 400);
}
