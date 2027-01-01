import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OfficeDashboardView, type OfficeDashboardData } from '@/components/dashboards/OfficeDashboardView';
import { officeDashboardFixture } from '@/demo-fixture/visual-foundation';
import { loadFacts } from '@/lib/insights';
import { dashboardModel } from '@/lib/insights/dashboard';
import { loadOfficeInsights } from '@/lib/insights/office';
import { tabCharts, tabTiles } from '@/lib/insights/office-model';
import { DASHBOARD_TABS, previousRange, type DashboardTab } from '@/lib/insights/range';
import { en } from '@/lib/i18n/messages/en';
import { A, TARA, TARUN, TINA, TODAY, asWho, day, ents, principal, startSchool, type Db, type Who } from './seed';

// The dashboard's tabs and the new insights, on the whole schema (C578 school b): each tab's insights are read
// in the reader's own session without a failure, from the school's own rows; the screen puts every tile and
// chart in exactly one tab. Every name and number is made up.

let db: Db;
const range = { from: day(29), to: TODAY };
const previous = previousRange(range);
const insights = (w: Who, tab: DashboardTab, off: readonly string[] = []) => asWho(db, w, (c) => loadOfficeInsights(c, { schoolId: A, role: w.role as never, today: TODAY, range, previous, tab, entitlements: ents(off) }));

describe('the new insights on the whole schema', () => {
  beforeAll(async () => {
    db = await startSchool();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  }, 180_000);
  afterAll(async () => db?.stop());

  it('every tab is read as the principal without one failing; the top row’s homework is read on each', async () => {
    for (const tab of DASHBOARD_TABS) {
      const got = await insights(principal, tab);
      expect(got.failed, tab).toBe(0);
      expect(got.homework, tab).toBeDefined();
    }
  });

  it('homework: the marks done and checked are the dashboard’s own, by subject and by teacher, by name', async () => {
    const got = await insights(principal, 'learning');
    const facts = (await asWho(db, principal, (c) => loadFacts(c, { schoolId: A, userId: principal.user, role: 'principal' }, ents(), { range }))).facts;
    const notDone = facts.find((f) => f.id === 'homework.not_done')!.value;
    expect(got.homework!.school.checked - got.homework!.school.done).toBe(notDone);
    expect(got.homework!.school.rate).toBe(Math.round((got.homework!.school.done / got.homework!.school.checked) * 1000) / 10);
    expect(got.homework!.bySubject.map((s) => s.name)).toEqual(['Mathematics']);
    expect(got.homework!.byTeacher.map((s) => s.name)).toEqual([...got.homework!.byTeacher.map((s) => s.name)].sort());
    expect(got.homeworkBefore).toBeDefined();
    // The same marks, for the days before (all of the seed's homework is later than that): nothing to compare with.
    expect(got.homeworkBefore!.rate).toBeNull();
  });

  it('learning: attendance by weekday and class, the syllabus against the session, and no exam panel without published marks', async () => {
    const got = await insights(principal, 'learning');
    expect(got.weekdays!.weekdays.length).toBeGreaterThan(0);
    expect(got.weekdays!.classes.map((c) => c.label)).toContain('5-A');
    expect(got.pace!.elapsedPercent).toBe(50); // the current session runs 100 days back to 100 days ahead
    expect(got.pace!.classes.length).toBeGreaterThan(0);
    expect(got.exams).toEqual([]);
  });

  it('money: due in the next 30 days, collection by month, overdue by age; from the fee summary’s own rule', async () => {
    const got = (await insights(principal, 'money')).fees!;
    // 3,000 not yet due (next week) and the 3,000 left of 4,000 due today.
    expect(got.dueNext30).toEqual({ minor: 600000, count: 2 });
    expect(got.months).toHaveLength(6);
    expect(got.months[5].key).toBe(TODAY.slice(0, 7));
    expect(got.overdueByAge.map((a) => a.bucket)).toEqual(['0-30', '31-60', '61-90', '90+']);
    // 1,000 unpaid since yesterday and 1,500 left of 2,000: the dashboard's overdue, all in the first band.
    expect(got.overdueByAge[0]).toEqual({ bucket: '0-30', minor: 250000, count: 2 });
    expect(got.overdueByAge.slice(1).every((a) => a.minor === 0 && a.count === 0)).toBe(true);
    const facts = (await asWho(db, principal, (c) => loadFacts(c, { schoolId: A, userId: principal.user, role: 'principal' }, ents(), { range }))).facts;
    expect(got.overdueByAge.reduce((n, a) => n + a.minor, 0)).toBe(facts.find((f) => f.id === 'fees.overdue')!.value);
  });

  it('parents: messages by the class of the child, and the Daily Pulse sent and answered', async () => {
    const got = (await insights(principal, 'parents')).reach!;
    expect(got.length).toBeGreaterThan(0);
    for (const r of got) {
      expect(r.delivered).toBeLessThanOrEqual(r.messages);
      expect(r.read).toBeLessThanOrEqual(r.delivered);
    }
    expect(got.some((r) => r.pulses > 0)).toBe(true);
  });

  it('staff: periods a week from the timetable and the covers taken in the days, by name', async () => {
    const got = (await insights(principal, 'staff')).teacherLoad!;
    const by = new Map(got.map((r) => [r.teacher_id, r]));
    expect(by.get(TARUN)).toMatchObject({ periods: 4, covers: 0 });
    expect(by.get(TARA)).toMatchObject({ periods: 2, covers: 1 });
    expect(by.get(TINA)).toMatchObject({ periods: 0, covers: 2 });
    expect(got.map((r) => r.name)).toEqual([...got.map((r) => r.name)].sort());
  });

  it('today: children slipping is read (nobody has four weeks of falling marks in this school)', async () => {
    const got = (await insights(principal, 'today')).slipping!;
    expect(got).toMatchObject({ total: 0, listed: [] });
  });

  it('a module the school has off is not read, and a role that is not the office reads nothing', async () => {
    const off = await insights(principal, 'money', ['fees']);
    expect(off.fees).toBeUndefined();
    expect((await insights(principal, 'learning', ['homework'])).homework).toBeUndefined();
    const teacher = await insights({ role: 'teacher', user: TARA }, 'staff');
    expect(teacher).toEqual({ failed: 0 });
  });
});

describe('the tabs of the screen', () => {
  const data = (tab: DashboardTab, more: Partial<OfficeDashboardData> = {}): OfficeDashboardData => ({ ...officeDashboardFixture, rangeId: 'custom', range: { from: '2026-09-10', to: '2026-09-25' }, tab, today: '2026-09-25', problem: null, previous: { from: '2026-08-25', to: '2026-09-09' }, ...more });
  const html = (tab: DashboardTab, more: Partial<OfficeDashboardData> = {}, lang: 'en' | 'hi' = 'en') => renderToStaticMarkup(h(OfficeDashboardView, { data: data(tab, more), lang, now: new Date('2026-09-25T05:00:00Z') }));

  it('every tile and every chart is on exactly one tab: nothing is dropped, nothing is doubled', () => {
    const model = dashboardModel(officeDashboardFixture.facts);
    const tiles = DASHBOARD_TABS.flatMap((tab) => tabTiles(model, tab)?.tiles.map((f) => f.id) ?? []);
    expect(tiles.sort()).toEqual(model.groups.flatMap((g) => g.tiles.map((f) => f.id)).sort());
    const charts = DASHBOARD_TABS.flatMap((tab) => tabCharts(model, tab).map((c) => c.id));
    expect(charts.sort()).toEqual(model.charts.map((c) => c.id).sort());
    // And on the page: each tile is drawn on its own tab only.
    for (const f of model.groups.flatMap((g) => g.tiles)) expect(DASHBOARD_TABS.filter((tab) => html(tab).includes(`data-fact="${f.id}"`)).length, f.id).toBe(1);
  });

  it('the page keeps the days in each tab’s link, has the numbers that matter most on top, and carries a custom range into the CSV', () => {
    const page = html('money');
    expect(page).toContain('data-dashboard-tab="money"');
    for (const tab of DASHBOARD_TABS) expect(page).toContain(`href="/app/my-day?from=2026-09-10&amp;to=2026-09-25${tab === 'today' ? '' : `&amp;tab=${tab}`}#numbers"`);
    expect(page).toContain('href="/api/app/dashboard/export?from=2026-09-10&amp;to=2026-09-25"');
    expect(page).toContain('aria-current="page"');
    expect((page.match(/data-measure="/g) ?? []).length).toBe(3); // no homework or syllabus figure was given: neither is drawn, and not as a zero
    for (const m of ['attendance.present_rate', 'fees.collected', 'fees.overdue']) expect(page, m).toContain(`data-measure="${m}"`);
    expect(page).not.toContain('data-measure="homework.done"');
    expect(page).toContain('data-custom-range');
    expect(page).toContain('name="from"');
    expect(page).toContain('max="2026-09-25"');
    expect(page).toContain(en['c578b.range.compared'].replace('{period}', '25 Aug to 9 Sept'.replace('Sept', 'Sep')));
  });

  it('a range that could not be used is said, and the form is open', () => {
    const page = html('today', { rangeId: '7d', problem: 'future' });
    expect(page).toContain(en['c578b.range.problem.future']);
    expect(page).toMatch(/<details[^>]*data-custom-range[^>]* open=""/);
  });

  it('each number about days says its change against the days before, where it can be counted in both', () => {
    const was = officeDashboardFixture.facts.filter((f) => f.id === 'fees.collected').map((f) => ({ ...f, value: 92_250_00 }));
    const page = html('money', { before: was });
    expect(page).toContain('data-change="up"');
    expect(page).toContain('Up 100% on 25 Aug to 9 Sep');
    expect(html('money', { before: [] })).not.toContain('data-change=');
    expect(html('money')).not.toContain('data-change=');
  });

  it('the insights of a tab are drawn from what was read; an empty one says no data yet, and a missing one is not drawn', () => {
    const empty = html('staff', { insights: { teacherLoad: [], failed: 0 } });
    expect(empty).toContain('data-insight="teacher-load"');
    expect(empty).toContain('data-insight-none');
    expect(html('staff', { insights: { failed: 0 } })).not.toContain('data-insight="teacher-load"');
    const filled = html('staff', { insights: { teacherLoad: [{ teacher_id: 't', name: 'Made Up Teacher', periods: 30, covers: 2 }], failed: 0 } });
    expect(filled).toContain('Made Up Teacher');
    expect(filled).toContain('data-why-insight="c578b.rule.load"');
    const slip = html('today', { insights: { slipping: { total: 12, seen: 40, listed: [{ studentId: 'stu-1', name: 'Made Up Child', className: '5-A', rates: [100, 90, 80, 70], drop: 30 }], }, failed: 0 } });
    expect(slip).toContain('href="/app/students/stu-1"');
    expect(slip).toContain('100% → 90% → 80% → 70%');
    expect(slip).toContain('12 children');
    expect(html('today', { insights: { slipping: { total: 0, seen: 0, listed: [] }, failed: 0 } })).toContain('No data yet');
    expect(html('today')).toContain('data-what-changed');
  });

  it('the exam panel is hidden without marks; fee and syllabus panels say what they are, and with no session dates, that there is no basis', () => {
    expect(html('learning', { insights: { exams: [], failed: 0 } })).not.toContain('data-insight="exams"');
    const pace = html('learning', { insights: { pace: { elapsedPercent: null, classes: [{ classId: 'c', label: '5-A', planned: 20, taught: 5, expected: null, trend: null }] }, failed: 0 } });
    expect(pace).toContain(en['c578b.pace.noBasis']);
    expect(pace).toContain('5 of 20 taught');
    expect(pace).not.toContain(' · should be');
  });

  it('in Hindi no English word of the new parts is left', () => {
    const page = html('today', { insights: { slipping: { total: 0, seen: 5, listed: [] }, failed: 0 } }, 'hi');
    for (const english of ['What changed', 'Children slipping', 'Custom', 'Open items', 'Compared with', 'Show these days']) expect(page, english).not.toContain(english);
    expect(page).toContain('क्या बदला');
  });
});
