import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { MyDayView } from '@/components/dashboards/MyDayView';
import { runAutomation } from '@/lib/automation/engine';
import type { SchoolEntitlements } from '@/lib/contracts/entitlements';
import { MODULE_REGISTRY, type SchoolRole } from '@/lib/contracts/modules';
import { loadMyDay, providersFor } from '@/lib/today/cards';
import { A, ADMIN, ASHA, B, B_PRINCIPAL, C5A, CHIRAG, NOON, PRINCIPAL, TARA, TEJ, TODAY, reset, seed, sessions, type Db } from '../automation/fixture';

// Automation OS v1 (C570) on My Day: "a teacher sees the card 'Call or check on <student>: absent 3 days'", their own class's
// children only, from the cards the nightly rule made. On the whole real schema.

let db: Db;
let s: ReturnType<typeof sessions>;
const ents = (on = true): SchoolEntitlements => ({ schoolId: A, plan: 'unassigned', accessMode: 'full', modules: Object.fromEntries(MODULE_REGISTRY.map((m) => [m.id, { enabled: m.id === 'automation' ? on : true, source: 'plan' as const }])) });
const day = (role: SchoolRole, user: string, e = ents(), school = A) => s.as({ role, user, school }, (c) => loadMyDay(c, { schoolId: school, userId: user, role }, e, { sunday: false }));

beforeAll(async () => {
  db = await seed();
  s = sessions(db);
  await reset(db);
  await s.asSchool(A, 'automation.nightly', (c) => runAutomation(c, A, NOON));
}, 120_000);
afterAll(async () => db?.stop());

describe('the card on the class teacher’s My Day', () => {
  it('each class teacher sees a card for their own class’s child, with the days, and nothing about the other class', async () => {
    const tara = await day('teacher', TARA);
    expect(tara.failed).toBe(0);
    expect(tara.cards.filter((c) => c.type === 'automation-absent-streak')).toEqual([
      { id: `automation-absent-streak:${ASHA}`, type: 'automation-absent-streak', moduleId: 'automation', state: 'todo', count: 3, subject: 'Asha Verma', href: `/app/students/${ASHA}` },
    ]);
    const tej = await day('teacher', TEJ);
    expect(tej.cards.filter((c) => c.type === 'automation-absent-streak')).toMatchObject([{ id: `automation-absent-streak:${CHIRAG}`, subject: 'Chirag Shah', count: 3 }]);
    // Counted as waiting work.
    expect(tara.waiting).toBeGreaterThanOrEqual(1);
  });

  it('it is a teacher’s card only: the office, other schools and a switched-off module have none', async () => {
    for (const [role, user] of [['principal', PRINCIPAL], ['school_admin', ADMIN]] as const) expect((await day(role, user)).cards.some((c) => c.type === 'automation-absent-streak'), role).toBe(false);
    expect((await day('principal', B_PRINCIPAL, ents(), B)).cards.some((c) => c.type === 'automation-absent-streak')).toBe(false);
    expect(providersFor('teacher', ents(false)).some((p) => p.type === 'automation-absent-streak')).toBe(false);
    expect(providersFor('teacher', ents()).some((p) => p.type === 'automation-absent-streak')).toBe(true);
    expect((await day('teacher', TARA, ents(false))).cards.some((c) => c.type === 'automation-absent-streak')).toBe(false);
  });

  it('says it in plain words, in English and in Hindi, with the child’s name and the days', async () => {
    const d = await day('teacher', TARA);
    const en = renderToStaticMarkup(createElement(MyDayView, { day: d, lang: 'en' }));
    expect(en).toContain('Call or check on Asha Verma: absent 3 days');
    const hi = renderToStaticMarkup(createElement(MyDayView, { day: d, lang: 'hi' }));
    expect(hi).toContain('Asha Verma को फ़ोन करें या हाल पूछें: 3 दिन अनुपस्थित');
    expect(en).toContain(`href="/app/students/${ASHA}"`);
  });

  it('a child back in school takes the card away the next night', async () => {
    await db.pg.query(`insert into attendance (school_id, student_id, class_id, date, status, marked_by) values ($1, $2, $3, $4, 'present', $5)`, [A, ASHA, C5A, TODAY, TARA]);
    await s.asSchool(A, 'automation.nightly', (c) => runAutomation(c, A, new Date(NOON.getTime() + 86_400_000)));
    expect((await day('teacher', TARA)).cards.some((c) => c.type === 'automation-absent-streak')).toBe(false);
    expect((await day('teacher', TEJ)).cards.some((c) => c.type === 'automation-absent-streak')).toBe(true);
  });
});
