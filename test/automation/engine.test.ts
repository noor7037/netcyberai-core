import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { RULES, runAutomation } from '@/lib/automation/engine';
import { cleanSettings } from '@/lib/automation/catalog';
import { listRules, setRule } from '@/lib/automation/store';
import { A, ACCOUNTANT, ADMIN, ASHA, B, BELA, C5A, CHIRAG, NOON, PRINCIPAL, TARA, TEJ, TODAY, reset, rows, seed, sessions, type Db } from './fixture';

// Automation OS v1 (C570): the engine on the whole real schema, as the nightly job runs it (the school's own session, no
// person). The acceptance test: "with the rule on and a student absent 3 days in a row, one nightly run creates one card for
// the class teacher and one waiting draft, writes one audit run row, and sends nothing; a second run the same night changes
// nothing; a school with the module off gets nothing; a teacher sees only their own class's cards." Every name is made up.

let db: Db;
let s: ReturnType<typeof sessions>;
const run = (at = NOON, school = A) => s.asSchool(school, 'automation.nightly', (c) => runAutomation(c, school, at));
const plusDays = (n: number) => new Date(NOON.getTime() + n * 86_400_000);
const counts = async () => ({
  runs: (await rows(db, `select count(*)::int as n from automation_runs where school_id = $1`, [A]))[0].n,
  cards: (await rows(db, `select count(*)::int as n from automation_cards where school_id = $1`, [A]))[0].n,
  drafts: (await rows(db, `select count(*)::int as n from automation_drafts where school_id = $1`, [A]))[0].n,
  audit: (await rows(db, `select count(*)::int as n from audit_log where school_id = $1 and event_action = 'automation.ran'`, [A]))[0].n,
});

beforeAll(async () => {
  db = await seed();
  s = sessions(db);
}, 120_000);
afterAll(async () => db?.stop());

describe('a rule that is off does nothing', () => {
  it('a school with the rule off, and a school whose module is off, get no run', async () => {
    await reset(db, { enabled: false });
    expect(await run()).toEqual({ status: 'ran', runs: [] });
    expect(await counts()).toEqual({ runs: 0, cards: 0, drafts: 0, audit: 0 });
    await reset(db);
    await db.pg.query(`update school_module_entitlements set enabled = false where school_id = $1 and module_id = 'automation'`, [A]);
    expect(await run()).toEqual({ status: 'off' });
    expect(await counts()).toEqual({ runs: 0, cards: 0, drafts: 0, audit: 0 });
  });

  it('school B has a child absent 3 days and the module on, but never switched the rule on: nothing is made for B', async () => {
    await reset(db);
    expect(await run(NOON, B)).toEqual({ status: 'ran', runs: [] });
    expect(await rows(db, `select 1 from automation_cards where school_id = $1`, [B])).toEqual([]);
  });
});

describe('the rule absent_3_days, one night', () => {
  it('makes one card for the class teacher and one waiting draft for each child absent 3 days in a row, one run row, one audit row, and sends nothing', async () => {
    await reset(db);
    const result = await run();
    expect(result).toMatchObject({ status: 'ran', runs: [{ rule: 'absent_3_days', outcome: 'done', counts: { found: 2, cardsOpened: 2, draftsWritten: 2, cardsClosed: 0, draftsSkipped: 0, noClassTeacher: 0 } }] });
    // Cards: Asha's for Tara (her class teacher), Chirag's for Tej, with the days; none for Bela, who was in school.
    const cards = await rows(db, `select student_id, class_id, for_user_id, reason, state, evidence from automation_cards order by student_id`);
    expect(cards.map((c: { student_id: string }) => c.student_id)).toEqual([ASHA, CHIRAG]);
    expect(cards[0]).toMatchObject({ for_user_id: TARA, reason: 'absent_streak', state: 'open', class_id: C5A });
    expect(cards[1]).toMatchObject({ for_user_id: TEJ });
    expect(cards[0].evidence).toMatchObject({ days: 3, endedOn: new Date(Date.parse(`${TODAY}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10) });
    expect(cards[0].evidence.dates).toHaveLength(3);
    // Drafts: waiting, the family notice's own words, the child by first name only.
    const drafts = await rows(db, `select student_id, state, body, decided_by, decided_at from automation_drafts order by student_id`);
    expect(drafts.map((d: { student_id: string }) => d.student_id)).toEqual([ASHA, CHIRAG]);
    expect(drafts[0]).toMatchObject({ state: 'waiting', decided_by: null, decided_at: null });
    expect(drafts[0].body).toContain('Asha has not been in school for the last 3 school days.');
    expect(drafts[0].body).not.toContain('Verma');
    // One run row, one audit row with no person; and nothing was sent or queued to anyone.
    expect(await rows(db, `select rule_key, outcome, counts, error, run_date::text as d from automation_runs`)).toMatchObject([{ rule_key: 'absent_3_days', outcome: 'done', error: null, d: TODAY }]);
    expect(await rows(db, `select actor_user_id, actor_role, target_type, after_state from audit_log where event_action = 'automation.ran'`)).toMatchObject([
      { actor_user_id: null, actor_role: null, target_type: 'automation_runs', after_state: { rule: 'absent_3_days', outcome: 'done', by: 'automation.nightly' } },
    ]);
    expect(await rows(db, `select 1 from communication_log`)).toEqual([]);
    expect(await rows(db, `select 1 from jobs where type in ('whatsapp.send', 'email.send')`)).toEqual([]);
  });

  it('a second run the same night changes nothing', async () => {
    const before = await counts();
    expect(await run(new Date(NOON.getTime() + 3_600_000))).toMatchObject({ status: 'ran', runs: [{ rule: 'absent_3_days', outcome: 'already' }] });
    expect(await counts()).toEqual(before);
  });

  it('the next night the card stays one and the waiting draft stays one: the run says nothing new', async () => {
    const result = await run(plusDays(1));
    expect(result).toMatchObject({ status: 'ran', runs: [{ outcome: 'nothing', counts: { found: 2, cardsOpened: 0, draftsWritten: 0, draftsSkipped: 2 } }] });
    expect(await counts()).toMatchObject({ runs: 2, cards: 2, drafts: 2 });
  });

  it('the family is told once in 7 days: a decided draft holds off a new one until the 7 days are over', async () => {
    await s.as({ role: 'principal', user: PRINCIPAL }, (c) => c.query(`update automation_drafts set state = 'rejected', decided_by = $1, decided_at = now(), result = '{}'::jsonb where student_id = $2`, [PRINCIPAL, ASHA]));
    await run(plusDays(2));
    expect(await rows(db, `select state from automation_drafts where student_id = $1 order by created_at`, [ASHA])).toEqual([{ state: 'rejected' }]);
    // Eight days on, and the child still not back: a new draft, and the card is still the one.
    await run(plusDays(8));
    expect(await rows(db, `select state from automation_drafts where student_id = $1 order by created_at`, [ASHA])).toEqual([{ state: 'rejected' }, { state: 'waiting' }]);
    expect(await rows(db, `select 1 from automation_cards where student_id = $1 and state = 'open'`, [ASHA])).toHaveLength(1);
  });

  it('a family told by "Tell the family" in the last 7 days gets no draft', async () => {
    await reset(db);
    await db.pg.query(`insert into class_notices (school_id, class_id, student_id, kind, body, written_by, status, decided_by, decided_at) values ($1, $2, $3, 'chronic_absence', 'told', $4, 'sent', $4, now())`, [A, C5A, ASHA, PRINCIPAL]);
    expect(await run()).toMatchObject({ runs: [{ outcome: 'done', counts: { found: 2, cardsOpened: 2, draftsWritten: 1, draftsSkipped: 1 } }] });
    expect(await rows(db, `select student_id from automation_drafts`)).toEqual([{ student_id: CHIRAG }]);
    await db.pg.query(`delete from class_notices where student_id = $1`, [ASHA]);
  });

  it('with "also write a message to the family" off, only the card is made', async () => {
    await reset(db, { enabled: true, settings: { familyDraft: false } });
    expect(await run()).toMatchObject({ runs: [{ outcome: 'done', counts: { cardsOpened: 2, draftsWritten: 0 } }] });
    expect(await counts()).toMatchObject({ cards: 2, drafts: 0 });
  });

  it('a child back in school closes the card by itself', async () => {
    await reset(db);
    await run();
    // Asha is marked present on the latest day: the streak is over.
    await db.pg.query(`insert into attendance (school_id, student_id, class_id, date, status, marked_by) values ($1, $2, $3, $4, 'present', $5), ($1, $6, $3, $4, 'present', $5)`, [A, ASHA, C5A, TODAY, TARA, BELA]);
    expect(await run(plusDays(1))).toMatchObject({ runs: [{ outcome: 'done', counts: { found: 1, cardsClosed: 1, cardsOpened: 0 } }] });
    expect(await rows(db, `select student_id, state, closed_at is not null as closed from automation_cards order by student_id`)).toEqual([
      { student_id: ASHA, state: 'done', closed: true }, { student_id: CHIRAG, state: 'open', closed: false },
    ]);
    await db.pg.query(`delete from attendance where date = $1`, [TODAY]);
  });

  it('a class without a class teacher still gets the card for the office, and the run counts it', async () => {
    await reset(db);
    await db.pg.query(`update classes set class_teacher_id = null where class_id = $1`, [C5A]);
    expect(await run()).toMatchObject({ runs: [{ counts: { cardsOpened: 2, noClassTeacher: 1 } }] });
    expect(await rows(db, `select for_user_id from automation_cards where student_id = $1`, [ASHA])).toEqual([{ for_user_id: null }]);
    await db.pg.query(`update classes set class_teacher_id = $2 where class_id = $1`, [C5A, TARA]);
  });
});

describe('a rule that fails', () => {
  it('writes a failed run (no child named), keeps the audit row, and runs again the same day', async () => {
    await reset(db);
    const real = RULES.absent_3_days;
    RULES.absent_3_days = async () => {
      throw Object.assign(new Error('Asha Verma could not be read'), { code: '42P01' });
    };
    try {
      expect(await run()).toMatchObject({ runs: [{ rule: 'absent_3_days', outcome: 'failed' }] });
    } finally {
      RULES.absent_3_days = real;
    }
    const failed = await rows(db, `select outcome, error from automation_runs`);
    expect(failed).toEqual([{ outcome: 'failed', error: 'Error 42P01' }]);
    expect(JSON.stringify(await rows(db, `select after_state from audit_log where event_action = 'automation.ran'`))).not.toContain('Asha');
    // A failed run is kept, and the rule may run again that day.
    expect(await run()).toMatchObject({ runs: [{ outcome: 'done' }] });
    expect(await rows(db, `select outcome from automation_runs order by started_at, outcome`)).toHaveLength(2);
  });
});

describe('who may see and change what, held by the database', () => {
  it('a teacher reads only their own cards; no drafts, no runs, no rules', async () => {
    await reset(db);
    await run();
    expect((await s.as({ role: 'teacher', user: TARA }, (c) => c.query(`select student_id from automation_cards`))).rows).toEqual([{ student_id: ASHA }]);
    expect((await s.as({ role: 'teacher', user: TEJ }, (c) => c.query(`select student_id from automation_cards`))).rows).toEqual([{ student_id: CHIRAG }]);
    for (const table of ['automation_drafts', 'automation_runs', 'automation_rules']) expect((await s.as({ role: 'teacher', user: TARA }, (c) => c.query(`select 1 from ${table}`))).rows, table).toEqual([]);
    expect((await s.as({ role: 'accountant', user: ACCOUNTANT }, (c) => c.query(`select 1 from automation_cards`))).rows).toEqual([]);
    for (const who of [{ role: 'principal', user: PRINCIPAL }, { role: 'school_admin', user: ADMIN }]) {
      expect((await s.as(who, (c) => c.query(`select 1 from automation_cards`))).rows).toHaveLength(2);
      expect((await s.as(who, (c) => c.query(`select 1 from automation_drafts`))).rows).toHaveLength(2);
      expect((await s.as(who, (c) => c.query(`select 1 from automation_runs`))).rows).toHaveLength(1);
    }
    // School B's principal sees none of A's.
    expect((await s.as({ role: 'principal', user: PRINCIPAL, school: B }, (c) => c.query(`select 1 from automation_cards`))).rows).toEqual([]);
  });

  it('nobody writes a run, a card or a draft outside the nightly job, and a run is never changed or deleted', async () => {
    const principal = { role: 'principal', user: PRINCIPAL };
    const run1 = `insert into automation_runs (school_id, rule_key, run_date, started_at, finished_at, outcome) values ('${A}', 'absent_3_days', '2000-01-01', now(), now(), 'nothing')`;
    await expect(s.as(principal, (c) => c.query(run1))).rejects.toThrow(/row-level security/);
    await expect(s.as({ ...principal, job: 'automation.nightly' }, (c) => c.query(run1))).resolves.toBeTruthy();
    await expect(s.as(principal, (c) => c.query(`insert into automation_cards (school_id, rule_key, student_id, class_id, reason, evidence) values ('${A}', 'absent_3_days', '${BELA}', '${C5A}', 'absent_streak', '{}')`))).rejects.toThrow(/row-level security/);
    await expect(s.as(principal, (c) => c.query(`insert into automation_drafts (school_id, rule_key, student_id, class_id, body) values ('${A}', 'absent_3_days', '${BELA}', '${C5A}', 'x')`))).rejects.toThrow(/row-level security/);
    await expect(s.as({ role: 'teacher', user: TARA, job: 'automation.nightly' }, (c) => c.query(run1))).rejects.toThrow(/row-level security/);
    await expect(s.as({ ...principal, job: 'automation.nightly' }, (c) => c.query(`update automation_runs set outcome = 'done'`))).rejects.toThrow(/permission denied/);
    await expect(s.as({ ...principal, job: 'automation.nightly' }, (c) => c.query(`delete from automation_runs`))).rejects.toThrow(/permission denied/);
    // The one open card a child: a second open card for the same rule and child is refused.
    await expect(s.as({ ...principal, job: 'automation.nightly' }, (c) => c.query(`insert into automation_cards (school_id, rule_key, student_id, class_id, reason, evidence) values ('${A}', 'absent_3_days', '${ASHA}', '${C5A}', 'absent_streak', '{}')`))).rejects.toThrow(/duplicate key|unique/);
  });

  it('the principal and the school admin switch a rule, in their own name, and it is audited; nobody else does', async () => {
    await reset(db, { enabled: false });
    const actor = (who: { role: string; user: string }) => ({ schoolId: A, userId: who.user, role: who.role as never });
    expect((await listRules(db.pg, A)).map((r) => [r.key, r.enabled])).toEqual([['absent_3_days', false]]);
    for (const who of [{ role: 'school_admin', user: ADMIN }, { role: 'principal', user: PRINCIPAL }]) {
      const on = await s.as(who, (c) => setRule(c, actor(who), 'absent_3_days', { enabled: true }));
      expect(on).toMatchObject({ ok: true, rule: { key: 'absent_3_days', enabled: true } });
      expect(await s.as(who, (c) => setRule(c, actor(who), 'absent_3_days', { enabled: false }))).toMatchObject({ ok: true, rule: { enabled: false } });
    }
    expect(await rows(db, `select actor_role, after_state from audit_log where event_action = 'automation.rule_set' order by occurred_at`)).toMatchObject([
      { actor_role: 'school_admin', after_state: { key: 'absent_3_days', enabled: true } }, { actor_role: 'school_admin', after_state: { enabled: false } },
      { actor_role: 'principal', after_state: { enabled: true } }, { actor_role: 'principal', after_state: { enabled: false } },
    ]);
    for (const who of [{ role: 'teacher', user: TARA }, { role: 'accountant', user: ACCOUNTANT }]) expect(await s.as(who, (c) => setRule(c, actor(who), 'absent_3_days', { enabled: true })), who.role).toEqual({ ok: false, reason: 'not_allowed' });
    // The database holds it too: a teacher's own insert, and a rule switched in another person's name, are refused.
    await expect(s.as({ role: 'teacher', user: TARA }, (c) => c.query(`update automation_rules set enabled = true`))).resolves.toMatchObject({ rows: [] });
    await expect(s.as({ role: 'school_admin', user: ADMIN }, (c) => c.query(`update automation_rules set enabled = true, updated_by = '${PRINCIPAL}'`))).rejects.toThrow(/row-level security/);
  });

  it('a rule takes only the settings it knows', () => {
    expect(cleanSettings('absent_3_days', { familyDraft: false })).toEqual({ ok: true, settings: { familyDraft: false } });
    expect(cleanSettings('absent_3_days', undefined)).toEqual({ ok: true, settings: {} });
    for (const bad of [{ familyDraft: 'no' }, { days: 5 }, [], 'x', null]) expect(cleanSettings('absent_3_days', bad), JSON.stringify(bad)).toEqual({ ok: false });
  });
});
