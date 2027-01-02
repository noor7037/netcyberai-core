import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';

// Only invited families can open a new account (C694): family.sign_in on the real schema (PGlite), run as the family's
// own role, through signInWithCode. Made-up addresses only.

// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { deleteAccount } from '@/lib/family/account';
import { codeKey, emailKey, signInWithCode } from '@/lib/family/sign-in';

let db: { pg: any; stop: () => Promise<void> };
const q = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
const run = <T>(fn: (tx: any) => Promise<T>): Promise<T> =>
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role family_app');
    return fn(tx);
  });
const issue = (email: string, code: string) => run((tx) => tx.query(`select family.issue_code('sign_in', $1, $2, null)`, [emailKey(email), codeKey(email, 'sign_in', code)]));
const signIn = async (email: string, code = '123456') => {
  await issue(email, code);
  return signInWithCode(email, code, run);
};
const hasAccount = async (email: string) => (await q(`select 1 from family.accounts where email = $1`, [email])).length === 1;
const invite = (email: string) => q(`insert into control.family_invitations (email, invited_by) values ($1, $2)`, [email, randomUUID()]);
const setSwitch = (on: boolean) => q(`insert into control.settings (key, value) values ('family.invite_only', $1::jsonb) on conflict (key) do update set value = excluded.value`, [JSON.stringify(on)]);

beforeAll(async () => {
  process.env.APP_SESSION_SECRET = 'test-only-secret-for-invite-only-tests-0123456789';
  delete process.env.FAMILY_REVIEW_EMAIL;
  delete process.env.FAMILY_REVIEW_CODE;
  db = await startHarnessDb({ port: 0 });
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('only invited families can sign up', () => {
  it('unset means closed: a new uninvited email is refused, and only after the right code', async () => {
    expect(await q(`select 1 from control.settings where key = 'family.invite_only'`)).toHaveLength(0);
    await issue('stranger@example.org', '111111');
    expect(await signInWithCode('stranger@example.org', '999999', run)).toEqual({ status: 'wrong' });
    expect(await signInWithCode('stranger@example.org', '111111', run)).toEqual({ status: 'not_invited' });
    expect(await hasAccount('stranger@example.org')).toBe(false);
  });

  it('an invited email gets in and the invitation shows joined', async () => {
    await invite('invited@example.org');
    expect(await signIn('invited@example.org')).toMatchObject({ status: 'ok', isNew: true });
    expect((await q(`select joined_at from control.family_invitations where email = 'invited@example.org'`))[0].joined_at).not.toBeNull();
  });

  it("a school guardian's email in other capitals gets in; a merged guardian's does not", async () => {
    const school = randomUUID();
    const kept = randomUUID();
    await q(`insert into schools (school_id, name, jurisdiction) values ($1, 'Made-up School', 'IN-HR')`, [school]);
    await q(`insert into parents (parent_id, school_id, name, phone, email) values ($1, $2, 'Gita Guardian', '9000000001', ' Gita.Guardian@Example.org ')`, [kept, school]);
    await q(`insert into parents (school_id, name, phone, email, merged_into, merged_at) values ($1, 'Old Record', '9000000002', 'old.guardian@example.org', $2, now())`, [school, kept]);
    expect(await signIn('gita.guardian@example.org')).toMatchObject({ status: 'ok' });
    expect(await signIn('old.guardian@example.org')).toEqual({ status: 'not_invited' });
  });

  it('an account that exists always signs in, invitation removed or not', async () => {
    await q(`delete from control.family_invitations where email = 'invited@example.org'`);
    expect(await signIn('invited@example.org')).toMatchObject({ status: 'ok', isNew: false });
  });

  it('deleting the account takes the email off the list, and it must be invited again', async () => {
    await invite('leaving@example.org');
    const made = await signIn('leaving@example.org');
    await run(async (tx) => {
      await tx.query(`select set_config('app.current_account_id', $1, true)`, [made.status === 'ok' ? made.accountId : '']);
      expect(await deleteAccount(tx, made.status === 'ok' ? made.accountId : '')).toBe(true);
    });
    expect(await q(`select 1 from control.family_invitations where email = 'leaving@example.org'`)).toHaveLength(0);
    expect(await signIn('leaving@example.org')).toEqual({ status: 'not_invited' });
  });

  it('the three-argument function behaves the same', async () => {
    const three = async (email: string): Promise<string> => {
      await issue(email, '222222');
      return (await run<{ rows: { outcome: string }[] }>((tx) => tx.query(`select outcome from family.sign_in($1, $2, $3)`, [email, emailKey(email), codeKey(email, 'sign_in', '222222')]))).rows[0].outcome;
    };
    expect(await three('three.stranger@example.org')).toBe('not_invited');
    await invite('three.invited@example.org');
    expect(await three('three.invited@example.org')).toBe('ok');
  });

  it("the store's review address gets in", async () => {
    process.env.FAMILY_REVIEW_EMAIL = 'play.review@example.org';
    process.env.FAMILY_REVIEW_CODE = '482915';
    try {
      expect(await signIn('play.review@example.org', '482915')).toMatchObject({ status: 'ok' });
      expect(await signIn('not.review@example.org')).toEqual({ status: 'not_invited' });
    } finally {
      delete process.env.FAMILY_REVIEW_EMAIL;
      delete process.env.FAMILY_REVIEW_CODE;
    }
  });

  it('the switch stored false lets anyone in, and stored true closes again', async () => {
    await setSwitch(false);
    expect(await signIn('anyone@example.org')).toMatchObject({ status: 'ok', isNew: true });
    await setSwitch(true);
    expect(await signIn('later@example.org')).toEqual({ status: 'not_invited' });
  });
});
