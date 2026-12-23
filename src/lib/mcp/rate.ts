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
// Signed-in tool calls (C629, C630) are limited in layers, all fixed windows counted in one statement:
//   - the person (one principal, across their assistants): a burst of 15 in 5 seconds, 120 a minute, 5,000 a day,
//     and 5 calls in flight at once;
//   - the school (every person and assistant together): 300 a minute;
//   - the whole service (every school): 1,200 a minute, so one busy school cannot starve the database (60 connections);
//   - per tool: drafts 40 a day per grant, fault tickets 3 a day per grant (below and in faults.ts).
// Only tool calls count. The protocol's own steps (initialize, the tool list, notifications), which an assistant such as
// an assistant sends around every call, have their own ceiling per grant that only a runaway client reaches.
export const LIMITS = {
  personBurst: 15,
  personBurstSeconds: 5,
  personPerMinute: 120,
  personPerDay: 5000,
  personInFlight: 5,
  schoolPerMinute: 300,
  servicePerMinute: 1200,
  grantProtocolPerMinute: 600,
  registerPerIpHour: 200,
  tokenPerIpMinute: 600,
  anonymousPerIpMinute: 300,
  draftsPerGrantDay: 40,
} as const;

// Each tool-call limit can be changed without a code change (C630): MCP_LIMIT_<NAME> in the environment, for example
// MCP_LIMIT_PERSON_PER_MINUTE=180, read on every call. A value that is not a whole number from 1 to 100,000 is ignored,
// so a typo never removes a limit. Rollback: delete the variable.
type Tunable = 'personBurst' | 'personPerMinute' | 'personPerDay' | 'personInFlight' | 'schoolPerMinute' | 'servicePerMinute';
export function limit(name: Tunable): number {
  const raw = process.env[`MCP_LIMIT_${name.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}`];
  const n = Number(raw);
  return raw && Number.isInteger(n) && n >= 1 && n <= 100_000 ? n : LIMITS[name];
}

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

export type Who = { grantId: string; userId: string; schoolId: string };
export type Layer = 'burst' | 'minute' | 'day' | 'school' | 'service';

// One statement counts a tool call in every layer and returns the first layer it is over, or null. A refused call is
// still counted, as before (C629): a client that keeps knocking stays held back.
export async function toolCallOver(who: Who): Promise<{ layer: Layer; wait: number } | null> {
  const person = `person:${who.schoolId}:${who.userId}`;
  const layers: { layer: Layer; bucket: string; seconds: number; limit: number }[] = [
    { layer: 'burst', bucket: `${person}:b`, seconds: LIMITS.personBurstSeconds, limit: limit('personBurst') },
    { layer: 'minute', bucket: `${person}:m`, seconds: 60, limit: limit('personPerMinute') },
    { layer: 'day', bucket: `${person}:d`, seconds: 86_400, limit: limit('personPerDay') },
    { layer: 'school', bucket: `school:${who.schoolId}:m`, seconds: 60, limit: limit('schoolPerMinute') },
    { layer: 'service', bucket: 'service:m', seconds: 60, limit: limit('servicePerMinute') },
  ];
  const { rows } = await withBackendConnection((db) =>
    db.query(
      `insert into mcp_rate_windows (bucket, window_start, hits)
       select b, to_timestamp(floor(extract(epoch from now()) / w) * w), 1 from unnest($1::text[], $2::int[]) as t(b, w)
       on conflict (bucket, window_start) do update set hits = mcp_rate_windows.hits + 1
       returning bucket, hits, extract(epoch from window_start)::bigint as starts`,
      [layers.map((l) => l.bucket), layers.map((l) => l.seconds)]
    )
  );
  const now = Date.now() / 1000;
  for (const l of layers) {
    const r = rows.find((x) => x.bucket === l.bucket);
    if (r && Number(r.hits) > l.limit) return { layer: l.layer, wait: Math.max(1, Math.ceil(Number(r.starts) + l.seconds - now)) };
  }
  return null;
}

// Calls in flight for one person (C630). Each running call holds its own row (a unique bucket under the person's prefix,
// stamped with its start). Entry takes turns per person on a transaction lock: count the person's rows younger than
// IN_FLIGHT_EXPIRY_SECONDS, and write this call's rows only if they fit under the limit. So calls arriving together on
// any number of instances are admitted one after another until the limit is reached, never past it, and never all
// turned away. A row left by a process that died stops counting after the expiry (longer than the route's 30-second
// limit), and the sweep deletes it later. A batch takes one row per tool call it carries, all or none.
export const IN_FLIGHT_EXPIRY_SECONDS = 35;
export async function enterInFlight(who: Who, calls = 1): Promise<(() => Promise<void>) | null> {
  const prefix = `person:${who.schoolId}:${who.userId}:f:`;
  const mine = await withBackendConnection(async (db) => {
    await db.query('begin');
    try {
      await db.query(`select pg_advisory_xact_lock(hashtextextended($1, 0))`, [prefix]);
      const running = Number(
        (await db.query(`select count(*)::int n from mcp_rate_windows where bucket >= $1 and bucket < $1 || '~' and window_start > now() - make_interval(secs => $2)`, [prefix, IN_FLIGHT_EXPIRY_SECONDS])).rows[0].n
      );
      if (running + calls > limit('personInFlight')) {
        await db.query('rollback');
        return null;
      }
      const { rows } = await db.query(
        `insert into mcp_rate_windows (bucket, window_start, hits) select $1 || gen_random_uuid()::text, now(), 1 from generate_series(1, $2) returning bucket`,
        [prefix, calls]
      );
      await db.query('commit');
      return rows.map((r) => String(r.bucket));
    } catch (err) {
      await db.query('rollback').catch(() => {});
      throw err;
    }
  });
  if (!mine) return null;
  return async () => {
    await withBackendConnection((db) => db.query(`delete from mcp_rate_windows where bucket = any($1::text[])`, [mine])).catch(() => {});
  };
}

export const grantProtocolOverLimit = (grantId: string) => overLimit(`grant:${grantId}:p`, 60, LIMITS.grantProtocolPerMinute);

