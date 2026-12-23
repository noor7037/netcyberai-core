// The live tutor call's relay (docs/54, C656): a Supabase Edge Function. Deploy with JWT verification off (a browser
// cannot send a header on a WebSocket; the one-time ticket in the first message is the authentication). Secrets: the
// built-in SUPABASE_DB_URL; optional VERTEX_SERVICE_ACCOUNT_JSON (a Google service account key with "Vertex AI User")
// and VERTEX_LIVE_LOCATION (default asia-south1). Without the service account the express mode key in the ticket is used.
//
// Limits (supabase.com/docs/guides/functions/limits, read 23 Dec 2026): a worker's wall clock is 150 seconds on the Free
// plan, so one connection lasts at most one block (under that) and the phone opens the next with a fresh ticket and the
// resumption handle. WebSockets: supabase.com/docs/guides/functions/websockets (waitUntil keeps the worker while the
// socket is open). The outbound socket uses npm:ws, which can send headers. Nothing here stores or logs audio, words,
// tickets or keys.
import postgres from 'npm:postgres@3.4.5';
import WebSocketNode from 'npm:ws@8.18.0';
import {
  TurnWords, b64url, inputFrame, openWithTicket, parseClient, parseServer, resumeFor, resumeHandle, setupFrame, ticketHash, toolResponseFrame, toolUrlOk, upstreamFor,
  type RelayEvent, type RelaySetup, type ResumeToken, type ToolCall, type VertexAuth,
} from './core.ts';

declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (req: Request) => Response): void; upgradeWebSocket(req: Request): { socket: WebSocket; response: Response } };
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

const START_MS = 5_000;
const READY_MS = 8_000;
// A block's own end, plus a moment for the phone to move to the next one; under the worker's limit.
const GRACE_MS = 8_000;
const BLOCK_MAX_MS = 145_000;
const TOOLS_PER_BLOCK = 30;

const sql = postgres(Deno.env.get('SUPABASE_DB_URL') ?? '', { max: 2, prepare: false });

// The ticket is used up by reading it: one delete, returning, so two sockets can never both have it.
async function takeTicket(ticket: string): Promise<RelaySetup | null> {
  const hash = await ticketHash(ticket);
  const rows = await sql`delete from control.live_relay_tickets where ticket_hash = ${hash} and expires_at > now() returning sealed`;
  await sql`delete from control.live_relay_tickets where expires_at <= now()`;
  const setup = rows[0] ? await openWithTicket(ticket, String(rows[0].sealed)) : null;
  return setup && toolUrlOk(setup.toolUrl) ? setup : null;
}

let cached: { token: string; until: number } | null = null;
const json = (v: unknown) => b64url(new TextEncoder().encode(JSON.stringify(v)));

// Google's service account flow (developers.google.com/identity/protocols/oauth2/service-account): a signed JWT for an
// access token, kept in the worker for less than its hour.
async function accessToken(email: string, pem: string): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${json({ alg: 'RS256', typ: 'JWT' })}.${json({ iss: email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const signature = b64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned))));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    redirect: 'error',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
    signal: AbortSignal.timeout(READY_MS),
  });
  const body = (await res.json().catch(() => null)) as { access_token?: string } | null;
  if (!res.ok || !body?.access_token) throw new Error('token');
  cached = { token: body.access_token, until: Date.now() + 45 * 60_000 };
  return body.access_token;
}

async function authFor(setup: RelaySetup): Promise<VertexAuth> {
  const raw = Deno.env.get('VERTEX_SERVICE_ACCOUNT_JSON');
  if (!raw) return { kind: 'express', apiKey: setup.apiKey };
  const sa = JSON.parse(raw) as { client_email: string; private_key: string; project_id: string };
  return { kind: 'service_account', token: await accessToken(sa.client_email, sa.private_key), project: sa.project_id, location: Deno.env.get('VERTEX_LIVE_LOCATION') ?? 'asia-south1' };
}

async function api(setup: RelaySetup, body: unknown): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(setup.toolUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${setup.callToken}` },
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    });
    return res.ok ? ((await res.json()) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function serve(phone: WebSocket): Promise<void> {
  let finished = () => {};
  const open = new Promise<void>((r) => (finished = r));
  let setup: RelaySetup | null = null;
  let upstream: InstanceType<typeof WebSocketNode> | null = null;
  let ready = false;
  let closed = false;
  let started = false;
  let timer = setTimeout(() => shut(null), START_MS);
  let tools = 0;
  let ending: 'tutor' | 'hand_over' | null = null;
  const cancelled = new Set<string>();
  const words = new TurnWords();
  let checks: Promise<void> = Promise.resolve();

  const tell = (e: RelayEvent) => {
    if (phone.readyState === WebSocket.OPEN) phone.send(JSON.stringify(e));
  };

  // After each turn both sides' words go to the app's safety check. Unsafe ends the call; a check that could not be made
  // ends the live voice too (the phone falls back to the call that checks before it speaks).
  const moderate = () => {
    const turn = words.take();
    const s = setup;
    if (!turn || !s) return;
    checks = checks.then(async () => {
      const got = await api(s, { action: 'moderate', ...turn });
      if (got?.safe !== true) shut(got?.safe === false ? 'unsafe' : 'failed');
    });
  };

  function shut(reason: 'unsafe' | 'tutor' | 'hand_over' | 'failed' | null) {
    if (closed) return;
    moderate();
    if (reason) tell({ t: 'end', reason });
    closed = true;
    // No session began: the block's seconds go back to the child's day.
    const s = setup;
    if (s && !ready) checks = checks.then(async () => void (await api(s, { action: 'failed_start' })));
    clearTimeout(timer);
    try {
      upstream?.close(1000);
    } catch { /* already closed */ }
    try {
      phone.close(1000);
    } catch { /* already closed */ }
    // The worker stays until the last words are checked.
    void checks.then(finished, finished);
  }

  const runTools = async (s: RelaySetup, calls: ToolCall[]) => {
    for (const call of calls) {
      if (++tools > TOOLS_PER_BLOCK) return shut('failed');
      const got = await api(s, { action: 'tool', name: call.name, args: call.args });
      if (closed || cancelled.has(call.id)) continue;
      const board = got?.board;
      if (Array.isArray(board) && board.length) tell({ t: 'board', blocks: board });
      if (call.name === 'end_or_hand_over' && got) ending = call.args.action === 'hand_over' ? 'hand_over' : 'tutor';
      upstream?.send(toolResponseFrame(call, got?.answer ?? { error: 'not_available' }));
    }
  };

  const connect = async (s: RelaySetup, resume: ResumeToken | null) => {
    try {
      const target = upstreamFor(await authFor(s), s.model);
      if (!target) return shut('failed');
      const handle = await resumeHandle(s.resumeKey, resume);
      // The phone may have left while the token was fetched.
      if (closed) return;
      const ws = new WebSocketNode(target.url, { headers: target.headers });
      upstream = ws;
      ws.on('open', () => ws.send(setupFrame(target.model, s.system, handle)));
      ws.on('error', () => undefined);
      ws.on('close', () => shut('failed'));
      ws.on('message', (data: { toString(): string }) => {
        if (closed) return;
        for (const e of parseServer(data.toString())) {
          if (e.t === 'ready') {
            if (ready) continue;
            ready = true;
            clearTimeout(timer);
            timer = setTimeout(() => shut(null), Math.min(BLOCK_MAX_MS, s.grantSeconds * 1000 + GRACE_MS));
            tell({ t: 'ready' });
          } else if (e.t === 'audio') tell(e);
          else if (e.t === 'heard' || e.t === 'said') {
            words.add(e.t === 'heard' ? 'user' : 'tutor', e.text);
            tell(e);
          } else if (e.t === 'interrupted') {
            tell(e);
            moderate();
          } else if (e.t === 'turn') {
            tell(e);
            moderate();
            if (ending) {
              const why = ending;
              void checks.then(() => shut(why));
            }
          } else if (e.t === 'tool') void runTools(s, e.calls);
          else if (e.t === 'tool_cancel') e.ids.forEach((i) => cancelled.add(i));
          else if (e.t === 'handle') void resumeFor(s.resumeKey, e.handle).then((r) => tell({ t: 'resume', resume: r }));
          else if (e.t === 'go_away') tell({ t: 'renew' });
          else shut('failed');
        }
      });
    } catch {
      shut('failed');
    }
  };

  phone.onmessage = async (ev: MessageEvent) => {
    const m = parseClient(ev.data);
    if (!m) return;
    if (m.t === 'start') {
      if (started) return;
      started = true;
      // From here one limit covers the ticket, the token and Google's answer.
      clearTimeout(timer);
      timer = setTimeout(() => shut('failed'), READY_MS);
      const taken = await takeTicket(m.ticket).catch(() => null);
      if (!taken) return shut('failed');
      setup = taken;
      // Gone already: nothing began, so the seconds go back.
      if (closed) return void EdgeRuntimeWait(api(taken, { action: 'failed_start' }));
      return void connect(taken, m.resume);
    }
    if (!ready || closed) return;
    if (m.t === 'text') words.add('user', m.text);
    upstream?.send(inputFrame(m));
  };
  phone.onclose = () => shut(null);
  phone.onerror = () => undefined;
  return open;
}

const EdgeRuntimeWait = (p: Promise<unknown>) => {
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(p);
};

Deno.serve((req) => {
  if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('websocket only', { status: 400 });
  const { socket, response } = Deno.upgradeWebSocket(req);
  const open = serve(socket);
  EdgeRuntimeWait(open);
  return response;
});
