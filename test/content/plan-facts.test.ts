import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';
import { moduleRows, plans, YEARLY_MONTHS_CHARGED, type Plan as SitePlan } from '@/content/pricing';
import { pricingTiers } from '@/lib/seo';
import { MODULE_REGISTRY, type ModuleId } from '@/lib/contracts/modules';
import { STANDARD_AI_MARKING_PAGES } from '@/lib/contracts/marking';
import { listPlans, type Plan, type PlanFeature } from '@/lib/frameworks/plans';

// The website's plans beside the plans the code gives (audit S5, C692). The plans are the rows the migrations make, read
// through the same listPlans the app uses, so a website line naming a module or a limit no plan gives fails here.

const PAID = ['starter', 'growth', 'compass'] as const;
type Paid = (typeof PAID)[number];

// What each comparison row of the pricing page stands for. A new row must be added here, with what it needs, or the
// test fails. `free`: browser tools with no account, not a module. `unbuilt`: shown as "In development", no module yet.
type Needs = { modules: ModuleId[]; features?: PlanFeature[] } | 'free' | 'unbuilt';
const ROW_NEEDS: Record<string, Needs> = {
  'Free browser tools and certificate studio': 'free',
  'Student records, CSV import and QR ID cards': { modules: ['students'] },
  'Document scan with autofill': { modules: ['students'] },
  'Guardians and DPDP consent': { modules: ['students'] },
  'Student data check for UDISE+ and APAAR': { modules: ['compliance'] },
  Attendance: { modules: ['attendance'] },
  'Homework and the teacher app': { modules: ['homework'] },
  'Fees, concessions, RTE marks and receipts': { modules: ['fees'] },
  'UPI payment to the school’s own account, checked against the bank': { modules: ['fees'] },
  'Fee reminders by email': { modules: ['fees'] },
  'Absence alerts and fee messages on WhatsApp': { modules: ['attendance', 'fees', 'communication'] },
  'Class notices with the principal’s approval': { modules: ['communication'] },
  'Daily Learning Pulse and parent replies': { modules: ['pulse'] },
  'Exams and report cards': { modules: ['exams'] },
  [`AI answer-sheet marking, approved by a teacher: ${STANDARD_AI_MARKING_PAGES} pages a month`]: { modules: ['exams'] },
  'Reports, Growth so far and CSV downloads': { modules: ['reports'] },
  'Principal dashboard': { modules: ['dashboard'], features: ['principal-dashboard'] },
  'Staff leave and automatic cover': { modules: ['staff', 'proxy'], features: ['staff-leave'] },
  'Complaints with escalation to the principal': { modules: ['complaints'] },
  'Parents screen': { modules: ['parents'] },
  'Parent–teacher meetings': { modules: ['ptm'] },
  'Events and invitations': { modules: ['events'] },
  'Admissions enquiries and follow-up': { modules: ['admissions'] },
  'RTE claim desk': { modules: ['fees'], features: ['rte-claim-desk'] },
  'Compliance desk: qualifications and TET, disclosure, Form 6, SQAAF evidence': { modules: ['compliance'], features: ['compliance-desk'] },
  'Certificates from the record, with QR verification': { modules: ['documents'] },
  'Timetable generator': { modules: ['timetable'], features: ['timetable-generator'] },
  'Early Warning': { modules: ['early-warning'] },
  'School Health Auditor': { modules: ['school-auditor'] },
  'Parent AI': { modules: ['parent-ai'] },
  'Personal Best recognition': { modules: ['exams'], features: ['personal-best'] },
  'Learning Genome and Curriculum Gap': { modules: ['learning-genome', 'curriculum-gap'] },
  'Teacher Impact Card and Weekly Confidence Brief': 'unbuilt',
};

let db: Awaited<ReturnType<typeof startHarnessDb>>;
const code = new Map<string, Plan>();

beforeAll(async () => {
  db = await startHarnessDb();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = await db.pg.transaction(async (tx: any) => {
    await tx.query('set local role nca_super');
    return listPlans(tx);
  });
  for (const p of rows) code.set(p.planId, p);
}, 120_000);
afterAll(async () => {
  await db?.pg.close();
});

const planOf = (id: Paid): Plan => code.get(id)!;
const sitePlan = (id: Paid): SitePlan => plans.find((p) => p.id === id)!;

describe('the website’s plans are the plans the code gives (C692)', () => {
  it('names and prices match (prices are the founder’s: this only compares them)', () => {
    for (const id of PAID) {
      expect(planOf(id).name).toBe(sitePlan(id).name);
      expect(planOf(id).priceMonthMinor).toBe(sitePlan(id).price!.monthly * 100);
      expect(planOf(id).priceYearMinor).toBe(sitePlan(id).price!.yearly * 100);
      expect(sitePlan(id).price!.yearly).toBe(sitePlan(id).price!.monthly * YEARLY_MONTHS_CHARGED);
    }
    expect(pricingTiers.map((t) => t.name)).toEqual(plans.map((p) => p.name));
  });

  it('every comparison row says what it needs', () => {
    expect(moduleRows.map((r) => r.module).sort()).toEqual(Object.keys(ROW_NEEDS).sort());
  });

  it('a plan the website ticks really gives those modules and features', () => {
    const missing: string[] = [];
    for (const row of moduleRows) {
      const needs = ROW_NEEDS[row.module];
      if (needs === 'free' || needs === 'unbuilt') continue;
      for (const id of PAID.filter((p) => row.in[p])) {
        for (const m of needs.modules) if (!planOf(id).moduleIds.includes(m)) missing.push(`${id}: ${row.module} needs module ${m}`);
        for (const f of needs.features ?? []) if (!planOf(id).features.includes(f)) missing.push(`${id}: ${row.module} needs feature ${f}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('only a row marked “In development” may have no module behind it', () => {
    for (const row of moduleRows) if (ROW_NEEDS[row.module] === 'unbuilt') expect(row.status).toBe('building');
    // A row sold as available is a module that works today.
    const working = new Set(MODULE_REGISTRY.filter((m) => m.status === 'live' || m.status === 'partial').map((m) => m.id));
    for (const row of moduleRows) {
      const needs = ROW_NEEDS[row.module];
      if (needs !== 'free' && needs !== 'unbuilt' && row.status !== 'building') for (const m of needs.modules) expect(working.has(m), `${row.module}: ${m}`).toBe(true);
    }
  });

  it('every marking limit and list of priced plans written on the website or in search text is the one the code gives', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.tsx?$/.test(name) && !/\.test\./.test(name)) files.push(full);
      }
    };
    walk('src/content');
    walk('src/app');
    files.push('src/lib/seo.ts');
    const said: string[] = [];
    const names = PAID.map((id) => planOf(id).name);
    const phrase = `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
    for (const f of files) {
      // A sentence that lists the priced plans lists all of them, by the names the code gives.
      for (const m of readFileSync(f, 'utf8').matchAll(/((?:[A-Z]\w+, )+[A-Z]\w+ and [A-Z]\w+|[A-Z]\w+ and [A-Z]\w+) are (?:each )?priced/g)) if (m[1] !== phrase) said.push(`${f}: ${m[0]}`);
      for (const m of readFileSync(f, 'utf8').matchAll(/(\d[\d,]*) (?:AI )?(?:marked )?pages (?:a|per|every) month/gi)) {
        if (Number(m[1].replace(/,/g, '')) !== STANDARD_AI_MARKING_PAGES) said.push(`${f}: ${m[0]}`);
      }
    }
    expect(said).toEqual([]);
    // A plan row may set its own limit; none may give fewer than the website says.
    for (const id of PAID) expect(planOf(id).limits.exams?.ai_marking_pages ?? STANDARD_AI_MARKING_PAGES).toBe(STANDARD_AI_MARKING_PAGES);
  });
});
