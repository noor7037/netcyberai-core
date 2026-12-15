import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { A, grant, M_PRINCIPAL, ORIGIN, PRINCIPAL, seed, setEnv, u } from './helpers';
import { FAULT_TICKETS_PER_GRANT_DAY, isFault } from '@/lib/mcp/faults';

// C623: a fault in the School app met by a connected assistant raises a support ticket by itself.
//   1. Only a fault (500 and up) counts; a refusal, a bad request or a missing record does not.
//   2. The ticket is the person's, in their school, and holds the tool, route ids and status codes only.
//   3. At most FAULT_TICKETS_PER_GRANT_DAY a connection a day.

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

describe('a fault raises a ticket', () => {
  it('only 500 and up is a fault', () => {
    expect([400, 403, 404, 409, 429].some(isFault)).toBe(false);
    expect([500, 502, 503].every(isFault)).toBe(true);
  });

  it('as the person, with the routes and codes only, and no more than the day allows', async () => {
    const { raiseFaultTicket } = await import('@/lib/mcp/faults');
    const grantId = await grant(db, PRINCIPAL, M_PRINCIPAL, A, 'principal');
    const claims = { sub: PRINCIPAL, role: 'principal', schoolId: A, membershipId: M_PRINCIPAL, tokenVersion: 0, aal: 'aal2', sessionId: u(99), mcp: { grantId, scope: 'read' } };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ctx = { claims: claims as any, grantId, origin: ORIGIN };

    const first = await raiseFaultTicket(ctx, 'read', [{ route: 'GET fees/dues', status: 500 }]);
    expect(first?.ticket).toBeTruthy();
    expect(first?.follow_up_url).toMatch(new RegExp(`^${ORIGIN}/app/help/ticket/[0-9a-f-]{36}$`));
    expect(first?.say).toContain(first!.ticket);

    const [t] = await q(`select school_id, raised_by, category, module_id, subject, body from support_tickets order by created_at desc limit 1`);
    expect(t).toMatchObject({ school_id: A, raised_by: PRINCIPAL, category: 'not_working', module_id: 'fees' });
    expect(t.subject).toBe('Connected assistant could not complete: GET fees/dues');
    expect(t.body).toContain('Action: GET fees/dues; answer 500');

    for (let i = 1; i < FAULT_TICKETS_PER_GRANT_DAY; i++) expect(await raiseFaultTicket(ctx, 'read', [])).not.toBeNull();
    expect(await raiseFaultTicket(ctx, 'read', [])).toBeNull();
    expect((await q(`select count(*)::int n from support_tickets where raised_by = $1`, [PRINCIPAL]))[0].n).toBe(FAULT_TICKETS_PER_GRANT_DAY);
  });
});
