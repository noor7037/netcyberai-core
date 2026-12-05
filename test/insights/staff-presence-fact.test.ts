import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { FACTS, loadFacts, type FactResult } from '@/lib/insights';
import { sayDetail, sayValue } from '@/lib/insights/dashboard';
import { registerOn, todayCounts } from '@/lib/staff/presence';
import { A, EMPTY, NEW_PRINCIPAL, PRINCIPAL, TARA, TODAY, admin, asWho, ents, principal, startSchool, tara, accountant, type Db, type Who } from './seed';

// The staff presence tile on the principal's dashboard (C572): the staff in school today (present or late) out of
// those expected, with late, absent, on leave and not yet marked under it. Counted from the same register the page
// shows, never zero for a school that has it off, and for the office alone.

let db: Db;
const who = (w: Who) => ({ schoolId: w.school ?? A, userId: w.user, role: w.role as never });
const tile = async (w: Who): Promise<FactResult> => {
  const loaded = await asWho(db, w, (c) => loadFacts(c, who(w), ents([], w.school ?? A), { range: 'today' }));
  return loaded.facts.find((f) => f.id === 'staff.presence_today')!;
};

describe('the staff presence tile', () => {
  beforeAll(async () => {
    db = await startSchool();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  }, 180_000);
  afterAll(async () => db?.stop());

  it('counts who is in school today, with late, absent, on leave and not yet marked, from the register the screen shows', async () => {
    const f = await tile(principal);
    expect(f).toMatchObject({ id: 'staff.presence_today', state: 'ok', unit: 'count', period: 'today', href: '/app/staff/presence?show=today' });
    const register = await asWho(db, principal, (c) => registerOn(c, A, TODAY));
    const parts = Object.fromEntries((f.parts ?? []).map((p) => [p.key, p.value]));
    // Tara checked in on time and Tina late; the coordinator was marked absent by the office. Tarun is on approved leave.
    expect([f.value, f.total]).toEqual([register.counts.present + register.counts.late, register.counts.expected]);
    expect(parts).toEqual({ present: register.counts.present, late: register.counts.late, absent: register.counts.absent, on_leave: register.counts.onLeave, not_marked: register.counts.notMarked });
    expect(f.value).toBe(2);
    expect(register.people.find((p) => p.userId === TARA)).toMatchObject({ state: 'present', source: 'self' });
    // This school works every day of the week (its working-days setting), so today is a working day: the seven on the staff
    // list are all expected; the three who have not marked are not yet marked, or absent once the cut-off has passed.
    expect(f.total).toBe(7);
    expect(parts.present).toBe(1);
    expect(parts.late).toBe(1);
    expect(parts.on_leave).toBe(1);
    expect(parts.absent + parts.not_marked).toBe(4);
    expect(parts.absent).toBeGreaterThanOrEqual(1);
    // The tile says "2 of 7", and the second line says the rest.
    expect(sayValue('en', f)).toBe('2 of 7');
    expect(sayDetail('en', f)).toContain(`Late 1 · Absent ${parts.absent} · On leave 1 · Not yet marked ${parts.not_marked}`);
    expect(await asWho(db, principal, (c) => todayCounts(c, A)).then((r) => r.counts)).toEqual(register.counts);
  });

  it('a day the school is closed marks nobody absent: a holiday today leaves only the days people marked or the office wrote', async () => {
    await db.pg.query(`insert into school_holidays (school_id, holiday_date, name, created_by) values ($1, $2, 'A holiday', $3) on conflict do nothing`, [A, TODAY, PRINCIPAL]);
    const f = await tile(principal);
    const parts = Object.fromEntries((f.parts ?? []).map((p) => [p.key, p.value]));
    expect(parts).toEqual({ present: 1, late: 1, absent: 1, on_leave: 0, not_marked: 0 }); // the office's own absent row stands
    expect(f.total).toBe(3);
    await db.pg.query(`delete from school_holidays where school_id = $1`, [A]);
  });

  it('is for the office alone, for the school admin as for the principal; and a school that has it off says "not set up", never zero', async () => {
    const asAdmin = await tile(admin);
    expect(asAdmin).toMatchObject({ state: 'ok', value: 2 });
    expect(FACTS.find((f) => f.id === 'staff.presence_today')!.roles).toEqual(['principal', 'school_admin']);
    // Asked as a teacher or the accountant, with no check in front of it, it answers nothing.
    for (const w of [tara, accountant]) {
      const got = await asWho(db, w, async (c) => FACTS.find((f) => f.id === 'staff.presence_today')!.load(c, { schoolId: A, userId: w.user, role: w.role as never, today: TODAY, range: { from: TODAY, to: TODAY }, once: (_k: string, fn: () => Promise<unknown>) => fn() } as never));
      expect(got.state, w.role).toBe('not_set_up');
    }
    const empty = await tile({ role: 'principal', user: NEW_PRINCIPAL, school: EMPTY });
    expect(empty).toMatchObject({ state: 'not_set_up', value: null, href: '/app/staff/presence?show=today' });
    expect(sayValue('en', empty)).toBe('Not set up yet');
    // Switched on but not yet pinned cannot exist (the database holds that a switch needs a point).
    await expect(db.pg.query(`insert into staff_presence_config (school_id, enabled) values ($1, true) on conflict (school_id) do update set enabled = true, point_lat = null, point_lng = null`, [EMPTY])).rejects.toThrow();
  });
});
