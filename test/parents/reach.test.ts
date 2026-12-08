import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { parentReach } from '@/lib/parents/reach';
import { studentGaps } from '@/lib/students/gaps';

// The whole-school counts on the Parents and Students pages (C578): numbers only, never a list of people, read in the
// reader's own session so the database's rules decide what is counted.
//
// School A: Asha (Anita, Family app linked, consent given), Bilal (Bashir, no consent on record; his number said STOP),
// Chirag (no guardian at all), Dev (left the school: not counted on the roll). Another school's guardian is never counted.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const A = randomUUID();
const B = randomUUID();
const [ASHA, BILAL, CHIRAG, DEV, OTHER_KID] = [randomUUID(), randomUUID(), randomUUID(), randomUUID(), randomUUID()];
const [ANITA, BASHIR, DEV_PARENT, OTHER_PARENT] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
const ACCOUNT = randomUUID();
const CHILD = randomUUID();
type Who = { role: string; schoolId: string };
const who = (role: string, schoolId = A): Who => ({ role, schoolId });
// The reader's own session: the app's database role, with the school and the role the server sets.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tenant = <T>(w: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', w.schoolId], ['app.current_role', w.role], ['app.current_user_id', randomUUID()]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  {
    const q = db.pg;
    await q.query(`insert into schools (school_id, name, jurisdiction) values ($1, 'A', 'IN-HR'), ($2, 'B', 'IN-DL')`, [A, B]);
    await q.query(
      `insert into students (student_id, school_id, admission_no, name, status) values
         ($1, $5, 'A-1', 'Asha', 'active'), ($2, $5, 'A-2', 'Bilal', 'active'), ($3, $5, 'A-3', 'Chirag', 'active'), ($4, $5, 'A-4', 'Dev', 'transferred'),
         ($6, $7, 'B-1', 'Other', 'active')`,
      [ASHA, BILAL, CHIRAG, DEV, A, OTHER_KID, B]
    );
    await q.query(
      `insert into parents (parent_id, school_id, name, phone) values
         ($1, $5, 'Anita', '9000000001'), ($2, $5, 'Bashir', '9000000002'), ($3, $5, 'Guardian of Dev', '9000000004'), ($4, $6, 'Other', '9000000009')`,
      [ANITA, BASHIR, DEV_PARENT, OTHER_PARENT, A, B]
    );
    await q.query(
      `insert into parent_student_map (school_id, parent_id, student_id) values ($1, $2, $3), ($1, $4, $5), ($1, $6, $7), ($8, $9, $10)`,
      [A, ANITA, ASHA, BASHIR, BILAL, DEV_PARENT, DEV, B, OTHER_PARENT, OTHER_KID]
    );
    await q.query(
      `insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version)
         select $1, $2, p::consent_purpose, true, 'school_attested', 'v1' from unnest(array['core_records', 'operational_communication']) p`,
      [A, ASHA]
    );
    await q.query(`insert into whatsapp_opt_outs (school_id, phone) values ($1, '+919000000002'), ($2, '+919000000009')`, [A, B]);
    await q.query(`insert into family.accounts (account_id, email) values ($1, 'asha-family@example.org')`, [ACCOUNT]);
    await q.query(
      `insert into family.children (child_id, account_id, first_name, class_level, board_id, language, style, state_code) values ($1, $2, 'Asha', 6, 'CBSE', 'en', 'en', 'IN-HR')`,
      [CHILD, ACCOUNT]
    );
    await q.query(`insert into family.school_links (account_id, school_id, parent_id) values ($1, $2, $3)`, [ACCOUNT, A, ANITA]);
    await q.query(
      `insert into family.child_links (child_id, link_id, account_id, student_id) select $1::uuid, link_id, account_id, $2::uuid from family.school_links where account_id = $3`,
      [CHILD, ASHA, ACCOUNT]
    );
  }
}, 120000);
afterAll(async () => {
  await db?.stop();
});

describe('how far the school reaches its families (Parents)', () => {
  it('counts the school’s guardians, those without the Family app, without message consent, and who said STOP', async () => {
    const r = await tenant(who('principal'), (q) => parentReach(q, A));
    // Dev has left, so his guardian's consent is not asked for; Bashir has no consent on record.
    expect(r).toEqual({ guardians: 3, noFamilyApp: 2, noMessageConsent: 1, whatsappStopped: 1 });
  });

  it('another school’s guardians are never counted', async () => {
    const r = await tenant(who('principal', B), (q) => parentReach(q, B));
    expect(r).toEqual({ guardians: 1, noFamilyApp: 1, noMessageConsent: 1, whatsappStopped: 1 });
  });

  it('only the principal and the school admin learn who has the Family app: for anyone else the database says nobody does', async () => {
    const admin = await tenant(who('school_admin'), (q) => parentReach(q, A));
    expect(admin.noFamilyApp).toBe(2);
    const teacher = await tenant(who('teacher'), (q) => parentReach(q, A));
    expect(teacher.noFamilyApp).toBe(teacher.guardians);
  });
});

describe('what is missing on the roll (Students)', () => {
  it('counts children on roll with no guardian, and with a required consent not on record; a child who left is not on roll', async () => {
    const g = await tenant(who('principal'), (q) => studentGaps(q, A));
    expect(g).toEqual({ noGuardian: 1, noConsent: 2 });
  });

  it('a school with no children has zeros', async () => {
    const none = randomUUID();
    const g = await tenant(who('principal', none), (q) => studentGaps(q, none));
    expect(g).toEqual({ noGuardian: 0, noConsent: 0 });
  });
});
