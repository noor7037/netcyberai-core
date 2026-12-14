import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Auth } from '@/lib/agent/call';
import { SessionRevokedError } from '@/lib/auth/db';
import { signMcpDelegation, verifyMcpAccessToken } from '@/lib/auth/jwt';
import { accessCookieOf } from '@/lib/auth/surfaces';
import type { SessionClaims, SessionRole } from '@/lib/auth/types';
import { liveGrant, publicOrigin, recordCall, resourceUrl } from './oauth';
import { grantOverLimit, ipBucket, LIMITS, overLimit } from './rate';
import { findTool, listTool, MAX_READS, readTool, statusTool } from './tools';

// The staff MCP (docs/45, Slice 1): Streamable HTTP, stateless, plain JSON answers, one server per request. Each call:
//   1. the bearer is an MCP access token for this address (never a session cookie, never another kind of token);
//   2. its grant is checked live (mcp_grant_live): revoked, expired, the person, their membership and role, the
//      school's account, the platform switch and the school's switch;
//   3. the grant's own limits (per minute, per day), counted in Postgres;
//   4. the person's claims, marked with the grant, become a 60-second token on the in-process requests only.
// What the tools may do, and what reaches the assistant, is in tools.ts and refs.ts.

const INSTRUCTIONS = [
  'Read-only access to one school in the School app, as the person who connected you, with their permissions.',
  'Start with list (modules) or find (a question), then read up to 5 routes at once.',
  'Students appear as codes such as [SK7Q2MX]; their names never leave the School app. Record ids appear as ref_… references, valid only in this connection.',
  'You cannot change, approve or send anything. A change is prepared in the School app, and only a person there approves it.',
].join(' ');

type Ctx = { claims: SessionClaims; auth: Auth; grantId: string; origin: string };
type ToolText = { content: { type: 'text'; text: string }[]; isError?: boolean };
const text = (value: unknown, isError = false): ToolText => ({ content: [{ type: 'text', text: JSON.stringify(value) }], ...(isError ? { isError: true } : {}) });

async function run(ctx: Ctx, tool: string, work: () => Promise<{ value: unknown; routes?: string[]; rows?: number; bytes?: number }>): Promise<ToolText> {
  const started = Date.now();
  let outcome: 'ok' | 'refused' | 'failed' = 'ok';
  let out: ToolText;
  let routes: string[] = [];
  let rows = 0;
  let bytes = 0;
  try {
    const done = await work();
    routes = done.routes ?? [];
    rows = done.rows ?? 0;
    out = text(done.value);
    bytes = done.bytes ?? Buffer.byteLength(out.content[0].text);
  } catch (err) {
    outcome = err instanceof SessionRevokedError ? 'refused' : 'failed';
    out = text({ error: outcome === 'refused' ? 'this connection has ended; connect again from the School app' : 'the School app could not answer; try again' }, true);
  }
  await recordCall({ grantId: ctx.grantId, schoolId: ctx.claims.schoolId as string, tool, routes, outcome, rows, bytes, ms: Date.now() - started }).catch(() => {});
  return out;
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
const scalar = z.union([z.string().max(200), z.number(), z.boolean()]);

function serverFor(ctx: Ctx): McpServer {
  const server = new McpServer({ name: 'school-app', version: '1.0.0' }, { instructions: INSTRUCTIONS });
  server.registerTool(
    'list',
    { description: 'The modules of the School app you may read, or, with a module, its read routes (route id, what it answers, its path values and query).', inputSchema: { module: z.string().max(60).optional() }, annotations: READ_ONLY },
    async ({ module }) => run(ctx, 'list', async () => ({ value: listTool(module) }))
  );
  server.registerTool(
    'find',
    { description: 'The read routes that may answer a question, best first.', inputSchema: { question: z.string().min(1).max(300) }, annotations: READ_ONLY },
    async ({ question }) => run(ctx, 'find', async () => ({ value: findTool(question) }))
  );
  server.registerTool(
    'read',
    {
      description: `Runs up to ${MAX_READS} read routes as the person, and returns what they may see: at most 25 rows a list, about 24 KB in all. Path values go in params, filters in query. Use ref_ references from earlier answers for record ids.`,
      inputSchema: { reads: z.array(z.object({ route: z.string().max(200), params: z.record(scalar).optional(), query: z.record(scalar).optional() })).min(1).max(MAX_READS) },
      annotations: READ_ONLY,
    },
    async ({ reads }) =>
      run(ctx, 'read', async () => {
        const r = await readTool(ctx, reads);
        return { value: { results: r.results, names: `Names stay in the School app: ${ctx.origin}/app` }, routes: r.routes, rows: r.rows, bytes: r.bytes };
      })
  );
  server.registerTool(
    'status',
    { description: 'Your own change requests in the School app and where each stands. Only a person in the School app approves one.', inputSchema: {}, annotations: READ_ONLY },
    async () => run(ctx, 'status', async () => ({ value: await statusTool(ctx) }))
  );
  return server;
}

const noStore = { 'Cache-Control': 'no-store' };

export async function handleMcp(req: NextRequest): Promise<Response> {
  const origin = publicOrigin(req.headers, req.nextUrl.origin);
  const unauthorized = (error?: 'invalid_token') =>
    NextResponse.json(
      { error: error ?? 'unauthorized' },
      { status: 401, headers: { ...noStore, 'WWW-Authenticate': `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"${error ? `, error="${error}"` : ''}` } }
    );
  const slowDown = () => NextResponse.json({ error: 'rate_limited' }, { status: 429, headers: { ...noStore, 'Retry-After': '60' } });

  const bearer = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '')?.[1];
  const token = bearer ? await verifyMcpAccessToken(bearer, resourceUrl(origin)) : null;
  if (!token) {
    if (await overLimit(ipBucket(req.headers, 'mcp-anon'), 60, LIMITS.anonymousPerIpMinute)) return slowDown();
    return unauthorized(bearer ? 'invalid_token' : undefined);
  }
  const grant = await liveGrant(token.grantId);
  if (!grant || grant.userId !== token.userId || grant.tokenVersion !== token.tokenVersion) return unauthorized('invalid_token');
  if (await grantOverLimit(token.grantId)) return slowDown();

  const claims: SessionClaims & { mcp: NonNullable<SessionClaims['mcp']> } = {
    sub: grant.userId,
    role: grant.role as SessionRole,
    schoolId: grant.schoolId,
    membershipId: grant.membershipId,
    tokenVersion: grant.tokenVersion,
    aal: 'aal2',
    sessionId: token.grantId,
    impersonation: null,
    mcp: { grantId: token.grantId, scope: 'read' },
  };
  // The person's own token for this call, on the in-process requests only (callStep): never in a response or a log.
  const auth: Auth = { origin, cookie: `${accessCookieOf('app')}=${await signMcpDelegation(claims)}`, authorization: '' };
  const server = serverFor({ claims, auth, grantId: token.grantId, origin });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    const res = await transport.handleRequest(req);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } finally {
    await server.close().catch(() => {});
  }
}
