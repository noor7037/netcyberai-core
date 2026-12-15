import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, CLIENT, M_PRINCIPAL, PRINCIPAL, seed, setEnv, u } from '../mcp/helpers';
import type { SessionClaims } from '@/lib/auth/types';

// A Postgres error inside withTenantContext (here the jobs RLS policy refusing a school session's email.send) must
// leave the pooled connection clean for the next caller: no open or aborted transaction, no role, no settings.
// Seen 2026-12-15 on the one-tap consent route: the next withBackendConnection read found no mcp_clients row. The
// cause was the harness, not db.ts: PGlite sent a second ReadyForQuery after a failed parameterized statement, and
// node-pg read every later answer one query late (scripts/harness/db.mjs, dropStrayReadyForQuery). The second case
// is a real db.ts gap: a caller that swallowed the failed statement used to get a "successful" COMMIT that Postgres
// had turned into a ROLLBACK.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const claims: SessionClaims = { sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: u(99) };
const refusedInsert = `insert into jobs (job_id, type, payload, idempotency_key, school_id, max_attempts, next_run_at)
  values (gen_random_uuid(), $1, '{}', 'x-' || gen_random_uuid(), null, 1, now())`;
const refused = (c: { query: (sql: string, params: unknown[]) => Promise<unknown> }) => c.query(refusedInsert, ['email.send']);

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

async function backendState() {
  const { withBackendConnection } = await import('@/lib/auth/db');
  return withBackendConnection(async (c) => {
    const client = (await c.query(`select client_id from mcp_clients where client_id = $1`, [CLIENT])).rows[0];
    const s = (await c.query(`select current_user as who, current_setting('app.current_tenant_id', true) as tenant, now() = statement_timestamp() as outside_tx`)).rows[0];
    // A custom setting that was set once reads '' after its transaction, not null (a Postgres quirk; db.ts, above
    // withSelfContext): both mean unset.
    return { client: client?.client_id ?? null, who: s.who, tenant: s.tenant || null, outside_tx: s.outside_tx };
  });
}

describe('withTenantContext error path', () => {
  it('a thrown RLS error leaves the connection clean for withBackendConnection', async () => {
    const { withTenantContext } = await import('@/lib/auth/db');
    const before = await backendState();
    await expect(withTenantContext(claims, (c) => refused(c))).rejects.toThrow(/row-level security/);
    const after = await backendState();
    expect(after).toEqual(before);
    expect(after.client).toBe(CLIENT);
    expect(after.outside_tx).toBe(true);
  });

  it('a swallowed RLS error fails the call instead of committing an aborted transaction', async () => {
    const { withTenantContext } = await import('@/lib/auth/db');
    const before = await backendState();
    // The consent route's shape: the failing write is caught inside fn and fn carries on.
    await expect(
      withTenantContext(claims, async (c) => {
        await refused(c).catch(() => {});
        return 'ok';
      })
    ).rejects.toThrow();
    const after = await backendState();
    expect(after).toEqual(before);
    expect(after.client).toBe(CLIENT);
  });

  it('the same holds for withPlatformService', async () => {
    const { withPlatformService } = await import('@/lib/auth/db');
    const before = await backendState();
    await expect(withPlatformService((c) => c.query(`select 1/$1::int`, [0]))).rejects.toThrow();
    await expect(withPlatformService(async (c) => { await c.query(`select 1/$1::int`, [0]).catch(() => {}); return 1; })).rejects.toThrow();
    expect(await backendState()).toEqual(before);
  });
});
