import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { correctAttendance, markAttendance, type AttendanceStatus } from '@/lib/attendance/attendance';
import { ABSENT_TEMPLATE, FREE_EDIT_WINDOW_MINUTES, MAX_MARK_MESSAGES, WAS_HERE_TEMPLATE } from '@/lib/attendance/absence-messages';
import { createPgJobQueue } from '@/lib/jobs/pg-queue';
import { deliverQueued } from '@/lib/whatsapp/gate';
import { countMessages } from '@/lib/whatsapp/delivery';
import { loadWhatsAppSchools, releaseHeld } from '@/lib/control/whatsapp-schools';
import { retryNow } from '@/lib/whatsapp/retry';
import { TEMPLATE_REGISTRY } from '@/lib/whatsapp/templates';
import type { WhatsAppProvider } from '@/lib/whatsapp/provider';
import { communicationStrip } from '@/lib/communication/engagement';
import { indiaDate } from '@/lib/time/india';

// What a parent is told about today's mark (C713), on the real schema: a class teacher's own session marks and
// corrects, the platform sends. Every number is made up; nothing leaves the process.

const A = 'd7130000-0000-4000-8000-000000000001';
const TEACHER = 'd7130000-0000-4000-8000-0000000000a1';
const PRINCIPAL = 'd7130000-0000-4000-8000-0000000000a2';
const CLASS = 'd7130000-0000-4000-8000-0000000000c1';
const ASHA = 'd7130000-0000-4000-8000-000000500001';
const MOTHER = 'd7130000-0000-4000-8000-0000000000e1';
const FATHER = 'd7130000-0000-4000-8000-0000000000e2';
const TODAY = indiaDate();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const as = <T>(role: string, user: string, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    await tx.query(`select set_config('app.current_tenant_id', $1, true), set_config('app.current_role', $2, true), set_config('app.current_user_id', $3, true)`, [A, role, user]);
    return fn(tx);
  });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const platform = <T>(fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role nca_super');
    return fn(tx);
  });
const queue = createPgJobQueue(platform);

type Sent = { to: string; template: string };
// `during`: what happens while the provider is being asked.
const phone = (during?: () => Promise<void>, ok = true) => {
  const sent: Sent[] = [];
  const provider: WhatsAppProvider = {
    name: 'stand-in',
    send: async (p) => {
      await during?.();
      if (!ok) return { success: false, providerMessageId: null, errorMessage: 'the provider did not answer', raw: null };
      sent.push({ to: p.toPhone, template: p.templateName });
      return { success: true, providerMessageId: `standin-${Math.random().toString(36).slice(2)}`, errorMessage: null, raw: null };
    },
    sendText: async () => ({ success: false, providerMessageId: null, errorMessage: 'not used', raw: null }),
    sendChoice: async () => ({ success: false, providerMessageId: null, errorMessage: 'not used', raw: null }),
    testConnection: async () => ({ ok: true, message: 'made up' }),
    readNotice: () => ({ ok: false, reason: 'no_secret' }),
  };
  return { provider, sent };
};
const minutes = (n: number) => new Date(Date.now() + n * 60_000);
type Row = { log_id: string; template: string; status: string; to: string; not_before: string; created_at: string; params: Record<string, string>; reason: string | null };
const log = async (): Promise<Row[]> =>
  (await db.pg.query(`select log_id, template_name as template, status::text as status, to_phone as to, not_before, created_at, template_params as params, reason from communication_log order by created_at, dedupe_key`)).rows;
// Every message whose time has come by then, as the job runner would take them.
async function run(at: Date, provider: WhatsAppProvider) {
  for (const r of (await log()).filter((x) => x.status === 'queued' && new Date(x.not_before) <= at)) await deliverQueued({ platform, queue, now: () => at, provider }, r.log_id);
}
const mark = (status: AttendanceStatus) =>
  as('teacher', TEACHER, (c) => markAttendance(c, { schoolId: A, classId: CLASS, date: TODAY, markedBy: TEACHER, entries: [{ studentId: ASHA, status }] }));
const change = async (newStatus: AttendanceStatus) => {
  const id = (await db.pg.query(`select attendance_id from attendance where student_id = $1`, [ASHA])).rows[0].attendance_id as string;
  await as('teacher', TEACHER, (c) => correctAttendance(c, { schoolId: A, attendanceId: id, newStatus, today: TODAY, note: 'tapped the wrong child', actorUserId: TEACHER, actorRole: 'teacher' }));
};
const states = async () => (await log()).map((r) => `${r.template === ABSENT_TEMPLATE ? 'absent' : 'was here'}: ${r.status}`);

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction, is_test_fixture, is_pilot, pilot_allow_outbound, monthly_budget_paise, quiet_hours_start, quiet_hours_end, timezone)
      values ('${A}', 'School A', 'IN-HR', false, false, true, 100000, '00:00', '00:00', 'Asia/Kolkata');
    insert into users (user_id, school_id, email, role, display_name) values ('${TEACHER}', '${A}', 't@a.invalid', 'teacher', 'Class Teacher'), ('${PRINCIPAL}', '${A}', 'p@a.invalid', 'principal', 'Principal A');
    insert into classes (class_id, school_id, name, class_teacher_id) values ('${CLASS}', '${A}', '5-A', '${TEACHER}');
    insert into students (student_id, school_id, admission_no, name, class_id, roll_no) values ('${ASHA}', '${A}', 'A-1', 'Asha Devi', '${CLASS}', '1');
    insert into parents (parent_id, school_id, name, phone) values ('${MOTHER}', '${A}', 'Mother', '+910000000011'), ('${FATHER}', '${A}', 'Father', '+910000000012');
    insert into parent_student_map (school_id, parent_id, student_id, verification_status, verification_method) values ('${A}', '${MOTHER}', '${ASHA}', 'active', 'school_attested');
    insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version, created_at)
      select '${A}', '${ASHA}', 'operational_communication', true, (enum_range(null::consent_method))[1], 'v1', '2020-01-01';
  `);
  for (const name of [ABSENT_TEMPLATE, WAS_HERE_TEMPLATE]) {
    const t = TEMPLATE_REGISTRY.find((x) => x.name === name)!;
    await db.pg.query(`insert into whatsapp_templates (school_id, template_name, version, language, body, variables, billing_category, stale_after_minutes, status) values (null, $1, 9, 'en', $2, $3, 'utility', $4, 'approved')`, [name, t.body.en, t.variables, t.staleAfterMinutes]);
  }
}, 120_000);
afterAll(async () => {
  await db?.stop();
});
beforeEach(async () => {
  await db.pg.exec(`delete from jobs; delete from communication_log; delete from attendance; delete from parent_student_map where parent_id = '${FATHER}'; update schools set pilot_allow_outbound = true, is_pilot = false where school_id = '${A}';`);
});

describe('a wrong “absent” does not reach the parent', () => {
  it('the message waits out the free correction window, then goes', async () => {
    await mark('absent');
    const [m] = await log();
    expect(m).toMatchObject({ status: 'queued', params: { child: 'Asha', date: TODAY.split('-').reverse().join('-') } });
    expect(Math.round((new Date(m.not_before).getTime() - new Date(m.created_at).getTime()) / 60_000)).toBe(FREE_EDIT_WINDOW_MINUTES);
    const job = (await db.pg.query(`select next_run_at from jobs where payload->>'logId' = $1`, [m.log_id])).rows[0];
    expect(new Date(job.next_run_at).getTime()).toBe(new Date(m.not_before).getTime());
    const p = phone();
    // A job that runs early sends nothing.
    await deliverQueued({ platform, queue, now: () => minutes(5), provider: p.provider }, m.log_id);
    expect(p.sent).toEqual([]);
    await run(minutes(11), p.provider);
    expect(p.sent).toEqual([{ to: '+910000000011', template: ABSENT_TEMPLATE }]);
  });

  it.each(['present', 'late', 'leave'] as const)('put right to %s in time: nothing leaves, and the row says why', async (right) => {
    await mark('absent');
    await change(right);
    const p = phone();
    await run(minutes(11), p.provider);
    expect(p.sent).toEqual([]);
    expect(await states()).toEqual(['absent: withdrawn']);
    expect((await log())[0].reason).toContain('mark was changed');
  });

  it('changed to present and back to absent in time: one message, as if nothing had happened', async () => {
    await mark('absent');
    await change('present');
    await change('absent');
    const p = phone();
    await run(minutes(11), p.provider);
    expect(p.sent.map((s) => s.template)).toEqual([ABSENT_TEMPLATE]);
    expect(await states()).toEqual(['absent: sent']);
  });

  it('a child marked absent again after the first message was stopped: the parent is told', async () => {
    await mark('absent');
    await change('present');
    const p = phone();
    await run(minutes(11), p.provider);
    await change('absent');
    await run(minutes(22), p.provider);
    expect(p.sent.map((s) => s.template)).toEqual([ABSENT_TEMPLATE]);
  });

  it('a stopped message alarms nobody: it is counted as not needed, never as held or failed, and it can go nowhere from there', async () => {
    await mark('absent');
    await change('present');
    await run(minutes(11), phone().provider);
    expect(await as('principal', PRINCIPAL, (c) => countMessages(c, A))).toEqual({ withdrawn: 1 });
    expect((await as('principal', PRINCIPAL, (c) => communicationStrip(c, A, true))).failedOrHeld).toBe(0);
    await expect(db.pg.query(`update communication_log set status = 'sent'`)).rejects.toThrow('only moves forward');
  });

  it('the mark is gone altogether: nothing leaves', async () => {
    await mark('absent');
    await db.pg.exec('delete from attendance');
    const p = phone();
    await run(minutes(11), p.provider);
    expect(p.sent).toEqual([]);
  });
});

describe('a message that has gone is put right', () => {
  it.each(['present', 'late'] as const)('changed to %s after it went: a second message, at once, to the parent who got the first', async (right) => {
    await mark('absent');
    const p = phone();
    await run(minutes(11), p.provider);
    await db.pg.query(`insert into parent_student_map (school_id, parent_id, student_id, verification_status, verification_method) values ($1, $2, $3, 'active', 'school_attested')`, [A, FATHER, ASHA]);
    await change(right);
    await run(minutes(1), p.provider);
    expect(p.sent).toEqual([{ to: '+910000000011', template: ABSENT_TEMPLATE }, { to: '+910000000011', template: WAS_HERE_TEMPLATE }]);
  });

  it('changed to leave: no second message, the child was not at school either way', async () => {
    await mark('absent');
    await run(minutes(11), phone().provider);
    await change('leave');
    expect(await states()).toEqual(['absent: sent']);
    // Then to present: now there is something to put right.
    await change('present');
    expect(await states()).toEqual(['absent: sent', 'was here: queued']);
  });

  it('absent after all, once the second message has gone: the parent is told that too, and not without end', async () => {
    await mark('absent');
    const p = phone();
    await run(minutes(11), p.provider);
    for (let i = 0; i < 5; i += 1) {
      await change('present');
      await run(minutes(12 + i * 30), p.provider);
      await change('absent');
      await run(minutes(30 + i * 30), p.provider);
    }
    expect(p.sent.map((s) => s.template)).toEqual([ABSENT_TEMPLATE, WAS_HERE_TEMPLATE, ABSENT_TEMPLATE, WAS_HERE_TEMPLATE, ABSENT_TEMPLATE, WAS_HERE_TEMPLATE]);
    expect(p.sent).toHaveLength(MAX_MARK_MESSAGES);
  });

  it('the second message is read against the mark too', async () => {
    await mark('absent');
    const p = phone();
    await run(minutes(11), p.provider);
    await change('present');
    await db.pg.exec(`update attendance set status = 'absent'`);
    await run(minutes(12), p.provider);
    expect(await states()).toEqual(['absent: sent', 'was here: withdrawn']);
  });

  it('put right while the message was on its way: the parent is told', async () => {
    await mark('absent');
    const p = phone(async () => {
      if (p.sent.length === 0) await change('present');
    });
    await run(minutes(11), p.provider);
    expect(await states()).toEqual(['absent: sent', 'was here: queued']);
    await run(minutes(12), p.provider);
    expect(p.sent.map((s) => s.template)).toEqual([ABSENT_TEMPLATE, WAS_HERE_TEMPLATE]);
  });

  it('the second message cannot be queued: what is known of the first is kept, and the next try of the job tells the parent', async () => {
    await mark('absent');
    const [m] = await log();
    const p = phone(() => change('present'));
    const broken = { ...queue, enqueue: async () => { throw new Error('the queue did not answer'); } };
    await expect(deliverQueued({ platform, queue: broken, now: () => minutes(11), provider: p.provider }, m.log_id)).rejects.toThrow('did not answer');
    expect(await states()).toEqual(['absent: sent']);
    for (let i = 0; i < 2; i += 1) await deliverQueued({ platform, queue, now: () => minutes(12), provider: p.provider }, m.log_id);
    expect(await states()).toEqual(['absent: sent', 'was here: queued']);
    expect(p.sent).toHaveLength(1);
  });

  it('a send that was interrupted may have gone: the parent is told', async () => {
    await mark('absent');
    const [m] = await log();
    await db.pg.query(`update communication_log set sending_at = now() where log_id = $1`, [m.log_id]);
    await change('present');
    await run(minutes(11), phone().provider);
    expect(await states()).toEqual(['absent: uncertain', 'was here: queued']);
  });
});

describe('who is told', () => {
  it.each(['withdrawn', 'expired', 'tombstoned'])('not a guardian whose link is %s', async (link) => {
    await db.pg.query(`insert into parent_student_map (school_id, parent_id, student_id, verification_status, verification_method) values ($1, $2, $3, $4::guardian_verification_status, 'school_attested')`, [A, FATHER, ASHA, link]);
    await mark('absent');
    expect((await log()).map((r) => r.to)).toEqual(['+910000000011']);
  });
  it('Control says why it waits, and does not let it go early', async () => {
    await mark('absent');
    const [m] = await log();
    const { held } = await platform((c) => loadWhatsAppSchools(c));
    expect(held).toEqual([expect.objectContaining({ logId: m.log_id, heldBy: 'mark_check', releasable: false })]);
    expect(await platform((c) => releaseHeld(c, queue, { userId: PRINCIPAL }, { logId: m.log_id, reason: 'a reason' }))).toEqual({ ok: false, code: 'mark_check' });
  });
});

describe('a message that never reached the parent', () => {
  it('held by a rule: nothing to put right', async () => {
    await db.pg.exec(`update schools set pilot_allow_outbound = false, is_pilot = true where school_id = '${A}'`);
    await mark('absent');
    await change('present');
    expect(await states()).toEqual(['absent: blocked_pilot']);
  });

  it('failed, then sent again by the office: read against the mark, and put right like the first', async () => {
    await mark('absent');
    const [m] = await log();
    await db.pg.query(`update communication_log set status = 'failed', reason = 'the provider did not answer' where log_id = $1`, [m.log_id]);
    const again = await as('principal', PRINCIPAL, (c) => retryNow(c, queue, { schoolId: A, userId: PRINCIPAL, role: 'principal' }, m.log_id));
    expect(again).toMatchObject({ ok: true, status: 'queued' });
    const p = phone();
    await run(minutes(1), p.provider);
    expect(p.sent).toHaveLength(1);
    await change('present');
    expect((await states()).filter((s) => s.startsWith('was here'))).toEqual(['was here: queued']);
  });

  it('failed, put right, then sent again by the office: it does not go', async () => {
    await mark('absent');
    const [m] = await log();
    await db.pg.query(`update communication_log set status = 'failed', reason = 'the provider did not answer' where log_id = $1`, [m.log_id]);
    await change('present');
    await as('principal', PRINCIPAL, (c) => retryNow(c, queue, { schoolId: A, userId: PRINCIPAL, role: 'principal' }, m.log_id));
    const p = phone();
    await run(minutes(1), p.provider);
    expect(p.sent).toEqual([]);
  });
});
