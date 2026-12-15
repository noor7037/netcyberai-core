import { createHmac } from 'node:crypto';
import { withBackendConnection } from '@/lib/auth/db';
import { mcpTokenSecret } from '@/lib/auth/env';
import { clientIp } from '@/lib/onboarding/intake';

// Limits for the staff MCP and its sign-in (docs/45 §5), counted in Postgres so every server instance shares them:
// there is no other shared store. One statement per hit: a fixed window, created or counted up, and the new count.
//
// Who is limited by what. An assistant's servers call from a few shared addresses on behalf of every school, so a limit
// per address on signed-in traffic would hold back every school together. Signed-in calls are limited per grant;
// addresses only before sign-in (registration, the token endpoint, a call with no valid token), with room for one
// assistant serving many schools.
// Per grant, only tool calls count (C629): an assistant such as ChatGPT sends the protocol's own steps (initialize, the tool
// list, notifications) around every call, and fires several calls at once, so 30 requests a minute stopped it mid-task.
// The protocol steps have their own generous ceiling, which only a runaway client reaches.
export const LIMITS = {
  grantPerMinute: 120,
  grantPerDay: 5000,
  grantProtocolPerMinute: 600,
  registerPerIpHour: 200,
  tokenPerIpMinute: 600,
  anonymousPerIpMinute: 300,
  draftsPerGrantDay: 40,
} as const;

export async function overLimit(bucket: string, windowSeconds: number, limit: number): Promise<boolean> {
  const { rows } = await withBackendConnection((db) =>
    db.query(
      `insert into mcp_rate_windows (bucket, window_start, hits)
       values ($1, to_timestamp(floor(extract(epoch from now()) / $2) * $2), 1)
       on conflict (bucket, window_start) do update set hits = mcp_rate_windows.hits + 1
       returning hits`,
      [bucket, windowSeconds]
    )
  );
  return Number(rows[0]?.hits ?? 0) > limit;
}

// The address is kept only as a keyed hash: the counters never hold an address that could be read back.
export function ipBucket(headers: Headers, purpose: string): string {
  const hash = createHmac('sha256', mcpTokenSecret()).update(`nca-mcp-ip:${clientIp(headers)}`).digest('hex').slice(0, 32);
  return `${purpose}:ip:${hash}`;
}

export const grantBucket = (grantId: string, span: 'm' | 'd') => `grant:${grantId}:${span}`;

// A signed-in tool call: within both of its grant's windows. `calls` is how many tool calls the request carries.
export async function grantOverLimit(grantId: string, calls = 1): Promise<boolean> {
  let over = false;
  for (let i = 0; i < calls; i++) {
    if (await overLimit(grantBucket(grantId, 'm'), 60, LIMITS.grantPerMinute)) over = true;
    else if (await overLimit(grantBucket(grantId, 'd'), 86_400, LIMITS.grantPerDay)) over = true;
  }
  return over;
}

// Any signed-in request, tool call or protocol step: the ceiling for a runaway client.
export const grantProtocolOverLimit = (grantId: string) => overLimit(`grant:${grantId}:p`, 60, LIMITS.grantProtocolPerMinute);

// Seconds until the current one-minute window ends (what Retry-After says).
export const secondsToNextMinute = (now = Date.now()) => 60 - Math.floor((now / 1000) % 60);
