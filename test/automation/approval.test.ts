import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { decideDraft } from '@/lib/automation/approval';
import { listDrafts } from '@/lib/automation/store';
import { runAutomation } from '@/lib/automation/engine';
import { createPgJobQueue } from '@/lib/jobs/pg-queue';
import { A, ADMIN, ANITA, ASHA, B, B_PRINCIPAL, CHIRAG, NOON, PRINCIPAL, TARA, reset, rows, seed, sessions, type Db } from './fixture';

// Automation OS v1 (C570): approving a draft. "A parent is messaged only after the principal approves, and a student without
// WhatsApp consent is refused by the gate with the reason shown." On the whole real schema, the principal's own session.

let db: Db;
let s: ReturnType<typeof sessions>;
let queue: ReturnType<typeof createPgJobQueue>;
const principal = { role: 'principal', user: PRINCIPAL };
const actor = (who: { role: string; user: string }, school = A) => ({ schoolId: school, userId: who.user, role: who.role as never });
const decide = (who: { role: string; user: string }, draftId: string, decision: 'approve' | 'reject', school = A) => s.as({ ...who, school }, (c) => decideDraft(c, queue, actor(who, school), draftId, decision));
const draftOf = async (student: string) => (await rows(db, `select draft_id from automation_drafts where student_id = $1 order by created_at desc limit 1`, [student]))[0].draft_id as string;
const log = () => rows(db, `select template_name, status, student_id, parent_id, template_params, dedupe_key from communication_log order by created_at`);
const fresh = async () => {
  await reset(db);
  await s.asSchool(A, 'automation.nightly', (c) => runAutomation(c, A, NOON));
};

beforeAll(async () => {
  db = await seed();
  s = sessions(db);
  queue = createPgJobQueue(s.platform);
}, 120_000);
afterAll(async () => db?.stop());

describe('nothing is sent until the principal approves', () => {
  it('the nightly run sent nothing; the drafts wait', async () => {
    await fresh();
    expect(await log()).toEqual([]);
    expect((await s.as(principal, (c) => listDrafts(c, A))).map((d) => [d.studentName, d.state, d.className])).toEqual([['Asha Verma', 'waiting', '5-A'], ['Chirag Shah', 'waiting', '5-B']]);
  });

  it('only the principal decides: the school admin, a teacher and another school’s principal are refused, and the draft still waits', async () => {
    const id = await draftOf(ASHA);
    expect(await decide({ role: 'school_admin', user: ADMIN }, id, 'approve')).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await decide({ role: 'teacher', user: TARA }, id, 'approve')).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await decide({ role: 'principal', user: B_PRINCIPAL }, id, 'approve', B)).toEqual({ ok: false, reason: 'not_found' });
    expect(await rows(db, `select state from automation_drafts where draft_id = $1`, [id])).toEqual([{ state: 'waiting' }]);
    expect(await log()).toEqual([]);
  });

  it('approving hands the words to the send-gate for the guardian: queued, the draft says so, the audit row holds neither the words nor the number', async () => {
    const id = await draftOf(ASHA);
    const done = await decide(principal, id, 'approve');
    expect(done).toMatchObject({ ok: true, state: 'sent', result: { queued: 1, held: 0, withoutNumber: 0, reasons: [] } });
    const sent = await log();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ template_name: 'class_notice', status: 'queued', student_id: ASHA, parent_id: ANITA, dedupe_key: `automation:${id}:${ANITA}` });
    expect(sent[0].template_params.notice).toContain('Asha has not been in school for the last 3 school days.');
    expect(await rows(db, `select type from jobs where type = 'whatsapp.send'`)).toHaveLength(1);
    expect(await rows(db, `select state, decided_by, decided_at is not null as decided, result from automation_drafts where draft_id = $1`, [id])).toMatchObject([{ state: 'sent', decided_by: PRINCIPAL, decided: true, result: { queued: 1 } }]);
    const audit = await rows(db, `select actor_role, target_id, after_state from audit_log where event_action = 'automation.draft_decided'`);
    expect(audit).toMatchObject([{ actor_role: 'principal', target_id: id, after_state: { decision: 'approve', state: 'sent', queued: 1, held: 0 } }]);
    expect(JSON.stringify(audit)).not.toMatch(/9000000001|not been in school/);
  });

  it('a second decision is refused and sends nothing more', async () => {
    const id = await draftOf(ASHA);
    expect(await decide(principal, id, 'approve')).toEqual({ ok: false, reason: 'already_decided' });
    expect(await decide(principal, id, 'reject')).toEqual({ ok: false, reason: 'already_decided' });
    expect(await log()).toHaveLength(1);
  });

  it('a student whose family has not agreed to messages is refused by the gate, with the gate’s reason kept on the draft', async () => {
    const id = await draftOf(CHIRAG);
    const done = await decide(principal, id, 'approve');
    expect(done).toMatchObject({ ok: true, state: 'approved', result: { queued: 0, held: 1, withoutNumber: 0 } });
    if (!done.ok) throw new Error('unreachable');
    expect(done.result.reasons).toEqual([{ status: 'blocked_consent', reason: expect.stringContaining('consent') }]);
    expect(await rows(db, `select status from communication_log where student_id = $1`, [CHIRAG])).toEqual([{ status: 'blocked_consent' }]);
    const shown = (await s.as(principal, (c) => listDrafts(c, A))).find((d) => d.draftId === id);
    expect(shown).toMatchObject({ state: 'approved', result: { held: 1, reasons: [{ status: 'blocked_consent' }] } });
  });

  it('a school still in its pilot has every message held by the gate, and the draft says why', async () => {
    await fresh();
    await db.pg.query(`update schools set is_pilot = true, pilot_allow_outbound = false where school_id = $1`, [A]);
    const done = await decide(principal, await draftOf(ASHA), 'approve');
    expect(done).toMatchObject({ ok: true, state: 'approved', result: { queued: 0, held: 1, reasons: [{ status: 'blocked_pilot' }] } });
    await db.pg.query(`update schools set is_pilot = false, pilot_allow_outbound = true where school_id = $1`, [A]);
  });

  it('a guardian with no number on record is counted, never guessed', async () => {
    await fresh();
    await db.pg.query(`update parents set phone = '' where parent_id = $1`, [ANITA]);
    expect(await decide(principal, await draftOf(ASHA), 'approve')).toMatchObject({ ok: true, state: 'approved', result: { queued: 0, held: 0, withoutNumber: 1 } });
    expect(await log()).toEqual([]);
    await db.pg.query(`update parents set phone = '9000000001' where parent_id = $1`, [ANITA]);
  });

  it('rejecting ends it: nothing is sent, and the principal’s name and the decision are kept', async () => {
    await fresh();
    const id = await draftOf(ASHA);
    expect(await decide(principal, id, 'reject')).toMatchObject({ ok: true, state: 'rejected' });
    expect(await log()).toEqual([]);
    expect(await rows(db, `select state, decided_by from automation_drafts where draft_id = $1`, [id])).toEqual([{ state: 'rejected', decided_by: PRINCIPAL }]);
    expect(await rows(db, `select after_state from audit_log where event_action = 'automation.draft_decided'`)).toMatchObject([{ after_state: { decision: 'reject', state: 'rejected' } }]);
  });
});

describe('the database holds the same line', () => {
  it('only the principal updates a draft, in their own name, and a decided draft never changes', async () => {
    await fresh();
    const id = await draftOf(ASHA);
    const change = (who: { role: string; user: string }, by: string) =>
      s.as(who, (c) => c.query(`update automation_drafts set state = 'rejected', decided_by = $2, decided_at = now(), result = '{}'::jsonb where draft_id = $1 returning draft_id`, [id, by]));
    expect((await change({ role: 'school_admin', user: ADMIN }, ADMIN)).rows).toEqual([]);
    expect((await change({ role: 'teacher', user: TARA }, TARA)).rows).toEqual([]);
    await expect(change(principal, ADMIN)).rejects.toThrow(/row-level security/);
    expect((await change(principal, PRINCIPAL)).rows).toHaveLength(1);
    await expect(s.as(principal, (c) => c.query(`update automation_drafts set state = 'sent', decided_by = $2, decided_at = now() where draft_id = $1`, [id, PRINCIPAL]))).rejects.toThrow(/stays as it is/);
    await expect(s.as(principal, (c) => c.query(`update automation_drafts set body = 'changed' where draft_id = $1`, [id]))).rejects.toThrow();
  });
});
