import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, B, B_PRINCIPAL, grant, M_B_PRINCIPAL, M_OFFICE, M_TEACHER, OFFICE, PRINCIPAL, seed, setEnv, TEACHER } from './helpers';
import { areaOf, callAreas, toolWord, AREA_IDS } from '@/lib/mcp/activity';
import { CATALOG } from '@/lib/agent/catalog.generated';
import { en } from '@/lib/i18n/messages/en';

// Assistant activity (C622): the calls an assistant made, read back for the AI assistants panel.
//   1. Each catalogue route maps to a school-app module that has its own word, or to nothing.
//   2. A person sees only their own connections' calls; the office sees the school's, including ended connections;
//      no one sees another school's.
//   3. Only what mcp_calls holds comes back: tool, areas, rows, outcome, time. Never a question or an answer.

describe('areas of a call', () => {
  it('reads and draft steps land on the module a principal knows', () => {
    const fee = CATALOG.find((e) => e.module === 'fees' && e.method === 'GET');
    expect(fee && areaOf(fee.id)).toBe('fees');
    expect(areaOf('POST guardians/notes')).toBe('parents');
    expect(areaOf('GET subjects')).toBe('setup');
    expect(areaOf('GET nothing-like-this')).toBeNull();
    expect(callAreas(['GET subjects', 'GET classes', 'GET guardians/x', 'GET fees/a', 'GET exams/b', 'GET payroll/c'])).toEqual(['setup', 'parents', 'fees', 'exams']);
  });
  it('every catalogue module has an area or is knowingly left without one, and every area has a word', () => {
    const unplaced = [...new Set(CATALOG.map((e) => e.module))].filter((m) => !areaOf(`GET ${m}`));
    expect(unplaced).toEqual([]);
    for (const id of AREA_IDS) expect(en[`module.${id}` as keyof typeof en], id).toBeTruthy();
    for (const t of ['context', 'list', 'find', 'read', 'status', 'write_routes', 'school_draft_change', 'school_change_status']) expect(en[toolWord(t)]).toBeTruthy();
  });
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  setEnv(db.url);
  await seed(db);
}, 120_000);
afterAll(async () => {
  await (await import('@/lib/auth/db')).endPool();
  await db?.stop();
});

describe('who sees which calls', () => {
  it('own calls for a person, the school for the office, never another school', async () => {
    const { recordCall, recentCalls } = await import('@/lib/mcp/oauth');
    const office = await grant(db, OFFICE, M_OFFICE, A, 'school_admin');
    const teacher = await grant(db, TEACHER, M_TEACHER, A, 'teacher');
    const other = await grant(db, B_PRINCIPAL, M_B_PRINCIPAL, B, 'principal');
    await recordCall({ grantId: office, schoolId: A, tool: 'read', routes: ['GET fees/overdue'], outcome: 'ok', rows: 12, bytes: 900, ms: 40 });
    await recordCall({ grantId: teacher, schoolId: A, tool: 'find', routes: [], outcome: 'refused', rows: 0, bytes: 10, ms: 5 });
    await recordCall({ grantId: other, schoolId: B, tool: 'read', routes: ['GET students'], outcome: 'ok', rows: 3, bytes: 100, ms: 5 });
    // An ended connection still shows in the office's history.
    await q(`update mcp_grants set revoked_at = now(), revoke_reason = 'office' where grant_id = $1`, [teacher]);

    const mineOnly = await recentCalls(A, TEACHER, false);
    expect(mineOnly.map((c) => c.tool)).toEqual(['find']);
    expect(mineOnly[0].outcome).toBe('refused');

    const school = await recentCalls(A, OFFICE, true);
    expect(school.map((c) => c.userId).sort()).toEqual([OFFICE, TEACHER].sort());
    expect(school.find((c) => c.userId === OFFICE)).toMatchObject({ tool: 'read', areas: ['fees'], rows: 12, outcome: 'ok' });
    expect(Object.keys(school[0]).sort()).toEqual(['areas', 'at', 'clientName', 'outcome', 'rows', 'tool', 'userId']);

    expect((await recentCalls(A, PRINCIPAL, true)).some((c) => c.userId === B_PRINCIPAL)).toBe(false);
    expect((await recentCalls(B, B_PRINCIPAL, true)).map((c) => c.areas)).toEqual([['students']]);
  });
});
