import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// Slice 1 (migration 20261214090000_slice1_staff_mcp.sql) on a fresh database: assistants are off until switched on,
// the tables answer to app_backend only, and the definer functions run for exactly the roles that need them.
const MIGRATION = '20261214090000_slice1_staff_mcp.sql';
const TABLES = ['mcp_auth_codes', 'mcp_calls', 'mcp_clients', 'mcp_grants', 'mcp_rate_windows', 'mcp_refresh_tokens', 'mcp_school_switches'];

type Db = { pg: { query: (s: string, p?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> }; applied: string[]; stop: () => Promise<void> };
let db: Db;
const rows = async (sql: string, p: unknown[] = []) => (await db.pg.query(sql, p)).rows;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
}, 120_000);
afterAll(async () => db?.stop());

describe('the Slice 1 migration', () => {
  it('applies, and assistants start switched off', async () => {
    expect(db.applied).toContain(MIGRATION);
    expect(await rows(`select value from control.settings where key = 'mcp.enabled'`)).toEqual([{ value: 'off' }]);
  });

  it('its tables: no row security, app_backend only, nothing for the app or the support roles', async () => {
    const t = await rows(`select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relname = any($1) order by 1`, [TABLES]);
    expect(t).toEqual(TABLES.map((relname) => ({ relname, relrowsecurity: false })));
    for (const role of ['app_user', 'nca_super', 'anon', 'authenticated', 'service_role']) {
      const held = await rows(`select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname = any($1) and (has_table_privilege($2, c.oid, 'select') or has_table_privilege($2, c.oid, 'insert') or has_table_privilege($2, c.oid, 'update') or has_table_privilege($2, c.oid, 'delete'))`, [TABLES, role]).catch(() => []);
      expect(held, role).toEqual([]);
    }
    // The record of calls is written once and never changed.
    expect(await rows(`select has_table_privilege('app_backend', 'mcp_calls', 'update') u, has_table_privilege('app_backend', 'mcp_calls', 'delete') d`)).toEqual([{ u: false, d: false }]);
  });

  it('its functions: definer rights, an empty search path, and run only by the roles named', async () => {
    const fns = await rows(
      `select p.proname, p.prosecdef, array_to_string(p.proconfig, ';') cfg,
              string_agg(r.rolname, ',' order by r.rolname) filter (where has_function_privilege(r.rolname, p.oid, 'execute')) roles
         from pg_proc p cross join (select rolname from pg_roles where rolname in ('app_user', 'app_backend', 'nca_super', 'anon', 'authenticated', 'service_role', 'family_app')) r
        where p.pronamespace = 'public'::regnamespace and p.proname in ('mcp_grant_live', 'mcp_open', 'agent_requests_no_mcp_live')
        group by 1, 2, 3 order by 1`
    );
    expect(fns).toEqual([
      { proname: 'agent_requests_no_mcp_live', prosecdef: false, cfg: 'search_path=""', roles: null },
      { proname: 'mcp_grant_live', prosecdef: true, cfg: 'search_path=""', roles: 'app_backend,app_user' },
      { proname: 'mcp_open', prosecdef: true, cfg: 'search_path=""', roles: 'app_backend' },
    ]);
  });

  it('the change-request trigger is in place', async () => {
    expect(await rows(`select tgname from pg_trigger where tgrelid = 'agent_requests'::regclass and not tgisinternal and tgname = 'agent_requests_no_mcp_live'`)).toHaveLength(1);
  });
});
