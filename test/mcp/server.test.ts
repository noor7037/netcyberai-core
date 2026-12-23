import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, accessFor, B_PRINCIPAL, CLASS_A, CLASS_B, grant, M_B_PRINCIPAL, M_PRINCIPAL, PRINCIPAL, RESOURCE, seed, setEnv, staffToken, B } from './helpers';

// Slice 1, commit 2 (docs/45 §4–§6): the MCP server on the whole schema, through the real route, the real tools and
// the real pool. Acceptance: tests 1, 3, 4, 6 and 7 of docs/45 §6, D1 (no student name leaves) and the closed routes.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});
beforeEach(async () => {
  await q(`delete from mcp_rate_windows`);
});

const rpc = (method: string, params: unknown = {}, id = 1) => ({ jsonrpc: '2.0', id, method, params });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function mcp(body: unknown, bearer?: string, method = 'POST'): Promise<{ status: number; json: any; headers: Headers }> {
  const route = await import('@/app/api/mcp/route');
  const headers = new Headers({ 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' });
  if (bearer) headers.set('authorization', `Bearer ${bearer}`);
  const handler = (route as Record<string, unknown>)[method] as ((r: NextRequest) => Promise<Response>) | undefined;
  if (!handler) return { status: 405, json: null, headers: new Headers() };
  const res = await handler(new NextRequest(RESOURCE, { method, headers, body: JSON.stringify(body) }));
  const text = await res.text();
  let json: unknown = text;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { status: res.status, json, headers: res.headers };
}
// Calls in flight for the principal of school A (C630): one row each, stamped with when it started.
const IN_FLIGHT = () => `person:${A}:${PRINCIPAL}:f:`;
const slots = (n: number, secondsAgo: number) =>
  q(`insert into mcp_rate_windows (bucket, window_start, hits) select $1 || gen_random_uuid()::text, now() - make_interval(secs => $3), 1 from generate_series(1, $2)`, [IN_FLIGHT(), n, secondsAgo]);
const running = async () => Number((await q(`select count(*)::int n from mcp_rate_windows where bucket like $1`, [`${IN_FLIGHT()}%`]))[0].n);
const call = (name: string, args: unknown, bearer: string) => mcp(rpc('tools/call', { name, arguments: args }), bearer);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const value = (r: { json: any }) => JSON.parse(r.json.result.content[0].text);

describe('the door (test 1): only an MCP access token for this address', () => {
  it('no token, a session token, another audience: 401 with where to sign in; no headers leak a token', async () => {
    const none = await mcp(rpc('tools/list'));
    expect(none.status).toBe(401);
    expect(none.headers.get('www-authenticate')).toBe('Bearer resource_metadata="https://www.netcyberai.test/.well-known/oauth-protected-resource"');
    const g = await grant(db);
    for (const bad of [await staffToken(), await staffToken(PRINCIPAL, 'principal', A, M_PRINCIPAL, 'aal2', g), await accessFor(g, PRINCIPAL, 0, 'https://other.example/api/mcp')]) {
      const r = await mcp(rpc('tools/list'), bad);
      expect(r.status).toBe(401);
      expect(r.headers.get('www-authenticate')).toContain('error="invalid_token"');
    }
    expect((await mcp(rpc('tools/list'), await accessFor(g))).status).toBe(200);
    // A revoked grant: the next call fails at once.
    await q(`update mcp_grants set revoked_at = now(), revoke_reason = 'person' where grant_id = $1`, [g]);
    expect((await mcp(rpc('tools/list'), await accessFor(g))).status).toBe(401);
    // Signing out everywhere: a token of the old version is refused.
    const g2 = await grant(db);
    expect((await mcp(rpc('tools/list'), await accessFor(g2, PRINCIPAL, 7))).status).toBe(401);
  });

  it('POST only: there is no stream (GET) and no session (DELETE); a browser is sent to the guide', async () => {
    const route = await import('@/app/api/mcp/route');
    expect(Object.keys(route).filter((k) => /^[A-Z]+$/.test(k)).sort()).toEqual(['GET', 'POST']);
    const { NextRequest } = await import('next/server');
    const get = (accept: string) => route.GET(new NextRequest('https://www.netcyberai.com/api/mcp', { headers: { accept, host: 'www.netcyberai.com' } }));
    const page = get('text/html,application/xhtml+xml');
    expect(page.status).toBe(303);
    expect(page.headers.get('location')).toBe('https://www.netcyberai.com/app/help/connect-an-assistant');
    const stream = get('text/event-stream');
    expect(stream.status).toBe(405);
    expect(stream.headers.get('allow')).toBe('POST');
  });

  it('tools: the reads are marked read only, the draft is not destructive; nothing approves', async () => {
    const r = await mcp(rpc('tools/list'), await accessFor(await grant(db)));
    const tools = r.json.result.tools as { name: string; annotations: { readOnlyHint: boolean; destructiveHint: boolean } }[];
    expect(tools.map((t) => t.name).sort()).toEqual(['context', 'find', 'list', 'read', 'school_change_status', 'school_draft_change', 'write_routes']);
    for (const t of tools) expect(t.annotations).toMatchObject({ readOnlyHint: t.name !== 'school_draft_change', destructiveHint: false });
    expect(tools.map((t) => t.name).join(' ')).not.toMatch(/approve|live|apply/);
  });
});

describe('closed routes: money, files, identity, location', () => {
  it('no open route matches the safety net, and none is a write', async () => {
    const { ASSISTANT_READS, CLOSED_NET, CLOSED_TO_ASSISTANTS, assistantRead } = await import('@/lib/mcp/tools');
    expect(ASSISTANT_READS.length).toBeGreaterThan(20);
    for (const e of ASSISTANT_READS) {
      expect(e.method).toBe('GET');
      expect(CLOSED_NET.test(e.path), e.path).toBe(false);
    }
    for (const path of CLOSED_TO_ASSISTANTS) expect(assistantRead(`GET ${path}`), path).toBeNull();
    for (const write of ['POST classes', 'PATCH students/:studentId', 'DELETE classes/:classId']) expect(assistantRead(write)).toBeNull();
  });

  it('reading a closed route answers "not a route", without running it', async () => {
    const g = await grant(db);
    const r = value(await call('read', { reads: [{ route: 'GET payroll/runs' }, { route: 'POST classes' }, { route: 'GET students/:studentId/qr-token', params: { studentId: 'x' } }] }, await accessFor(g)));
    expect(r.results.map((x: { status: number }) => x.status)).toEqual([404, 404, 404]);
  });
});

describe('reads: as the person, read only, D1 names, caps (tests 3, 6, 7)', () => {
  it('no student name leaves; at most 25 rows a list, with how many more; refs and [S] codes are stable within a grant', async () => {
    const g = await grant(db);
    const token = await accessFor(g);
    const r = await call('read', { reads: [{ route: 'GET students', query: { classId: CLASS_A, limit: 100 } }] }, token);
    expect(r.status).toBe(200);
    const text = r.json.result.content[0].text as string;
    expect(text).not.toMatch(/Kumar|Child \d/);
    expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
    const v = JSON.parse(text);
    const students = v.results[0].answer.students as unknown[];
    expect(students).toHaveLength(26);
    expect(students[25]).toBe('… and 35 more');
    expect(JSON.stringify(students[0])).toMatch(/\[S[A-HJ-NP-Z2-9]{6}\]/);
    expect(JSON.stringify(students[0])).toMatch(/ref_[A-Za-z0-9_-]{32}/);
    expect(v.names).toBe('Names stay in the School app: https://www.netcyberai.test/app');
    // The same student has the same code and reference on a second call of the same grant.
    const again = JSON.parse((await call('read', { reads: [{ route: 'GET students', query: { classId: CLASS_A, limit: 100 } }] }, token)).json.result.content[0].text);
    expect(JSON.stringify(again.results[0].answer.students[0])).toBe(JSON.stringify(students[0]));
    // Under another grant, the same student looks different.
    const other = JSON.parse((await call('read', { reads: [{ route: 'GET students', query: { classId: CLASS_A, limit: 100 } }] }, await accessFor(await grant(db)))).json.result.content[0].text);
    expect(JSON.stringify(other.results[0].answer.students[0])).not.toBe(JSON.stringify(students[0]));
  });

  it('a reference opens only under the grant that made it (test 6), and a made-up one is refused', async () => {
    const gA = await grant(db);
    const gB = await grant(db);
    const { encodeRef } = await import('@/lib/mcp/refs');
    const ref = encodeRef(gA, CLASS_A);
    const mine = value(await call('read', { reads: [{ route: 'GET students', query: { classId: ref, limit: 2 } }] }, await accessFor(gA)));
    expect(mine.results[0].ok).toBe(true);
    const theirs = value(await call('read', { reads: [{ route: 'GET students', query: { classId: ref, limit: 2 } }] }, await accessFor(gB)));
    expect(theirs.results[0]).toMatchObject({ ok: false, status: 400 });
    const madeUp = value(await call('read', { reads: [{ route: 'GET students', query: { classId: 'ref_' + 'A'.repeat(32) } }] }, await accessFor(gA)));
    expect(madeUp.results[0]).toMatchObject({ ok: false, status: 400 });
  });

  it('a grant of school A never sees school B, even with B’s raw id', async () => {
    const g = await grant(db);
    const r = value(await call('read', { reads: [{ route: 'GET students', query: { classId: CLASS_B, limit: 5 } }] }, await accessFor(g)));
    expect(JSON.stringify(r)).not.toContain('Elsewhere');
    const b = await grant(db, B_PRINCIPAL, M_B_PRINCIPAL, B, 'principal');
    const rb = value(await call('read', { reads: [{ route: 'GET classes' }] }, await accessFor(b, B_PRINCIPAL)));
    expect(rb.results[0].ok).toBe(true);
    expect(rb.results[0].answer.classes ?? rb.results[0].answer).toHaveLength(1);
  });

  it('at most 5 reads a call; the answer stays within 24 KB', async () => {
    const g = await grant(db);
    const six = await call('read', { reads: Array.from({ length: 6 }, () => ({ route: 'GET classes' })) }, await accessFor(g));
    expect(six.json.result?.isError ?? six.json.error).toBeTruthy();
    const five = await call('read', { reads: Array.from({ length: 5 }, () => ({ route: 'GET students', query: { classId: CLASS_A, limit: 100 } })) }, await accessFor(g));
    expect(Buffer.byteLength(five.json.result.content[0].text)).toBeLessThanOrEqual(24 * 1024 + 200);
    expect(JSON.parse(five.json.result.content[0].text).results).toHaveLength(5);
  });

  it('the record of each call holds no payload: tool, routes, counts and time only', async () => {
    const g = await grant(db);
    await call('read', { reads: [{ route: 'GET students', query: { classId: CLASS_A, limit: 100 } }] }, await accessFor(g));
    const rows = await q(`select * from mcp_calls where grant_id = $1`, [g]);
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0]).sort()).toEqual(['bytes_sent', 'call_id', 'created_at', 'grant_id', 'ms', 'outcome', 'routes', 'rows_sent', 'school_id', 'tool']);
    expect(rows[0]).toMatchObject({ tool: 'read', routes: ['GET students'], outcome: 'ok', rows_sent: 25, school_id: A });
    expect(JSON.stringify(rows)).not.toMatch(/Kumar|Child/);
  });

  it('nothing an assistant reads changes a row: a GET that writes fails under read only (test 4)', async () => {
    const { withTenantContext } = await import('@/lib/auth/db');
    const g = await grant(db);
    const claims = { sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: g, mcp: { grantId: g, scope: 'read' } } as never;
    const before = await q(`select count(*)::int n from audit_log`).catch(() => [{ n: 0 }]);
    await expect(withTenantContext(claims, (c) => c.query(`update students set admission_no = admission_no || 'x' where school_id = '${A}'`))).rejects.toThrow(/read-only transaction/);
    expect(await q(`select count(*)::int n from students where admission_no like '%x'`)).toEqual([{ n: 0 }]);
    expect(await q(`select count(*)::int n from audit_log`).catch(() => [{ n: 0 }])).toEqual(before);
  });
});

describe('no name spelled back by search (D1)', () => {
  it('free-text filters are refused and not offered; the search-only routes are closed', async () => {
    const { assistantRead } = await import('@/lib/mcp/tools');
    expect(assistantRead('GET students/search')).toBeNull();
    expect(assistantRead('GET search')).toBeNull();
    const g = await grant(db);
    const listed = value(await call('list', { module: 'students' }, await accessFor(g)));
    for (const r of listed.routes) expect(r.query).not.toContain('search');
    const r = value(await call('read', { reads: [{ route: 'GET students', query: { classId: CLASS_A, search: 'Child 001' } }] }, await accessFor(g)));
    expect(r.results[0]).toMatchObject({ ok: false, status: 400 });
    expect(JSON.stringify(r)).not.toMatch(/\[S/);
  });
});

describe('school_change_status: the change requests this connection drafted, read only', () => {
  it('lists them with references, never another person’s, an in-app one or another connection’s; approving is not offered', async () => {
    const helpers = await import('./helpers');
    const g = await grant(db);
    const other = await grant(db);
    const draft = (grantId: string, title: string) =>
      db.pg.exec(
        `begin; select set_config('app.channel', 'mcp', true), set_config('app.mcp_grant', '${grantId}', true);
         insert into agent_requests (school_id, title, steps, tier, diff_hash, created_by, created_role, status, channel, mcp_grant_id)
           values ('${A}', '${title}', '[{"endpoint":"POST classes"}]', 1, repeat('a', 64), '${PRINCIPAL}', 'principal', 'ready', 'mcp', '${grantId}'); commit;`
      );
    await draft(g, 'Add 6-B for priya@example.com');
    await draft(other, 'Another connection');
    await q(
      `insert into agent_requests (school_id, title, steps, tier, diff_hash, created_by, created_role) values
        ($1, 'In the app', '[{"endpoint":"POST classes"}]', 1, repeat('b', 64), $2, 'principal'),
        ($1, 'Someone else', '[{"endpoint":"POST classes"}]', 1, repeat('c', 64), $3, 'school_admin')`,
      [A, PRINCIPAL, helpers.OFFICE]
    );
    const v = value(await call('school_change_status', {}, await accessFor(g)));
    expect(v.requests).toHaveLength(1);
    expect(Object.keys(v.requests[0]).sort()).toEqual(['applied_at', 'created_at', 'request', 'status', 'tier']);
    expect(JSON.stringify(v)).not.toMatch(/priya|Add 6-B/);
    expect(v.requests[0].request).toMatch(/^ref_/);
    expect(v.note).toContain('approved only by a person');
  });
});

describe('per-grant limits (test 8, through the door)', () => {
  it('only tool calls count (C629, C630): protocol steps pass; over the minute the call gets a tool answer to wait, not a failure', async () => {
    const g = await grant(db);
    const token = await accessFor(g);
    await q(`delete from mcp_rate_windows`);
    for (let i = 0; i < 40; i++) expect((await mcp(rpc('tools/list', {}, i), token)).status).toBe(200);
    const minute = `person:${A}:${PRINCIPAL}:m`;
    const seed = (n: number) => q(`insert into mcp_rate_windows (bucket, window_start, hits) values ($1, to_timestamp(floor(extract(epoch from now()) / 60) * 60), $2) on conflict (bucket, window_start) do update set hits = $2`, [minute, n]);
    await seed(118);
    const ok = await mcp(rpc('tools/call', { name: 'list', arguments: {} }, 100), token);
    expect(ok.status).toBe(200);
    expect(ok.json.result.isError).toBeFalsy();
    await seed(120);
    const over = await mcp(rpc('tools/call', { name: 'list', arguments: {} }, 101), token);
    expect(over.status).toBe(200);
    expect(over.json.id).toBe(101);
    expect(over.json.result.isError).toBe(true);
    expect(over.json.result.content[0].text).toMatch(/^Nothing was run: .* Wait \d+ seconds/);
    expect(Number(over.headers.get('retry-after'))).toBeGreaterThan(0);
    // A refused call is on the record as refused, with no routes.
    expect((await q(`select outcome, routes from mcp_calls where grant_id = $1 order by created_at desc limit 1`, [g]))[0]).toEqual({ outcome: 'refused', routes: [] });
    // The protocol steps are still answered, and the in-flight count came back down.
    expect((await mcp(rpc('tools/list', {}, 102), token)).status).toBe(200);
    expect(await running()).toBe(0);
  }, 120_000);

  it('a sixth call while five are running is told to wait, and nothing runs; a batch takes one place per call and is held whole', async () => {
    const g = await grant(db);
    const token = await accessFor(g);
    await q(`delete from mcp_rate_windows`);
    await slots(5, 0);
    const held = await mcp(rpc('tools/call', { name: 'list', arguments: {} }, 7), token);
    expect(held.json.result.isError).toBe(true);
    expect(held.json.result.content[0].text).toMatch(/already running/);
    expect(await running()).toBe(5);
    // Three running: a batch of three tool calls would make six, so all of it is held and none of it runs.
    await q(`delete from mcp_rate_windows`);
    await slots(3, 0);
    const batch = await mcp([rpc('tools/call', { name: 'list', arguments: {} }, 1), rpc('tools/call', { name: 'list', arguments: {} }, 2), rpc('tools/call', { name: 'context', arguments: {} }, 3)], token);
    expect(batch.status).toBe(429);
    expect(await running()).toBe(3);
    expect(await q(`select count(*)::int n from mcp_calls where grant_id = $1 and outcome = 'ok'`, [g])).toEqual([{ n: 0 }]);
  });

  it('calls started in the last minute still count after the minute turns; a call left by a dead process stops counting after 35 seconds', async () => {
    const g = await grant(db);
    const token = await accessFor(g);
    await q(`delete from mcp_rate_windows`);
    await slots(5, 20); // started 20 seconds ago, whatever minute that was
    expect((await mcp(rpc('tools/call', { name: 'list', arguments: {} }, 8), token)).json.result.isError).toBe(true);
    await q(`delete from mcp_rate_windows`);
    await slots(5, 40); // left behind 40 seconds ago
    const ok = await mcp(rpc('tools/call', { name: 'list', arguments: {} }, 9), token);
    expect(ok.json.result.isError).toBeFalsy();
  });
});
