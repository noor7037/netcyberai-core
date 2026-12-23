import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { writeFileSync } from 'node:fs';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, accessFor, B, B_PRINCIPAL, grant, M_B_PRINCIPAL, M_OFFICE, M_PRINCIPAL, OFFICE, PRINCIPAL, RESOURCE, seed, setEnv } from './helpers';

// The staged load test of the MCP route (C630). Not part of CI: run it with
//   MCP_LOAD=1 MCP_LOAD_SECONDS=20 npx vitest run test/mcp/load.test.ts
// It drives the real route, tools and limiter on a throwaway in-memory database (PGlite), so it measures the app and the
// limiter, not production Postgres: PGlite runs one statement at a time, which makes its latencies an upper bound.
// It never touches a real school. Each stage sends a steady rate of read calls (GET classes) for MCP_LOAD_SECONDS.
const ON = process.env.MCP_LOAD === '1';
const SECONDS = Number(process.env.MCP_LOAD_SECONDS ?? 20);
const STAGES = [10, 30, 60, 120, 180, 300];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
beforeAll(async () => {
  if (!ON) return;
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
}, 120_000);
afterAll(async () => {
  if (!ON) return;
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

async function once(token: string, id: number): Promise<{ ms: number; kind: 'ok' | 'held' | 'error' }> {
  const route = await import('@/app/api/mcp/route');
  const headers = new Headers({ 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', authorization: `Bearer ${token}` });
  const body = { jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'read', arguments: { reads: [{ route: 'GET classes' }] } } };
  const t0 = performance.now();
  try {
    const res = await route.POST(new NextRequest(RESOURCE, { method: 'POST', headers, body: JSON.stringify(body) }));
    const json = (await res.json().catch(() => null)) as { result?: { isError?: boolean; content?: { text?: string }[] } } | null;
    const ms = performance.now() - t0;
    if (res.status === 429 || /^Nothing was run/.test(json?.result?.content?.[0]?.text ?? '')) return { ms, kind: 'held' };
    return { ms, kind: res.status === 200 && !json?.result?.isError ? 'ok' : 'error' };
  } catch {
    return { ms: performance.now() - t0, kind: 'error' };
  }
}

const pct = (xs: number[], p: number) => (xs.length ? xs.slice().sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor((p / 100) * xs.length))] : 0);

async function stage(rpm: number, tokens: string[]) {
  await db.pg.query(`delete from mcp_rate_windows`);
  const total = Math.round((rpm * SECONDS) / 60);
  const gap = 60_000 / rpm;
  const runs: Promise<{ ms: number; kind: string }>[] = [];
  for (let i = 0; i < total; i++) {
    runs.push(once(tokens[i % tokens.length], i));
    await new Promise((r) => setTimeout(r, gap));
  }
  const done = await Promise.all(runs);
  const ok = done.filter((d) => d.kind === 'ok').map((d) => Math.round(d.ms));
  return { rpm, sent: total, ok: ok.length, held: done.filter((d) => d.kind === 'held').length, errors: done.filter((d) => d.kind === 'error').length, p50: pct(ok, 50), p95: pct(ok, 95), p99: pct(ok, 99) };
}

describe.skipIf(!ON)('MCP staged load (C630)', () => {
  it('one person, then three people in two schools, at 10 to 300 calls a minute', async () => {
    const one = [await accessFor(await grant(db))];
    const three = [
      await accessFor(await grant(db)),
      await accessFor(await grant(db, OFFICE, M_OFFICE, A, 'school_admin'), OFFICE),
      await accessFor(await grant(db, B_PRINCIPAL, M_B_PRINCIPAL, B, 'principal'), B_PRINCIPAL),
    ];
    void M_PRINCIPAL;
    void PRINCIPAL;
    const results: Record<string, unknown[]> = { onePerson: [], threePeople: [] };
    for (const rpm of STAGES) results.onePerson.push(await stage(rpm, one));
    for (const rpm of STAGES) results.threePeople.push(await stage(rpm, three));
    console.table(results.onePerson);
    console.table(results.threePeople);
    if (process.env.MCP_LOAD_OUT) writeFileSync(process.env.MCP_LOAD_OUT, JSON.stringify({ seconds: SECONDS, ...results }, null, 2));
    // Nothing may fail outright: a call is either answered or told to wait.
    for (const r of [...results.onePerson, ...results.threePeople] as { errors: number }[]) expect(r.errors).toBe(0);
  }, 30 * 60_000);
});
