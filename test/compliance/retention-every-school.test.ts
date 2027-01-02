import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// Every school has its rules for how long records are kept, from the day it is made (C724). Until then only the
// schools of 22 September 2026 had them: on any other, the Compliance page listed nothing and could save nothing.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const session = vi.hoisted(() => ({ claims: null as any, run: null as any }));
vi.mock('@/lib/auth/require-session', () => ({ requireSession: async () => session.claims }));
vi.mock('@/lib/auth/db', async (original) => ({
  ...(await original<typeof import('@/lib/auth/db')>()),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  withTenantContext: (claims: any, fn: any) => session.run(claims, fn),
}));

import { GET, PATCH } from '@/app/api/app/compliance/retention/route';
import { LangProvider } from '@/components/app-shell/LangContext';
import { RetentionList, typedYears, type RetentionRule } from '@/components/compliance/RetentionRules';
import { t, type MessageKey } from '@/lib/i18n';

const [A, B] = ['c7240000-0000-4000-8000-0000000000a1', 'c7240000-0000-4000-8000-0000000000b1'];
const [HEAD_A, HEAD_B] = ['c7240000-0000-4000-8000-000000000011', 'c7240000-0000-4000-8000-000000000012'];
const START = {
  academic_record: 7, attendance: 3, audit_trail: null, capture_document: 5, communication_log: 2, consent_record: null, financial: null, pulse_message: 1,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const signIn = (schoolId: string, sub: string, role = 'principal') => {
  session.claims = { sub, role, schoolId, membershipId: null, tv: 0 };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  session.run = (claims: any, fn: any) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    db.pg.transaction(async (tx: any) => {
      await tx.query('set local role app_user');
      for (const [k, v] of [['app.current_tenant_id', claims.schoolId], ['app.current_role', claims.role], ['app.current_user_id', claims.sub]]) await tx.query(`select set_config($1, $2, true)`, [k, v]);
      return fn(tx);
    });
};
const url = 'http://school.example/api/app/compliance/retention';
const read = async () => (await (await GET(new NextRequest(url))).json()).policies as RetentionRule[];
const save = (body: unknown) => PATCH(new NextRequest(url, { method: 'PATCH', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }));
const asYears = (rules: RetentionRule[]) => Object.fromEntries(rules.map((r) => [r.category, r.retention_years === null ? null : Number(r.retention_years)]));

beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
  await db.pg.exec(`
    insert into schools (school_id, name, jurisdiction) values ('${A}', 'School A', 'IN-HR'), ('${B}', 'School B', 'IN-MH');
    insert into school_entitlements (school_id, plan) values ('${A}', 'standard'), ('${B}', 'standard');
    insert into school_module_entitlements (school_id, module_id, enabled, source) values ('${A}', 'compliance', true, 'plan'), ('${B}', 'compliance', true, 'plan') on conflict do nothing;
    insert into users (user_id, school_id, email, role, display_name) values
      ('${HEAD_A}', '${A}', 'p@school-a.example', 'principal', 'Priya Principal'), ('${HEAD_B}', '${B}', 'p@school-b.example', 'principal', 'Binod Principal');
  `);
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('a school made today', () => {
  it('has all eight rules at once, each once, with no note of ours', async () => {
    signIn(A, HEAD_A);
    const rules = await read();
    expect(asYears(rules)).toEqual(START);
    expect(rules).toHaveLength(8);
    expect(rules.every((r) => r.notes === null)).toBe(true);
  });

  it('can change a rule, and only its own', async () => {
    signIn(A, HEAD_A);
    expect((await save({ category: 'attendance', retentionYears: 6 })).status).toBe(200);
    expect((await save({ category: 'financial', retentionYears: null })).status).toBe(200);
    expect(asYears(await read())).toEqual({ ...START, attendance: 6 });
    signIn(B, HEAD_B);
    expect(asYears(await read())).toEqual(START);
    signIn(A, HEAD_A, 'teacher');
    expect((await save({ category: 'attendance', retentionYears: 1 })).status).toBe(403);
  });

  it('keeps what it changed when the rules are given again', async () => {
    await db.pg.query(`select public.give_retention_rules($1)`, [A]);
    signIn(A, HEAD_A);
    expect(asYears(await read())).toEqual({ ...START, attendance: 6 });
  });

  it('no role of the app or of the web API may run the two functions', async () => {
    const { rows } = await db.pg.query(
      `select r.rolname, p.proname from pg_proc p cross join pg_roles r
        where p.proname in ('give_retention_rules', 'retention_rules_on_school') and r.rolname in ('anon', 'authenticated', 'service_role', 'app_user', 'app_backend', 'nca_super', 'family_app')
          and has_function_privilege(r.oid, p.oid, 'execute')`);
    expect(rows).toEqual([]);
  });
});

describe('the page', () => {
  const rules = (years: Partial<Record<keyof typeof START, string | null>> = {}): RetentionRule[] =>
    Object.entries({ ...START, ...years }).map(([category, retention_years]) => ({ policy_id: category, category, retention_years, notes: null }));
  const draw = (lang: 'en' | 'hi', canManage: boolean, list = rules()) =>
    renderToStaticMarkup(h(LangProvider, { lang, children: h(RetentionList, { rules: list, canManage, onSave: () => undefined }) }));

  it('names and explains every kind of record in both languages', () => {
    for (const category of Object.keys(START)) {
      for (const part of ['kind', 'about']) {
        const key = `retention.${part}.${category}` as MessageKey;
        expect(t('en', key), key).toMatch(/[a-z]{3}/);
        expect(t('en', key)).not.toBe(key);
        expect(t('hi', key), key).toMatch(/[ऀ-ॿ]/);
      }
    }
  });

  it('says for good, one year or the years; only the office gets boxes to type in', () => {
    const shown = draw('en', false, rules({ attendance: '3.0' }));
    expect(shown).toContain('For good');
    expect(shown).toContain('1 year<');
    expect(shown).toContain('3 years');
    expect(shown).not.toContain('<input');
    expect(draw('hi', false)).toContain('हमेशा');
    expect(draw('en', true).match(/<input/g)).toHaveLength(8);
  });

  it('reads what is typed: whole years, empty for good, anything else refused', () => {
    expect([typedYears('7'), typedYears(' 12 '), typedYears('')]).toEqual([7, 12, null]);
    for (const bad of ['0', '-1', '2.5', 'abc', '100', '1e1']) expect(typedYears(bad), bad).toBeUndefined();
  });
});
