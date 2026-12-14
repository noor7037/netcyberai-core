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
export const LIMITS = {
  grantPerMinute: 30,
  grantPerDay: 600,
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

// A signed-in call: within both of its grant's windows.
export async function grantOverLimit(grantId: string): Promise<boolean> {
  if (await overLimit(grantBucket(grantId, 'm'), 60, LIMITS.grantPerMinute)) return true;
  return overLimit(grantBucket(grantId, 'd'), 86_400, LIMITS.grantPerDay);
}
