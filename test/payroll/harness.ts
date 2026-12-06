// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { saveBankDetails } from '@/lib/payroll/bank';
import { addPtTable, addSalaryLine, addStatutoryRule, saveFlags, type Actor } from '@/lib/payroll/store';

// Shared by the payroll tests: a database with the whole schema, two schools, and the people of school A.
// Every figure below is typed here for the tests; the product holds none.

export const A = 'c5730000-0000-4000-8000-000000000001';
export const B = 'c5730000-0000-4000-8000-000000000002';
export const u = (n: number) => `c5730000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
export const [PRINCIPAL, ADMIN, ACCOUNTANT, TARA, TARUN, NITA, B_PRINCIPAL, PLATFORM] = [u(11), u(12), u(13), u(14), u(15), u(16), u(21), u(99)];
export const ENV = { PAYMENT_CREDENTIALS_KEY: Buffer.alloc(32, 7).toString('base64'), PAYMENT_CREDENTIALS_KEY_VERSION: '1' };

export type Who = { role: string; user: string; school?: string };
export const principal: Who = { role: 'principal', user: PRINCIPAL };
export const admin: Who = { role: 'school_admin', user: ADMIN };
export const accountant: Who = { role: 'accountant', user: ACCOUNTANT };
export const tara: Who = { role: 'teacher', user: TARA };
export const tarun: Who = { role: 'teacher', user: TARUN };
export const nita: Who = { role: 'teacher', user: NITA };
export const bPrincipal: Who = { role: 'principal', user: B_PRINCIPAL, school: B };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const as = <T = any>(db: Db, who: Who, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role app_user');
    for (const [k, v] of [['app.current_tenant_id', who.school ?? A], ['app.current_role', who.role], ['app.current_user_id', who.user]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
    return fn(tx);
  });
// The platform role, as withPlatformService runs it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const platform = <T>(db: Db, fn: (client: any) => Promise<T>): Promise<T> =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db.pg.transaction(async (tx: any) => {
    await tx.query('set local role nca_super');
    return fn(tx);
  });
export const actor = (who: Who): Actor => ({ schoolId: who.school ?? A, userId: who.user, role: who.role as never });
export const sql = async (db: Db, text: string, params: unknown[] = []) => (await db.pg.query(text, params)).rows;

export async function start(): Promise<Db> {
  const db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-DL');
    insert into users (user_id, school_id, email, role, display_name, is_active, created_at) values
      ('${PRINCIPAL}', '${A}', 'principal@school-a.example', 'principal', 'Priya Principal', true, '2026-01-01'),
      ('${ADMIN}', '${A}', 'admin@school-a.example', 'school_admin', 'Asif Admin', true, '2026-01-01'),
      ('${ACCOUNTANT}', '${A}', 'accounts@school-a.example', 'accountant', 'Anil Accountant', true, '2026-01-01'),
      ('${TARA}', '${A}', 'tara@school-a.example', 'teacher', 'Tara Teacher', true, '2026-01-01'),
      ('${TARUN}', '${A}', 'tarun@school-a.example', 'teacher', 'Tarun Teacher', true, '2026-01-01'),
      ('${NITA}', '${A}', 'nita@school-a.example', 'teacher', 'Nita Teacher', true, '2026-01-01'),
      ('${B_PRINCIPAL}', '${B}', 'principal@school-b.example', 'principal', 'Bela Principal', true, '2026-01-01');
    insert into users (user_id, school_id, role, display_name) values ('${PLATFORM}', null, 'super_admin', 'Farid Founder');
    insert into school_entitlements (school_id, plan) values ('${A}', 'standard'), ('${B}', 'standard');
    insert into school_module_entitlements (school_id, module_id, enabled, source) values ('${A}', 'payroll', true, 'plan'), ('${B}', 'payroll', true, 'plan');
  `);
  return db;
}

export const payeeOf = async (db: Db, userId: string): Promise<string> => (await sql(db, `select payee_id from payroll_payees where user_id = $1`, [userId]))[0].payee_id;

export const head = (db: Db, who: Who, payeeId: string, h: Record<string, unknown>) =>
  as(db, who, (c) => addSalaryLine(c, actor(who), payeeId, { kind: 'earning', calc: 'fixed', effectiveFrom: '2026-01-01', ...h } as never));
export const flags = (db: Db, who: Who, payeeId: string, f: Record<string, unknown>) => as(db, who, (c) => saveFlags(c, actor(who), payeeId, f));

// A provident fund rule and a professional tax table, as NetCyberAI and the school would type them.
export const typeRules = async (db: Db) => {
  expectOk(await platform(db, (c) => addStatutoryRule(c, { userId: PLATFORM }, { kind: 'pf', employeeBp: 1200, employerBp: 1200, wageCeilingMinor: 1_500_000, ceilingMode: 'cap', source: 'Test notification of 1 January 2026', effectiveFrom: '2026-01-01' })));
  expectOk(await as(db, accountant, (c) => addPtTable(c, { userId: ACCOUNTANT, schoolId: A, role: 'accountant' }, {
    state: 'Testland', effectiveFrom: '2026-01-01', source: 'Testland schedule, typed from the printed Act',
    slabs: [{ fromMinor: 0, toMinor: 1_500_000, amountMinor: 0 }, { fromMinor: 1_500_001, toMinor: null, amountMinor: 20_000 }],
  })));
};
export function expectOk(r: { ok: boolean }) {
  if (!r.ok) throw new Error(`expected ok, got ${JSON.stringify(r)}`);
}

export const bank = (db: Db, who: Who, payeeId: string, n: number, pan: string | null = null) =>
  platform(db, (c) => saveBankDetails(c, actor(who), payeeId, { holderName: `Holder ${n}`, ifsc: 'TEST0001234', accountNumber: `10000000000${n}`, pan }, ENV));
