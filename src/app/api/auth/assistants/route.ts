import { NextRequest, NextResponse } from 'next/server';
import { withTenantContext } from '@/lib/auth/db';
import { sessionErrorResponse } from '@/lib/auth/session-error-response';
import { canAccessApp } from '@/lib/auth/guards';
import { sessionOf } from '@/lib/auth/surfaces';
import type { AppSessionClaims } from '@/lib/auth/types';
import { writeAuditLog } from '@/lib/audit/log';
import { assistantsOpen, changeConnection, CONNECT_ROLES, disconnect, endRange, recentCalls, setSchoolSwitch, setTeacherSwitch, standingGrants, type ConnectionChange } from '@/lib/mcp/oauth';
import { areasFor } from '@/lib/mcp/tools';

// "Connected assistants" on the account page (docs/45 §2): the staff MCP grants still standing. A person sees and
// disconnects their own, and may pause or resume them, set an earlier end date and choose the parts of the school they
// see (C625; the same for the principal and the office on any of the school's); the principal and the office admin see and disconnect any of the school's, and switch
// assistants off or on for the whole school. The principal alone lets teachers connect. No change here
// asks for the password again (C667): the signed-in session is the proof, as for connecting (C628), and every change is
// in the audit log. A support session (viewing as someone) can take access away, never give it.
// The School app's own session only.
export const dynamic = 'force-dynamic';
const NO_STORE = { 'Cache-Control': 'no-store' };
const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

async function session(req: NextRequest): Promise<AppSessionClaims | null> {
  const claims = await sessionOf((name) => req.cookies.get(name)?.value, 'app');
  return claims && canAccessApp(claims) && !claims.mcp ? claims : null;
}

// A switch turned on or off, in the school's audit log.
async function switched(claims: AppSessionClaims, eventAction: string, enabled: boolean): Promise<void> {
  await withTenantContext(claims, (db) =>
    writeAuditLog(db, { schoolId: claims.schoolId, actorUserId: claims.sub, actorRole: claims.role, eventAction, targetType: 'mcp_school_switches', targetId: claims.schoolId, afterState: { enabled } })
  );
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
    const view = grants.map((g) => ({
      grantId: g.grantId,
      clientName: g.clientName,
      createdAt: g.createdAt,
      lastUsedAt: g.lastUsedAt,
      calls30d: g.calls30d,
      mine: g.userId === claims.sub,
      byName: names.get(g.userId) ?? '',
      paused: g.pausedAt !== null,
      ...endRange(g.expiresAt),
      areas: g.areas,
      allowedAreas: areasFor(g.role),
    }));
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
  const body = (await req.json().catch(() => null)) as { action?: unknown; grantId?: unknown; enabled?: unknown; date?: unknown; areas?: unknown } | null;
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
  // C625: one connection's own controls. Resuming and widening what it sees give access back, so a support session
  // may not do them.
  if (typeof body?.grantId === 'string' && (body.action === 'pause' || body.action === 'resume' || body.action === 'end' || body.action === 'areas')) {
    const mine = (await standingGrants(claims.schoolId, claims.sub, office)).find((g) => g.grantId === body.grantId);
    if (!mine) return answer({ error: 'not_found' }, 404);
    let change: ConnectionChange;
    let widens = body.action === 'resume';
    if (body.action === 'pause') change = { kind: 'pause' };
    else if (body.action === 'resume') change = { kind: 'resume' };
    else if (body.action === 'end') {
      if (typeof body.date !== 'string') return answer({ error: 'bad_date' }, 400);
      change = { kind: 'end', date: body.date };
    } else {
      const asked = body.areas === null ? null : Array.isArray(body.areas) && body.areas.every((a: unknown) => typeof a === 'string') ? (body.areas as string[]) : undefined;
      if (asked === undefined) return answer({ error: 'bad_areas' }, 400);
      change = { kind: 'areas', areas: asked };
      widens = mine.areas !== null && (asked === null || asked.some((a) => !mine.areas!.includes(a)));
    }
    if (widens && claims.impersonation) return answer({ error: 'forbidden' }, 403);
    const done = await changeConnection(mine.grantId, { userId: claims.sub, schoolId: claims.schoolId, office }, change, areasFor);
    if (!done.ok) return answer({ error: done.error }, done.error === 'not_found' ? 404 : 400);
    await withTenantContext(claims, (db) =>
      writeAuditLog(db, {
        schoolId: claims.schoolId,
        actorUserId: claims.sub,
        actorRole: claims.role,
        eventAction: `mcp.connection_${body.action === 'end' ? 'end_date' : body.action}`,
        targetType: 'mcp_grants',
        targetId: mine.grantId,
        beforeState: { paused_at: done.before.pausedAt, expires_at: done.before.expiresAt, areas: done.before.areas },
        afterState: { paused_at: done.after.pausedAt, expires_at: done.after.expiresAt, areas: done.after.areas },
      })
    );
    return answer({ ok: true });
  }
  if (body?.action === 'school' && typeof body.enabled === 'boolean') {
    if (!office) return answer({ error: 'forbidden' }, 403);
    if (body.enabled && claims.impersonation) return answer({ error: 'forbidden' }, 403);
    await setSchoolSwitch(claims.schoolId, body.enabled, claims.sub);
    await switched(claims, 'mcp.school_switch', body.enabled);
    return answer({ ok: true });
  }
  // Teachers' assistants (Slice 2B, docs/47): the principal's own choice, not the office's.
  if (body?.action === 'teachers' && typeof body.enabled === 'boolean') {
    if (claims.role !== 'principal') return answer({ error: 'forbidden' }, 403);
    if (body.enabled && claims.impersonation) return answer({ error: 'forbidden' }, 403);
    await setTeacherSwitch(claims.schoolId, body.enabled, claims.sub);
    await switched(claims, 'mcp.teachers_switch', body.enabled);
    return answer({ ok: true });
  }
  return answer({ error: 'bad_request' }, 400);
}
