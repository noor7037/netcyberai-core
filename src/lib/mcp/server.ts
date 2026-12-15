import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Auth } from '@/lib/agent/call';
import { SessionRevokedError } from '@/lib/auth/db';
import { signMcpDelegation, verifyMcpAccessToken } from '@/lib/auth/jwt';
import { accessCookieOf } from '@/lib/auth/surfaces';
import type { SessionClaims, SessionRole } from '@/lib/auth/types';
import { liveGrant, PAUSED_MESSAGE, pausedOwner, publicOrigin, recordCall, resourceUrl } from './oauth';
import { enterInFlight, grantProtocolOverLimit, ipBucket, LIMITS, limit, overLimit, toolCallOver, type Layer } from './rate';
import { log } from '@/lib/observability/log';
import { requestIdFrom } from '@/lib/observability/request-id';
import { MAX_DRAFT_STEPS } from '@/lib/agent/engine';
import { contextTool, draftTool, findTool, listTool, MAX_READS, readTool, statusTool, writeRoutes } from './tools';
import { instructionsFor, promptsFor } from './guide';
import { isFault, raiseFaultTicket, type Fault } from './faults';

// The staff MCP (docs/45, Slice 1): Streamable HTTP, stateless, plain JSON answers, one server per request. Each call:
//   1. the bearer is an MCP access token for this address (never a session cookie, never another kind of token);
//   2. its grant is checked live (mcp_grant_live): revoked, paused, expired, the person, their membership and role, the
//      school's account, the platform switch and the school's switch;
//   3. the grant's own limits (per minute, per day), counted in Postgres;
//   4. the person's claims, marked with the grant, become a 60-second token on the in-process requests only.
// What the tools may do, and what reaches the assistant, is in tools.ts and refs.ts.

// The model's rules, the context tool and the prompts: guide.ts.

type Ctx = { claims: SessionClaims; auth: Auth; grantId: string; origin: string };
type ToolText = { content: { type: 'text'; text: string }[]; isError?: boolean };
const text = (value: unknown, isError = false): ToolText => ({ content: [{ type: 'text', text: JSON.stringify(value) }], ...(isError ? { isError: true } : {}) });

// A fault in the School app itself (a route answering 500 or more, or a tool that throws) raises a ticket with the
// SchoolingRoot team at once, and the answer tells the assistant its number and where the person follows it (C623).
async function run(ctx: Ctx, tool: string, work: () => Promise<{ value: unknown; routes?: string[]; rows?: number; bytes?: number; faults?: Fault[] }>): Promise<ToolText> {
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
    const support = done.faults?.length ? await raiseFaultTicket(ctx, tool, done.faults) : null;
    out = text(support && done.value && typeof done.value === 'object' ? { ...(done.value as object), support } : done.value);
    bytes = done.bytes ?? Buffer.byteLength(out.content[0].text);
  } catch (err) {
    outcome = err instanceof SessionRevokedError ? 'refused' : 'failed';
    const support = outcome === 'failed' ? await raiseFaultTicket(ctx, tool, []) : null;
    out = text({ error: outcome === 'refused' ? 'this connection has ended; connect again from the School app' : 'the School app could not answer', ...(support ? { support } : {}) }, true);
  }
  await recordCall({ grantId: ctx.grantId, schoolId: ctx.claims.schoolId as string, tool, routes, outcome, rows, bytes, ms: Date.now() - started }).catch(() => {});
  return out;
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
// A draft saves a change request for a person to approve; it changes nothing in the school by itself.
const DRAFTS = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } as const;
const scalar = z.union([z.string().max(200), z.number(), z.boolean()]);

function serverFor(ctx: Ctx): McpServer {
  const server = new McpServer({ name: 'school-app', title: 'School app', version: '1.1.0' }, { instructions: instructionsFor(ctx.claims) });
  server.registerTool(
    'context',
    { title: 'Who, when and what', description: 'Call first. Today’s date in India, the role you work for, what you may read and draft, and, for a teacher, their own classes. Use this date, never your own.', inputSchema: {}, annotations: READ_ONLY },
    async () => run(ctx, 'context', async () => ({ value: await contextTool(ctx) }))
  );
  server.registerTool(
    'list',
    { title: 'Modules and routes', description: 'The modules of the School app you may read, or, with a module, its read routes (route id, what it answers, its path values and query).', inputSchema: { module: z.string().max(60).optional() }, annotations: READ_ONLY },
    async ({ module }) => run(ctx, 'list', async () => ({ value: listTool(module, ctx.claims) }))
  );
  server.registerTool(
    'find',
    { title: 'Find the route for a question', description: 'The read routes that may answer a question, best first.', inputSchema: { question: z.string().min(1).max(300) }, annotations: READ_ONLY },
    async ({ question }) => run(ctx, 'find', async () => ({ value: findTool(question, ctx.claims) }))
  );
  server.registerTool(
    'read',
    {
      title: 'Read the school’s records',
      description: `Runs up to ${MAX_READS} read routes as the person, and returns what they may see: at most 25 rows a list, about 24 KB in all. Path values go in params, filters in query. Use ref_ references from earlier answers for record ids.`,
      inputSchema: { reads: z.array(z.object({ route: z.string().max(200), params: z.record(scalar).optional(), query: z.record(scalar).optional() })).min(1).max(MAX_READS) },
      annotations: READ_ONLY,
    },
    async ({ reads }) =>
      run(ctx, 'read', async () => {
        const r = await readTool(ctx, reads);
        const faults = r.results.filter((x) => !x.ok && isFault(x.status)).map((x) => ({ route: x.route, status: x.status }));
        return { value: { results: r.results, names: `Names stay in the School app: ${ctx.origin}/app` }, routes: r.routes, rows: r.rows, bytes: r.bytes, faults };
      })
  );
  server.registerTool(
    'school_change_status',
    { title: 'Where your drafts stand', description: 'Your own change requests in the School app and where each stands: ready (waiting for a person), live, stale, failed, discarded or undone. Only a person in the School app approves one.', inputSchema: {}, annotations: READ_ONLY },
    async () => run(ctx, 'school_change_status', async () => ({ value: await statusTool(ctx) }))
  );
  server.registerTool(
    'write_routes',
    { title: 'What you may draft', description: 'The routes you may use in a draft, with the fields each takes and who approves it (you, or the principal). With a module, only that module.', inputSchema: { module: z.string().max(60).optional() }, annotations: READ_ONLY },
    async ({ module }) => run(ctx, 'write_routes', async () => ({ value: writeRoutes(module, ctx.claims) }))
  );
  server.registerTool(
    'school_draft_change',
    {
      title: 'Draft a change for approval',
      description: `Drafts a change (add, update or safely remove records) of 1 to ${MAX_DRAFT_STEPS} steps. It is checked as the person and rolled back: nothing changes and nothing is sent. Returns every change as before → after, the approve_url a person opens in the School app, and the request reference for school_change_status. A step may use an earlier step's answer as $N.field.`,
      inputSchema: {
        title: z.string().min(1).max(200),
        summary: z.string().max(2000).optional(),
        steps: z
          .array(z.object({ route: z.string().max(200), params: z.record(scalar).optional(), query: z.record(scalar).optional(), body: z.record(z.unknown()).optional() }))
          .min(1)
          .max(MAX_DRAFT_STEPS),
      },
      annotations: DRAFTS,
    },
    async (ask) =>
      run(ctx, 'school_draft_change', async () => {
        const r = await draftTool(ctx, ask);
        const { routes, faults, ...value } = r as typeof r & { routes?: string[]; faults?: Fault[] };
        return { value, routes: routes ?? [], faults };
      })
  );
  for (const p of promptsFor(ctx.claims)) {
    const argsSchema = Object.fromEntries(p.args.map((a) => [a.name, a.required ? z.string().max(400).describe(a.description) : z.string().max(400).optional().describe(a.description)]));
    server.registerPrompt(p.name, { title: p.title, description: p.description, argsSchema }, async (args: Record<string, string | undefined>) => ({
      messages: [{ role: 'user' as const, content: { type: 'text' as const, text: p.text(args) } }],
    }));
  }
  return server;
}

const noStore = { 'Cache-Control': 'no-store' };

export async function handleMcp(req: NextRequest): Promise<Response> {
  const started = Date.now();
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
  if (!grant) {
    // A paused connection is told why (C625); it stays signed in. Any other end is a plain invalid token.
    if ((await pausedOwner(token.grantId)) === token.userId) return NextResponse.json({ error: 'paused', error_description: PAUSED_MESSAGE }, { status: 403, headers: noStore });
    return unauthorized('invalid_token');
  }
  if (grant.userId !== token.userId || grant.tokenVersion !== token.tokenVersion) return unauthorized('invalid_token');
  if (await grantProtocolOverLimit(token.grantId)) return slowDown();
  // Only tool calls count (C629, C630), in layers: the person, the school, the whole service (rate.ts). Over a limit, a
  // single call gets an ordinary tool answer saying how long to wait, so the assistant waits instead of reporting the
  // connection as broken; nothing ran and nothing changed, and the answer says so.
  const messages = await req.clone().json().then((b: unknown) => (Array.isArray(b) ? b : [b]), () => []);
  const calls = messages.filter((m) => (m as { method?: unknown })?.method === 'tools/call');
  const tools = calls.map((c) => String((c as { params?: { name?: unknown } }).params?.name ?? '')).filter(Boolean);
  const who = { grantId: token.grantId, userId: grant.userId, schoolId: grant.schoolId };
  const requestId = requestIdFrom(req.headers);
  const done = (status: number, extra: Record<string, unknown> = {}) =>
    log(status >= 500 ? 'error' : 'info', 'mcp.request', { requestId, schoolId: grant.schoolId, grantId: token.grantId, methods: messages.map((m) => String((m as { method?: unknown })?.method ?? '')).slice(0, 10), tools, status, ms: Date.now() - started, ...extra });
  const hold = async (layer: Layer | 'in_flight', wait: number) => {
    done(messages.length === 1 ? 200 : 429, { limited: layer, wait });
    await Promise.all(tools.map((tool) => recordCall({ grantId: token.grantId, schoolId: grant.schoolId, tool, routes: [], outcome: 'refused', rows: 0, bytes: 0, ms: 0 }).catch(() => {})));
    if (messages.length !== 1) return NextResponse.json({ error: 'rate_limited' }, { status: 429, headers: { ...noStore, 'Retry-After': String(wait) } });
    const id = (calls[0] as { id?: unknown }).id ?? null;
    const text =
      layer === 'in_flight'
        ? `Nothing was run: ${limit('personInFlight')} calls from you are already running. Wait ${wait} seconds for them to finish, then send this again.`
        : `Nothing was run: too many calls just now (${layer === 'school' ? 'from this school' : layer === 'service' ? 'across SchoolingRoot' : 'from you'}). Wait ${wait} seconds, then send it again, fewer at once.`;
    return NextResponse.json({ jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text }] } }, { status: 200, headers: { ...noStore, 'Retry-After': String(wait) } });
  };
  let leave: (() => Promise<void>) | null = null;
  if (calls.length) {
    // A batch is counted call by call; the first call over a limit holds the whole batch back before any of it runs.
    for (let i = 0; i < calls.length; i++) {
      const over = await toolCallOver(who);
      if (over) return hold(over.layer, over.wait);
    }
    leave = await enterInFlight(who, calls.length);
    if (!leave) return hold('in_flight', 2);
  }

  // From here on every way out, a thrown error included, gives the in-flight rows back (C630).
  let status = 500;
  const runMcp = async (): Promise<Response> => {
    const claims: SessionClaims & { mcp: NonNullable<SessionClaims['mcp']> } = {
      sub: grant.userId,
      role: grant.role as SessionRole,
      schoolId: grant.schoolId,
      membershipId: grant.membershipId,
      tokenVersion: grant.tokenVersion,
      aal: 'aal2',
      sessionId: token.grantId,
      impersonation: null,
      mcp: { grantId: token.grantId, scope: grant.scope === 'read draft' ? 'read draft' : 'read', areas: grant.areas },
    };
    // The person's own token for this call, on the in-process requests only (callStep): never in a response or a log.
    const auth: Auth = { origin, cookie: `${accessCookieOf('app')}=${await signMcpDelegation(claims)}`, authorization: '' };
    const server = serverFor({ claims, auth, grantId: token.grantId, origin });
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    try {
      const res = await transport.handleRequest(req);
      res.headers.set('Cache-Control', 'no-store');
      status = res.status;
      return res;
    } finally {
      await server.close().catch(() => {});
    }
  };
  try {
    return await runMcp();
  } finally {
    if (leave) await leave();
    done(status);
  }
}
