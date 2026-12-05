// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { schoolJobContextStatements, type SchoolJob } from '@/lib/auth/db';
import type { AsSchool } from '@/lib/jobs/school-context';
import { TEMPLATE_REGISTRY } from '@/lib/whatsapp/templates';
import { indiaDate } from '@/lib/time/india';

// The school the Automation OS tests share (C570): two classes with a class teacher each, two children absent for the
// last three school days, one in school, a second school with a child absent too. Every name and number is made up.

export const u = (n: number) => `c5700000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const [A, B] = [u(1), u(2)];
export const [PRINCIPAL, ADMIN, TARA, TEJ, ACCOUNTANT, B_PRINCIPAL] = [u(11), u(12), u(13), u(14), u(15), u(21)];
export const [C5A, C5B, CB] = [u(51), u(52), u(53)];
// Asha (5-A) and Chirag (5-B) were absent on each of the last 3 days; Bela (5-A) was in school every day; Zoya (school B) was absent too.
export const [ASHA, BELA, CHIRAG, ZOYA] = [u(101), u(102), u(103), u(201)];
export const [ANITA, CHITRA] = [u(111), u(113)];

export const TODAY = indiaDate();
export const NOON = new Date(`${TODAY}T12:00:00+05:30`);
export const day = (back: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) - back * 86_400_000).toISOString().slice(0, 10);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = any;
export type Who = { role: string; user: string; school?: string; job?: string };

// A person's own session, as withTenantContext sets it (a job's name may be added, for the rules that read it).
export const sessions = (db: Db) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const as = <T>(who: Who, fn: (client: any) => T | Promise<T>): Promise<T> =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    db.pg.transaction(async (tx: any) => {
      await tx.query('set local role app_user');
      for (const [k, v] of [['app.current_tenant_id', who.school ?? A], ['app.current_role', who.role], ['app.current_user_id', who.user], ['app.current_job', who.job ?? '']]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
      return fn(tx);
    });
  // The job's own session: the statements the job runner's helper runs (withSchoolJobContext), on the test database.
  const asSchool: AsSchool = (schoolId: string, job: SchoolJob, fn) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    db.pg.transaction(async (tx: any) => {
      for (const s of schoolJobContextStatements(schoolId, job)) await tx.query(s.sql, s.params);
      return fn(tx);
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const platform = <T>(fn: (client: any) => Promise<T>): Promise<T> =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    db.pg.transaction(async (tx: any) => {
      await tx.query('set local role nca_super');
      return fn(tx);
    });
  return { as, asSchool, platform };
};

const marks = (student: string, cls: string, school: string, days: string, by: string) =>
  [...days].map((m, i) => `('${school}', '${student}', '${cls}', '${day(1 + i)}', '${m === 'P' ? 'present' : 'absent'}', '${by}')`);

export async function seed(): Promise<Db> {
  const db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    set session_replication_role = replica;
    insert into schools (school_id, name, jurisdiction, is_test_fixture, is_pilot, pilot_allow_outbound, monthly_budget_paise, quiet_hours_start, quiet_hours_end) values
      ('${A}', 'School A', 'IN-HR', false, false, true, 100000, '00:00', '00:00'), ('${B}', 'School B', 'IN-DL', false, false, true, 100000, '00:00', '00:00');
    insert into users (user_id, school_id, email, role, display_name, is_active) values
      ('${PRINCIPAL}', '${A}', 'principal@a.example', 'principal', 'Priya Principal', true), ('${ADMIN}', '${A}', 'admin@a.example', 'school_admin', 'Asif Admin', true),
      ('${TARA}', '${A}', 'tara@a.example', 'teacher', 'Tara Teacher', true), ('${TEJ}', '${A}', 'tej@a.example', 'teacher', 'Tej Teacher', true),
      ('${ACCOUNTANT}', '${A}', 'accounts@a.example', 'accountant', 'Anil Accountant', true), ('${B_PRINCIPAL}', '${B}', 'principal@b.example', 'principal', 'Bela Principal', true);
    insert into school_entitlements (school_id, plan, access_mode) values ('${A}', 'standard', 'full'), ('${B}', 'standard', 'full') on conflict (school_id) do nothing;
    insert into school_module_entitlements (school_id, module_id, enabled, source) values
      ('${A}', 'automation', true, 'plan'), ('${A}', 'attendance', true, 'plan'), ('${B}', 'automation', true, 'plan')
      on conflict (school_id, module_id) do update set enabled = excluded.enabled;
    insert into classes (class_id, school_id, name, class_teacher_id) values ('${C5A}', '${A}', '5-A', '${TARA}'), ('${C5B}', '${A}', '5-B', '${TEJ}'), ('${CB}', '${B}', '5-A', '${B_PRINCIPAL}');
    insert into students (student_id, school_id, admission_no, name, status, class_id) values
      ('${ASHA}', '${A}', 'A-1', 'Asha Verma', 'active', '${C5A}'), ('${BELA}', '${A}', 'A-2', 'Bela Rao', 'active', '${C5A}'), ('${CHIRAG}', '${A}', 'A-3', 'Chirag Shah', 'active', '${C5B}'),
      ('${ZOYA}', '${B}', 'B-1', 'Zoya Khan', 'active', '${CB}');
    -- Asha's guardian agreed to messages; Chirag's did not.
    insert into parents (parent_id, school_id, name, phone) values ('${ANITA}', '${A}', 'Guardian of Asha', '9000000001'), ('${CHITRA}', '${A}', 'Guardian of Chirag', '9000000003');
    insert into parent_student_map (school_id, parent_id, student_id) values ('${A}', '${ANITA}', '${ASHA}'), ('${A}', '${CHITRA}', '${CHIRAG}');
    insert into consent_ledger (school_id, student_id, purpose, granted, verification_method, notice_version) select '${A}', '${ASHA}', 'operational_communication', true, (enum_range(null::consent_method))[1], 'v1';
    insert into attendance (school_id, student_id, class_id, date, status, marked_by) values
      ${[...marks(ASHA, C5A, A, 'AAAPPPPPPP', TARA), ...marks(BELA, C5A, A, 'PPPPPPPPPP', TARA), ...marks(CHIRAG, C5B, A, 'AAAPPPPPPP', TEJ), ...marks(ZOYA, CB, B, 'AAAPPPPPPP', B_PRINCIPAL)].join(', ')};
    set session_replication_role = origin;
  `);
  const t = TEMPLATE_REGISTRY.find((x) => x.name === 'class_notice')!;
  await db.pg.query(`insert into whatsapp_templates (school_id, template_name, version, language, body, variables, billing_category, stale_after_minutes, status) values (null, 'class_notice', 1, 'en', $1, $2, 'utility', 1440, 'approved')`, [t.body.en, [...t.variables]]);
  return db;
}

// Everything Automation wrote, put back to nothing (the owner's session, so the append-only grants do not apply), and the
// rule set as the test asks.
export async function reset(db: Db, rule: { school?: string; enabled: boolean; settings?: Record<string, unknown> } = { enabled: true }) {
  await db.pg.exec(`set session_replication_role = replica;
    delete from automation_runs; delete from automation_cards; delete from automation_drafts; delete from automation_rules;
    delete from communication_log; delete from jobs where type = 'whatsapp.send';
    delete from audit_log where event_action like 'automation.%';
    update school_module_entitlements set enabled = true where module_id = 'automation';
    set session_replication_role = origin;`);
  await db.pg.query(`insert into automation_rules (school_id, key, enabled, settings, updated_by) values ($1, 'absent_3_days', $2, $3::jsonb, $4)`, [rule.school ?? A, rule.enabled, JSON.stringify(rule.settings ?? {}), PRINCIPAL]);
}

export const rows = async (db: Db, sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
