import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { A, ASHA, C5A, accountant, asWhoKept, coordinator, principal, startSchool, tara, type Db, type Who } from '../insights/seed';

// The fee counter finds a child by name (C688): the whole school, by a part of the name, for the people who take
// fees; each answer carries the child's class, so the class need not be chosen first.

const state = vi.hoisted(() => ({ claims: null as any, db: null as any }));
vi.mock('@/lib/auth/require-session', () => ({ requireSession: async () => state.claims }));
vi.mock('@/lib/auth/db', async (original) => ({
  ...(await original<typeof import('@/lib/auth/db')>()),
  withTenantContext: (claims: any, fn: any) => state.db(claims, fn),
}));

import { GET } from '@/app/api/app/fees/students/route';

let db: Db;
const find = async (w: Who, query: string) => {
  state.claims = { sub: w.user, role: w.role, schoolId: A, membershipId: null, tv: 0 };
  const res = await GET(new NextRequest(`http://school.example/api/app/fees/students?${query}`));
  return { status: res.status, body: (await res.json()) as { students?: { student_id: string; name: string; class_id: string | null; class_label: string | null }[] } };
};

beforeAll(async () => {
  db = await startSchool();
  state.db = (claims: any, fn: any) => asWhoKept(db, { role: claims.role, user: claims.sub }, fn);
}, 120_000);
afterAll(async () => (db as { stop?: () => Promise<void> })?.stop?.());

describe('the fee counter finds a child by name', () => {
  it('a part of the name, in any case, finds the child with the class', async () => {
    for (const w of [accountant, principal]) {
      const r = await find(w, 'q=ASH');
      expect(r.status).toBe(200);
      expect(r.body.students).toContainEqual(expect.objectContaining({ student_id: ASHA, class_id: C5A, class_label: expect.stringMatching(/^5/) }));
      expect(r.body.students!.every((s) => s.name.toLowerCase().includes('ash'))).toBe(true);
      expect(r.body.students!.length).toBeLessThanOrEqual(12);
    }
  });

  it('a sign that means "anything" to the database is only a sign here; one letter or a very long text is refused', async () => {
    for (const q of ['%25%25', '__', '%5C%5C', 'zzzz']) expect((await find(accountant, `q=${q}`)).body, q).toEqual({ students: [] });
    for (const q of ['a', 'a'.repeat(81)]) expect((await find(accountant, `q=${q}`)).status, q.slice(0, 3)).toBe(400);
  });

  it('only the people who take fees', async () => {
    for (const w of [tara, coordinator]) expect((await find(w, 'q=ash')).status, w.role).toBe(403);
  });

  it('a class still lists its own children', async () => {
    expect((await find(accountant, `classId=${C5A}`)).body.students!.map((s) => s.student_id)).toContain(ASHA);
  });
});
