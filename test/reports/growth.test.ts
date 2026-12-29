import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SchoolRole } from '@/lib/contracts/modules';
import { GrowthView } from '@/components/reports/GrowthView';
import { loadFacts } from '@/lib/insights';
import { GROWTH_LINES, growthChange, growthSpans, schoolGrowth, type Growth } from '@/lib/reports/growth';
import { A, C5A, TODAY, accountant, admin, asWho, coordinator, day, ents, principal, principalC, startSchool, tara, type Db, type Who } from './seed';

// Growth so far (C664) on the whole schema, as the app's own database role. The school of seed.ts: its first daily
// record is a Daily Pulse 45 days ago, so the comparison opens 14 days from today; the tests move "today" on.

let db: Db;
const ask = (w: Who, today = TODAY, off: string[] = []) => asWho(db, w, (c) => schoolGrowth(c, { schoolId: w.school ?? A, userId: w.user, role: w.role as SchoolRole }, ents(off, w.school ?? A), today));
const line = (g: Growth, id: string) => (g.state === 'ok' ? g.lines.find((l) => l.id === id) : undefined);
const text = (g: Growth | null, lang: 'en' | 'hi' = 'en') => renderToStaticMarkup(createElement(GrowthView, { growth: g, lang })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const u = (n: number) => `ae000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const MATHS = u(60);
const [ASHA, BELA, CHIRAG, DEV] = [u(101), u(102), u(103), u(104)];

beforeAll(async () => {
  db = await startSchool();
}, 180_000);
afterAll(async () => db?.stop());

describe('the two sets of 30 days', () => {
  it('never share a day: no comparison until day 60, then exactly 30 days on each side', () => {
    expect(growthSpans('2026-04-01', '2026-04-10')).toEqual({ first: { from: '2026-04-01', to: '2026-04-10' }, latest: null, comparableFrom: '2026-05-30' });
    expect(growthSpans('2026-04-01', '2026-05-29').latest).toBeNull();
    expect(growthSpans('2026-04-01', '2026-05-30')).toEqual({ first: { from: '2026-04-01', to: '2026-04-30' }, latest: { from: '2026-05-01', to: '2026-05-30' }, comparableFrom: '2026-05-30' });
  });
  it('a change needs both sides', () => {
    expect(growthChange({ first: 80.1, latest: 84.4 })).toBe(4.3);
    expect(growthChange({ first: null, latest: 84 })).toBeNull();
    expect(growthChange({ first: 3, latest: null })).toBeNull();
  });
});

describe('a school’s own growth', () => {
  it('begins on the first daily record, and says when the comparison opens', async () => {
    const g = await ask(principal);
    if (g.state !== 'ok') throw new Error('not started');
    expect(g.spans).toEqual({ first: { from: day(45), to: day(16) }, latest: null, comparableFrom: day(-14) });
    expect(g.lines.map((l) => l.id)).toEqual([...GROWTH_LINES]);
    expect(g.lines.every((l) => l.latest === null)).toBe(true);
    expect(text(g)).toContain('The comparison opens on');
    expect(text(g)).not.toContain('Latest 30 days');
  });

  it('after 60 days compares the two, and every number is the dashboard’s own for the same days', async () => {
    const later = day(-14);
    const g = await ask(admin, later);
    if (g.state !== 'ok' || !g.spans.latest) throw new Error('no comparison');
    expect(g.spans.latest).toEqual({ from: day(15), to: later });
    // By hand from seed.ts. First: one absent mark 40 days ago, one homework 20 days ago, one Pulse 45 days ago.
    expect(line(g, 'register_days')).toMatchObject({ first: 1, latest: 4 });
    expect(line(g, 'present_rate')).toMatchObject({ first: 0 });
    expect(line(g, 'homework_set')).toMatchObject({ first: 1, latest: 4 });
    expect(line(g, 'homework_checked')?.first).toBeNull(); // nothing fell due in the first days: no rate, never 0%
    expect(line(g, 'pulse_sent')).toMatchObject({ first: 1, latest: 2 });
    expect(line(g, 'parent_answers')).toMatchObject({ latest: 4 });
    for (const side of ['first', 'latest'] as const) {
      const { facts } = await asWho(db, admin, (c) => loadFacts(c, { schoolId: A, userId: admin.user, role: 'school_admin' }, ents(), { range: g.spans[side]!, today: later }));
      const f = (id: string) => facts.find((x) => x.id === id)!;
      expect(line(g, 'present_rate')![side], side).toBe(f('attendance.present_rate').value);
      expect(line(g, 'homework_set')![side], side).toBe(f('homework.set').value);
      expect(line(g, 'pulse_sent')![side], side).toBe(f('pulse.sent').value);
      expect(line(g, 'parent_answers')![side], side).toBe(f('pulse.understood').value! + f('pulse.needs_help').value!);
    }
    expect(text(g)).toContain('3 more');
  });

  it('a school that has recorded nothing is told what to do, never zeros', async () => {
    const g = await ask(principalC);
    expect(g).toEqual({ state: 'not_started' });
    expect(text(g)).toContain('Nothing to measure yet');
  });

  it('a module that is off has no line, and no fee figure is ever here', async () => {
    const g = await ask(principal, TODAY, ['homework', 'exams']);
    expect(line(g, 'homework_set')).toBeUndefined();
    expect(line(g, 'homework_checked')).toBeUndefined();
    expect(g).toMatchObject({ examsOn: false, learning: null });
    expect(text(g)).not.toMatch(/₹|fee/i);
  });

  it('only the principal and the school admin', async () => {
    for (const w of [tara, accountant, coordinator]) await expect(ask(w), w.role).rejects.toThrow(/principal and the school admin/);
  });
});

describe('learning: the same children, first published exam and latest', () => {
  const [E1, E2, E3] = [u(801), u(802), u(803)];
  const publish = (exam: string) => `('${A}', '${exam}', '${C5A}', 1, 1, '{}'::jsonb, '${principal.user}')`;
  beforeAll(async () => {
    const paper = (id: number, exam: string, n: number) => `('${u(id)}', '${A}', '${exam}', '${C5A}', '${MATHS}', '[{"key":"marks","max":50,"share":null}]'::jsonb, '${day(n)}')`;
    const score = (exam: string, id: number, child: string, got: number | null) => `('${A}', '${exam}', '${MATHS}', '${u(id)}', 'marks', '${child}', '${got === null ? 'absent' : 'score'}', ${got ?? 'null'}, ${got === null ? 0 : 50}, '${tara.user}')`;
    await db.pg.exec(`
      set session_replication_role = replica;
      insert into exams (exam_id, school_id, name) values ('${E1}', '${A}', 'Unit test 1'), ('${E2}', '${A}', 'Half yearly'), ('${E3}', '${A}', 'Not published');
      insert into exam_papers (paper_id, school_id, exam_id, class_id, subject_id, components, paper_date) values ${paper(811, E1, 40)}, ${paper(812, E2, 10)}, ${paper(813, E3, 2)};
      insert into marks (school_id, exam_id, subject_id, paper_id, component, student_id, kind, score, max_score, entered_by) values
        ${score(E1, 811, ASHA, 20)}, ${score(E1, 811, BELA, 30)}, ${score(E1, 811, CHIRAG, 50)}, ${score(E1, 811, DEV, null)},
        ${score(E2, 812, ASHA, 30)}, ${score(E2, 812, BELA, 35)}, ${score(E2, 812, CHIRAG, null)}, ${score(E2, 812, DEV, 5)},
        ${score(E3, 813, ASHA, 0)}, ${score(E3, 813, BELA, 0)};
      insert into exam_publications (school_id, exam_id, class_id, version, scheme_version, scheme, published_by) values ${publish(E1)};
      set session_replication_role = origin;
    `);
  });

  it('one published exam compares nothing', async () => {
    expect(await ask(principal)).toMatchObject({ examsOn: true, learning: null });
  });

  it('counts only children with both, each against their own first; an absence and an unpublished exam count for nothing', async () => {
    await db.pg.exec(`set session_replication_role = replica; insert into exam_publications (school_id, exam_id, class_id, version, scheme_version, scheme, published_by) values ${publish(E2)}; set session_replication_role = origin;`);
    const g = await ask(principal);
    // Asha 40 -> 60 and Bela 60 -> 70. Chirag was absent the second time, Dev the first: neither is in either average.
    expect(g).toMatchObject({ learning: { results: 2, children: 2, first: 50, latest: 65 } });
    for (const words of [text(g), text(g, 'hi')]) for (const name of ['Asha', 'Bela', 'Chirag', '5-A']) expect(words).not.toContain(name);
    expect(text(g)).toContain('Up 15 points');
    expect(text(g)).toContain('not why');
  });
});
