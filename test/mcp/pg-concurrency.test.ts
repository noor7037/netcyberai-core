import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Client } from 'pg';
import { NextRequest } from 'next/server';
import { A, accessFor, grant, M_PRINCIPAL, PRINCIPAL, RESOURCE, seed } from './helpers';

// Concurrency proofs for C630 on real PostgreSQL, never PGlite (PGlite runs one statement at a time, so it cannot
// produce a race). Skipped unless MCP_PG_URL names an empty database on a throwaway cluster: run
// `bash scripts/mcp_pg_concurrency.sh`, which makes one, runs this file and deletes it.
//
// Negative control (run by hand, not kept as a switch in product code): delete the `pg_advisory_xact_lock` line in
// enterInFlight (src/lib/mcp/rate.ts) and the in-flight tests fail (seen: 6 admitted in a round, 22 running at once);
// delete it in saveDraft (src/lib/mcp/tools.ts) and the save-step test fails (seen: 4 copies saved). Put them back.
//
// "Instances": INSTANCES separate copies of the app's modules (vi.resetModules), each with its own connection pool of
// 10, as separate serverless instances have. Every call below runs on its own Postgres connection, at the same time.
const URL = process.env.MCP_PG_URL;
const INSTANCES = 4;
const ROOT = path.resolve(__dirname, '../..');
const SKIPPED = new Set(['20260930064005_b2_jobs_scheduler.sql', '20260930064359_b2_jobs_runner_secret_digest.sql', '20260930070018_b2_pg_net_extensions_schema.sql']);

let admin: Client;
const q = async (sql: string, params: unknown[] = []) => (await admin.query(sql, params)).rows;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Instance = { rate: typeof import('@/lib/mcp/rate'); tools: typeof import('@/lib/mcp/tools'); POST: (req: NextRequest) => Promise<Response>; db: typeof import('@/lib/auth/db') };
const instances: Instance[] = [];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const who = { grantId: '', userId: PRINCIPAL, schoolId: A };
const inFlightRows = async () => Number((await q(`select count(*)::int n from mcp_rate_windows where bucket like $1`, [`person:${A}:${PRINCIPAL}:f:%`]))[0].n);

describe.skipIf(!URL)('real PostgreSQL concurrency (C630)', () => {
  beforeAll(async () => {
    admin = new Client({ connectionString: URL });
    await admin.connect();
    const standIns = readFileSync(path.join(ROOT, 'scripts/harness/db.mjs'), 'utf8').match(/const SUPABASE_STAND_INS = `([\s\S]*?)`;/)![1];
    await admin.query(standIns);
    for (const file of readdirSync(path.join(ROOT, 'supabase/migrations')).sort()) {
      if (SKIPPED.has(file)) continue;
      await admin.query(`set search_path to public, extensions;\n${readFileSync(path.join(ROOT, 'supabase/migrations', file), 'utf8')}`);
    }
    await admin.query(`update control.settings set value = '"off"'::jsonb where key = 'ai.testing_mode'`);
    await seed({ pg: { exec: (sql: string) => admin.query(sql), query: (sql: string, p: unknown[]) => admin.query(sql, p) } });
    process.env.DATABASE_URL = URL;
    process.env.DB_POOL_MAX = '10';
    process.env.APP_SESSION_SECRET = 'test-only-secret-for-slice1-staff-mcp-sessions-0123456789';
    process.env.MCP_JWT_SECRET = 'test-only-secret-for-slice1-staff-mcp-assistants-9876543210';
    // Only the limit under test may refuse: the rate layers are lifted far above what these tests send.
    for (const k of ['PERSON_BURST', 'PERSON_PER_MINUTE', 'PERSON_PER_DAY', 'SCHOOL_PER_MINUTE', 'SERVICE_PER_MINUTE', 'GRANT_PROTOCOL_PER_MINUTE']) process.env[`MCP_LIMIT_${k}`] = '100000';
    for (let i = 0; i < INSTANCES; i++) {
      vi.resetModules();
      instances.push({ rate: await import('@/lib/mcp/rate'), tools: await import('@/lib/mcp/tools'), POST: (await import('@/app/api/mcp/route')).POST, db: await import('@/lib/auth/db') });
    }
    expect(new Set(instances.map((x) => x.db)).size).toBe(INSTANCES); // separate module copies, so separate pools
  }, 300_000);
  afterAll(async () => {
    for (const x of instances) await x.db.endPool();
    await admin?.end();
  });

  it('20 calls entering at the same moment from 4 instances: exactly 5 admitted, never more (20 rounds)', async () => {
    const admittedPerRound: number[] = [];
    for (let round = 0; round < 20; round++) {
      await q(`delete from mcp_rate_windows`);
      // Nobody leaves until every call has its answer, so the admitted count is the number running together.
      const results = await Promise.all(Array.from({ length: 20 }, (_, i) => instances[i % INSTANCES].rate.enterInFlight(who)));
      const admitted = results.filter(Boolean) as Array<() => Promise<void>>;
      admittedPerRound.push(admitted.length);
      expect(admitted.length).toBe(5);
      expect(await inFlightRows()).toBe(admitted.length);
      await Promise.all(admitted.map((leave) => leave()));
      expect(await inFlightRows()).toBe(0);
    }
    console.log(`[pg-concurrency] admitted per round of 20 simultaneous: ${admittedPerRound.join(',')}`);
  }, 120_000);

  it('40 workers on 4 instances for 5 seconds, each holding its place 30 to 150 ms: never more than 5 running', async () => {
    await q(`delete from mcp_rate_windows`);
    let live = 0;
    let peak = 0;
    let admitted = 0;
    let held = 0;
    const until = Date.now() + 5_000;
    const backends = new Set<number>();
    const sampler = (async () => {
      while (Date.now() < until) {
        const rows = await q(`select pid from pg_stat_activity where datname = current_database() and backend_type = 'client backend'`);
        rows.forEach((r) => backends.add(Number(r.pid)));
        await sleep(100);
      }
    })();
    await Promise.all(
      Array.from({ length: 40 }, async (_, w) => {
        while (Date.now() < until) {
          const leave = await instances[w % INSTANCES].rate.enterInFlight(who);
          if (!leave) {
            held++;
            await sleep(10 + (w % 7) * 3);
            continue;
          }
          admitted++;
          live++;
          peak = Math.max(peak, live);
          await sleep(30 + ((w * 37) % 121));
          live--; // counted down before the row is deleted, so `live` never overstates what the database holds
          await leave();
        }
      })
    );
    await sampler;
    console.log(`[pg-concurrency] rolling: admitted ${admitted}, held ${held}, peak running ${peak}, distinct Postgres backends seen ${backends.size}`);
    expect(peak).toBeLessThanOrEqual(5);
    expect(admitted).toBeGreaterThan(20);
    expect(backends.size).toBeGreaterThan(INSTANCES);
    expect(await inFlightRows()).toBe(0);
  }, 60_000);

  it('through the HTTP route: 10 simultaneous tool calls with 5 already running are all told to wait; with none running, none fail and every place is given back', async () => {
    const g = await grant({ pg: admin }, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read');
    const token = await accessFor(g);
    const send = (i: number) =>
      instances[i % INSTANCES]
        .POST(
          new NextRequest(RESOURCE, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${token}` },
            body: JSON.stringify({ jsonrpc: '2.0', id: i, method: 'tools/call', params: { name: 'list', arguments: {} } }),
          })
        )
        .then(async (r) => ({ status: r.status, json: JSON.parse(await r.text()) }));
    await q(`delete from mcp_rate_windows`);
    await q(`insert into mcp_rate_windows (bucket, window_start, hits) select $1 || gen_random_uuid()::text, now(), 1 from generate_series(1, 5)`, [`person:${A}:${PRINCIPAL}:f:`]);
    const full = await Promise.all(Array.from({ length: 10 }, (_, i) => send(i)));
    expect(full.every((r) => r.status === 200 && r.json.result.isError === true && /already running/.test(r.json.result.content[0].text))).toBe(true);
    expect(await inFlightRows()).toBe(5);
    await q(`delete from mcp_rate_windows`);
    const open = await Promise.all(Array.from({ length: 10 }, (_, i) => send(i)));
    const ran = open.filter((r) => !r.json.result.isError).length;
    const waited = open.filter((r) => r.json.result.isError && /already running/.test(r.json.result.content[0].text)).length;
    console.log(`[pg-concurrency] route, 10 at once: ran ${ran}, told to wait ${waited}`);
    expect(ran + waited).toBe(10);
    expect(ran).toBeGreaterThan(0);
    expect(await inFlightRows()).toBe(0);
  }, 60_000);

  // One module copy here, on 10 separate Postgres connections: a draft's check loads its route lazily, and in one test
  // process that route always comes from the newest copy, which would mix copies. The lock is in Postgres, so how many
  // instances send the drafts does not change what it serializes.
  it('10 identical drafts arriving at once on 10 connections: exactly one change request, and every caller that succeeded has its id (5 rounds)', async () => {
    process.env.MCP_LIMIT_PERSON_IN_FLIGHT = '100'; // let all ten reach the draft code at once
    await q(`update control.settings set value = '"on"'::jsonb where key = 'mcp.drafts'`);
    try {
      for (let round = 0; round < 5; round++) {
        await q(`delete from mcp_rate_windows`);
        const g = await grant({ pg: admin }, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
        const token = await accessFor(g);
        const name = `9-${'PQRST'[round]}`;
        const args = { title: `Add class ${name}`, summary: 'A new section for the new term', steps: [{ route: 'POST classes', body: { name, grade: '9', section: name.slice(-1) } }] };
        const answers = await Promise.all(
          Array.from({ length: 10 }, (_, i) =>
            instances[INSTANCES - 1]
              .POST(
                new NextRequest(RESOURCE, {
                  method: 'POST',
                  headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${token}` },
                  body: JSON.stringify({ jsonrpc: '2.0', id: i, method: 'tools/call', params: { name: 'school_draft_change', arguments: args } }),
                })
              )
              .then(async (r) => JSON.parse(JSON.parse(await r.text()).result.content[0].text))
          )
        );
        const ok = answers.filter((a) => a.ok);
        const ids = new Set(ok.map((a) => a.approve_url.split('/').pop()));
        const saved = await q(`select request_id from agent_requests where mcp_grant_id = $1`, [g]);
        console.log(`[pg-concurrency] drafts round ${round + 1}: ${ok.length} of 10 succeeded, ${ids.size} distinct request id(s), ${saved.length} saved`);
        expect(saved).toHaveLength(1);
        expect(ok.length).toBe(10);
        expect([...ids]).toEqual([String(saved[0].request_id)]);
      }
    } finally {
      delete process.env.MCP_LIMIT_PERSON_IN_FLIGHT;
    }
  }, 120_000);

  it('the save step alone, 10 identical saves at the same instant from 4 instances: exactly one change request, all 10 get its id (20 rounds)', async () => {
    for (let round = 0; round < 20; round++) {
      const g = await grant({ pg: admin }, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
      const claims = { sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: g, impersonation: null, mcp: { grantId: g, scope: 'read draft', areas: [] } } as never;
      const hash = String(round).padStart(64, 'a');
      const draft = { title: 'Add class 9-Z', summary: 'A new section', steps: JSON.stringify([{ endpoint: 'POST classes', body: { name: '9-Z', grade: '9', section: 'Z' } }]), tier: 1, preview: '{}', hash };
      const ids = await Promise.all(Array.from({ length: 10 }, (_, i) => instances[i % INSTANCES].tools.saveDraft(claims, g, draft)));
      const saved = await q(`select request_id from agent_requests where mcp_grant_id = $1`, [g]);
      if (round === 0 || saved.length !== 1) console.log(`[pg-concurrency] save step round ${round + 1}: ${new Set(ids).size} distinct id(s), ${saved.length} saved`);
      expect(saved).toHaveLength(1);
      expect(new Set(ids)).toEqual(new Set([String(saved[0].request_id)]));
    }
  }, 120_000);

  // Failure and clean-up (C630): an error after entry, a connection that dies holding the lock, and a save that fails
  // after taking its lock leave no running slot, no half-saved request and no advisory lock behind.
  const advisoryLocks = async () => Number((await q(`select count(*)::int n from pg_locks where locktype = 'advisory'`))[0].n);

  it('an error after entry (the delegation cannot be signed) still gives the place back', async () => {
    await q(`delete from mcp_rate_windows`);
    const g = await grant({ pg: admin }, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read');
    const token = await accessFor(g);
    const secret = process.env.APP_SESSION_SECRET;
    delete process.env.APP_SESSION_SECRET;
    try {
      const outcome = await instances[0]
        .POST(
          new NextRequest(RESOURCE, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${token}` },
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list', arguments: {} } }),
          })
        )
        .then(
          (r) => `answered ${r.status}`,
          (e: Error) => `threw ${e.message}`
        );
      expect(outcome).toMatch(/APP_SESSION_SECRET|answered 5/);
    } finally {
      process.env.APP_SESSION_SECRET = secret;
    }
    expect(await inFlightRows()).toBe(0);
    expect(await advisoryLocks()).toBe(0);
  }, 60_000);

  it('a connection that dies while holding the entry lock releases it and leaves no row', async () => {
    await q(`delete from mcp_rate_windows`);
    const doomed = new Client({ connectionString: URL });
    await doomed.connect();
    doomed.on('error', () => {});
    const prefix = `person:${A}:${PRINCIPAL}:f:`;
    await doomed.query('begin');
    await doomed.query(`select pg_advisory_xact_lock(hashtextextended($1, 0))`, [prefix]);
    await doomed.query(`insert into mcp_rate_windows (bucket, window_start, hits) values ($1 || 'doomed', now(), 1)`, [prefix]);
    const pid = (await doomed.query('select pg_backend_pid() pid')).rows[0].pid;
    // Another instance trying to enter now waits on the lock; the holder's backend is then killed mid-transaction.
    const waiting = instances[1].rate.enterInFlight(who);
    await sleep(200);
    await q(`select pg_terminate_backend($1)`, [pid]);
    const leave = await waiting;
    expect(leave).not.toBeNull(); // admitted once the dead holder's transaction is rolled back
    expect(await q(`select bucket from mcp_rate_windows where bucket = $1`, [`${prefix}doomed`])).toEqual([]);
    await leave!();
    expect(await inFlightRows()).toBe(0);
    expect(await advisoryLocks()).toBe(0);
  }, 60_000);

  it('a save that fails after taking its lock saves nothing and frees the lock for the next identical save', async () => {
    const g = await grant({ pg: admin }, PRINCIPAL, M_PRINCIPAL, A, 'principal', 'read draft');
    const claims = { sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: g, impersonation: null, mcp: { grantId: g, scope: 'read draft', areas: [] } } as never;
    const hash = 'f'.repeat(64);
    const steps = JSON.stringify([{ endpoint: 'POST classes', body: { name: '9-Y', grade: '9', section: 'Y' } }]);
    // An empty title breaks the table's check after the lock is taken and the duplicate check has run.
    const bad = await Promise.allSettled(Array.from({ length: 5 }, (_, i) => instances[i % INSTANCES].tools.saveDraft(claims, g, { title: '', summary: 'A new section', steps, tier: 1, preview: '{}', hash })));
    expect(bad.every((r) => r.status === 'rejected')).toBe(true);
    expect(await q(`select request_id from agent_requests where mcp_grant_id = $1`, [g])).toEqual([]);
    expect(await advisoryLocks()).toBe(0);
    const started = Date.now();
    const ids = await Promise.all(Array.from({ length: 5 }, (_, i) => instances[i % INSTANCES].tools.saveDraft(claims, g, { title: 'Add class 9-Y', summary: 'A new section', steps, tier: 1, preview: '{}', hash })));
    expect(Date.now() - started).toBeLessThan(1_000); // nobody waited on a lock left behind
    expect(new Set(ids).size).toBe(1);
    expect(await q(`select count(*)::int n from agent_requests where mcp_grant_id = $1`, [g])).toEqual([{ n: 1 }]);
    expect(await advisoryLocks()).toBe(0);
  }, 60_000);

  it('after everything above: no running slot, no advisory lock held anywhere', async () => {
    expect(await inFlightRows()).toBe(0);
    expect(await advisoryLocks()).toBe(0);
  });
});
