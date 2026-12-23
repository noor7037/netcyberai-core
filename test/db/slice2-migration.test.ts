import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// Slice 2 (migration 20261214153605_slice2_staff_mcp_drafts.sql) on a fresh database: drafting and a computer's own
// return address start switched off, the switches' reader runs only for the roles that need it, and the trigger that
// keeps an assistant's saved request a ready draft of its own is in place.
const MIGRATION = '20261214153605_slice2_staff_mcp_drafts.sql';
type Db = { pg: { query: (s: string, p?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> }; applied: string[]; stop: () => Promise<void> };
let db: Db;
const rows = async (sql: string, p: unknown[] = []) => (await db.pg.query(sql, p)).rows;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
}, 120_000);
afterAll(async () => db?.stop());

describe('the Slice 2 migration', () => {
  it('applies, with drafts and loopback switched off', async () => {
    expect(db.applied).toContain(MIGRATION);
    expect(await rows(`select key, value from control.settings where key in ('mcp.drafts', 'mcp.loopback') order by key`)).toEqual([
      { key: 'mcp.drafts', value: 'off' },
      { key: 'mcp.loopback', value: 'off' },
    ]);
    expect(await rows(`select drafts, loopback from public.mcp_switches()`)).toEqual([{ drafts: false, loopback: false }]);
  });

  it('its functions: the switches reader is definer-run for app_backend and app_user only; the trigger runs for nobody', async () => {
    const fns = await rows(
      `select p.proname, p.prosecdef, array_to_string(p.proconfig, ';') cfg,
              string_agg(r.rolname, ',' order by r.rolname) filter (where has_function_privilege(r.rolname, p.oid, 'execute')) roles
         from pg_proc p cross join (select rolname from pg_roles where rolname in ('app_user', 'app_backend', 'nca_super', 'anon', 'authenticated', 'service_role', 'family_app')) r
        where p.pronamespace = 'public'::regnamespace and p.proname in ('mcp_switches', 'agent_requests_mcp_draft_only')
        group by 1, 2, 3 order by 1`
    );
    expect(fns).toEqual([
      { proname: 'agent_requests_mcp_draft_only', prosecdef: false, cfg: 'search_path=""', roles: null },
      { proname: 'mcp_switches', prosecdef: true, cfg: 'search_path=""', roles: 'app_backend,app_user' },
    ]);
    expect(await rows(`select tgname from pg_trigger where tgrelid = 'agent_requests'::regclass and not tgisinternal and tgname like '%mcp%' order by 1`)).toEqual([
      { tgname: 'agent_requests_mcp_draft_only' },
      { tgname: 'agent_requests_no_mcp_live' },
    ]);
  });

  it('a grant is read, or read and draft; nothing else', async () => {
    const def = await rows(`select pg_get_constraintdef(oid) d from pg_constraint where conname = 'mcp_grants_scope_check'`);
    expect(String(def[0].d)).toContain("'read draft'");
    expect(String(def[0].d)).not.toMatch(/admin|write/);
  });
});
