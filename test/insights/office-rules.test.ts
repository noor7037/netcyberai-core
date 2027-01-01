import { describe, expect, it } from 'vitest';
import { AGE_BUCKETS, SLIP_LISTED_MAX, ageBucket, collectionRate, examBand, homeworkShares, lastMonths, slippingChildren, syllabusPace, weekdayPattern, type WeekRow } from '@/lib/insights/office-rules';
import { MAX_CUSTOM_DAYS, biggestMoves, changeOf, chooseRange, customRangeProblem, dashboardHref, daysIn, previousRange } from '@/lib/insights/range';

// The dashboard's days (presets and a calendar), the change against the days before, and the rules of the new
// insights. Pure; every name and number is made up.

const TODAY = '2026-11-26';

describe('the days the address asks for', () => {
  it('a preset is the days ending today; a custom range wins when it is real', () => {
    expect(chooseRange({}, TODAY)).toEqual({ id: 'today', range: { from: TODAY, to: TODAY }, problem: null });
    expect(chooseRange({ range: '7d' }, TODAY)).toEqual({ id: '7d', range: { from: '2026-11-20', to: TODAY }, problem: null });
    expect(chooseRange({ range: 'nonsense' }, TODAY).id).toBe('today');
    expect(chooseRange({ range: '30d', from: '2026-10-01', to: '2026-10-31' }, TODAY)).toEqual({ id: 'custom', range: { from: '2026-10-01', to: '2026-10-31' }, problem: null });
  });

  it('a custom range must be two real dates, in order, not after today, and at most 366 days; otherwise the preset is used and the problem said', () => {
    expect(customRangeProblem('2026-10-01', '2026-10-31', TODAY)).toBeNull();
    expect(customRangeProblem(TODAY, TODAY, TODAY)).toBeNull();
    expect(customRangeProblem('2026-02-30x', '2026-10-31', TODAY)).toBe('dates');
    expect(customRangeProblem('2026-10-01', null, TODAY)).toBe('dates');
    expect(customRangeProblem('2026-10-31', '2026-10-01', TODAY)).toBe('order');
    expect(customRangeProblem('2026-11-01', '2026-11-27', TODAY)).toBe('future');
    // 366 days, both ends included, is allowed; 367 is not.
    expect(daysIn({ from: '2025-11-26', to: TODAY })).toBe(366);
    expect(MAX_CUSTOM_DAYS).toBe(366);
    expect(customRangeProblem('2025-11-26', TODAY, TODAY)).toBeNull();
    expect(customRangeProblem('2025-11-25', TODAY, TODAY)).toBe('long');
    const bad = chooseRange({ range: '30d', from: '2026-11-01', to: '2026-12-31' }, TODAY);
    expect([bad.id, bad.problem, bad.range]).toEqual(['30d', 'future', { from: '2026-10-28', to: TODAY }]);
    expect(chooseRange({ from: '2026-11-01' }, TODAY).problem).toBe('dates');
  });

  it('the days before are the same number of days, ending the day before the range starts', () => {
    expect(previousRange({ from: '2026-11-20', to: '2026-11-26' })).toEqual({ from: '2026-11-13', to: '2026-11-19' });
    expect(previousRange({ from: TODAY, to: TODAY })).toEqual({ from: '2026-11-25', to: '2026-11-25' });
    expect(previousRange({ from: '2026-03-01', to: '2026-03-31' })).toEqual({ from: '2026-01-29', to: '2026-02-28' });
    expect(daysIn(previousRange({ from: '2026-01-01', to: '2026-12-31' }))).toBe(365);
  });

  it('the address of a tab keeps the days; the default tab is left out', () => {
    expect(dashboardHref({ rangeId: '7d', range: { from: '2026-11-20', to: TODAY } })).toBe('/app/my-day?range=7d#numbers');
    expect(dashboardHref({ rangeId: '7d', range: { from: '2026-11-20', to: TODAY }, tab: 'money' })).toBe('/app/my-day?range=7d&tab=money#numbers');
    expect(dashboardHref({ rangeId: 'custom', range: { from: '2026-10-01', to: '2026-10-31' }, tab: 'staff' })).toBe('/app/my-day?from=2026-10-01&to=2026-10-31&tab=staff#numbers');
  });
});

describe('the change against the days before', () => {
  it('a count or an amount moves in per cent of what it was; a rate in points; nothing is said where it cannot be', () => {
    expect(changeOf(120, 100, 'count')).toMatchObject({ direction: 'up', amount: 20, kind: 'percent' });
    expect(changeOf(75, 100, 'inr_paise')).toMatchObject({ direction: 'down', amount: 25 });
    expect(changeOf(100, 100, 'count')).toMatchObject({ direction: 'same', amount: 0 });
    expect(changeOf(91.5, 94, 'percent')).toMatchObject({ direction: 'down', amount: 2.5, kind: 'points' });
    expect(changeOf(94, 94, 'percent')?.direction).toBe('same');
    expect(changeOf(5, 0, 'count')).toBeNull(); // nothing counted before: no per cent
    expect(changeOf(null, 10, 'count')).toBeNull();
    expect(changeOf(10, null, 'percent')).toBeNull();
  });

  it('the biggest rises and falls, the largest first, small moves left out', () => {
    const { rises, falls } = biggestMoves([
      { id: 'a', unit: 'count', now: 150, before: 100 },
      { id: 'b', unit: 'count', now: 130, before: 100 },
      { id: 'c', unit: 'inr_paise', now: 50, before: 100 },
      { id: 'd', unit: 'count', now: 102, before: 100 }, // 2%: not a move
      { id: 'e', unit: 'percent', now: 90, before: 93 }, // 3 points: a move
      { id: 'f', unit: 'percent', now: 93, before: 92 }, // 1 point: not
      { id: 'g', unit: 'count', now: 3, before: 0 }, // no basis
    ]);
    expect(rises.map((m) => m.id)).toEqual(['a', 'b']);
    expect(falls.map((m) => m.id)).toEqual(['c', 'e']);
  });
});

const wk = (student: string, name: string, w: number, present: number, counted: number): WeekRow => ({ student_id: student, name, class_name: '5', class_section: 'A', wk: w, present, counted });
describe('children slipping', () => {
  it('a child is listed when the share in school is lower in each of the last three weeks, from four windows each with at least 2 marked days', () => {
    const rows = [
      // Asha: 100, 90, 80, 60 (oldest to newest): slipping.
      wk('a', 'Asha', 3, 5, 5), wk('a', 'Asha', 2, 9, 10), wk('a', 'Asha', 1, 4, 5), wk('a', 'Asha', 0, 3, 5),
      // Bela: 100, 80, 90, 70: not each week.
      wk('b', 'Bela', 3, 5, 5), wk('b', 'Bela', 2, 4, 5), wk('b', 'Bela', 1, 9, 10), wk('b', 'Bela', 0, 7, 10),
      // Chirag: steady.
      wk('c', 'Chirag', 3, 5, 5), wk('c', 'Chirag', 2, 5, 5), wk('c', 'Chirag', 1, 5, 5), wk('c', 'Chirag', 0, 5, 5),
      // Dev: falls but the oldest window has one marked day only: not counted.
      wk('d', 'Dev', 3, 1, 1), wk('d', 'Dev', 2, 4, 5), wk('d', 'Dev', 1, 3, 5), wk('d', 'Dev', 0, 2, 5),
      // Esha: only three windows.
      wk('e', 'Esha', 2, 5, 5), wk('e', 'Esha', 1, 4, 5), wk('e', 'Esha', 0, 3, 5),
    ];
    const got = slippingChildren(rows);
    expect(got.total).toBe(1);
    expect(got.listed.map((c) => [c.name, c.className, c.rates, c.drop])).toEqual([['Asha', '5-A', [100, 90, 80, 60], 40]]);
  });

  it('at most ten are listed, those who fell furthest, shown in class and name order; the total is all of them', () => {
    const rows: WeekRow[] = [];
    for (let i = 0; i < 14; i++) {
      const id = `s${i}`;
      const last = 4 - Math.floor(i / 3); // 4 down to 0 of 5: different drops
      rows.push(wk(id, `Child ${String(i).padStart(2, '0')}`, 3, 5, 5), wk(id, `Child ${String(i).padStart(2, '0')}`, 2, 5, 6), wk(id, `Child ${String(i).padStart(2, '0')}`, 1, 4, 6), wk(id, `Child ${String(i).padStart(2, '0')}`, 0, Math.min(last, 3), 6));
    }
    const got = slippingChildren(rows);
    expect(got.total).toBe(14);
    expect(got.listed).toHaveLength(SLIP_LISTED_MAX);
    expect(got.listed.map((c) => c.name)).toEqual([...got.listed.map((c) => c.name)].sort());
  });
});

describe('weekday pattern', () => {
  it('present or late out of every mark, by weekday, school and class; a weekday with no marks is not a column', () => {
    const rows = [
      { class_id: 'c1', class_name: '5', class_section: 'A', weekday: 1, present: 8, marked: 10 },
      { class_id: 'c1', class_name: '5', class_section: 'A', weekday: 2, present: 9, marked: 10 },
      { class_id: 'c2', class_name: '6', class_section: 'B', weekday: 1, present: 6, marked: 10 },
      { class_id: 'c2', class_name: '6', class_section: 'B', weekday: 3, present: 0, marked: 0 },
    ];
    const p = weekdayPattern(rows);
    expect(p.weekdays).toEqual([1, 2]);
    expect(p.school).toEqual([{ weekday: 1, rate: 70, marks: 20 }, { weekday: 2, rate: 90, marks: 10 }]);
    expect(p.classes.map((c) => [c.label, c.rates[1], c.rates[2]])).toEqual([['5-A', 80, 90], ['6-B', 60, null]]);
    expect(weekdayPattern([]).school).toEqual([]);
  });
});

describe('fees: age, months, collection', () => {
  it('overdue is put in bands by whole days past the date', () => {
    expect([0, 1, 30, 31, 60, 61, 90, 91, 400].map(ageBucket)).toEqual(['0-30', '0-30', '0-30', '31-60', '31-60', '61-90', '61-90', '90+', '90+']);
    expect(AGE_BUCKETS).toEqual(['0-30', '31-60', '61-90', '90+']);
  });
  it('the last six months end with this one, up to today; the rate is paid out of billed, null for nothing billed', () => {
    const months = lastMonths('2026-11-26', 6);
    expect(months.map((m) => m.key)).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
    expect(months[0]).toMatchObject({ from: '2026-06-01', to: '2026-06-30' });
    expect(months[5]).toMatchObject({ from: '2026-11-01', to: '2026-11-26' });
    expect(lastMonths('2026-02-10', 3).map((m) => m.key)).toEqual(['2025-12', '2026-01', '2026-02']);
    expect(collectionRate(75, 100)).toBe(75);
    expect(collectionRate(0, 0)).toBeNull();
  });
});

describe('syllabus pace', () => {
  const rows = [
    { class_id: 'c1', class_name: '5', class_section: 'A', planned: 20, taught: 12 },
    { class_id: 'c1', class_name: '5', class_section: 'A', planned: 10, taught: 3 },
    { class_id: 'c2', class_name: '6', class_section: 'B', planned: 10, taught: 6 },
  ];
  it('units taught against the share of the session that has passed, by class over its subjects', () => {
    const pace = syllabusPace(rows, 50);
    expect(pace.map((p) => [p.label, p.taught, p.planned, p.expected, p.trend])).toEqual([['5-A', 15, 30, 15, 'on_track'], ['6-B', 6, 10, 5, 'ahead']]);
    expect(syllabusPace([{ ...rows[0], taught: 1 }], 80)[0].trend).toBe('behind');
  });
  it('with no session dates there is no "should be": taught against planned only', () => {
    const pace = syllabusPace(rows, null);
    expect(pace.every((p) => p.expected === null && p.trend === null)).toBe(true);
    expect(pace[0]).toMatchObject({ taught: 15, planned: 30 });
  });
});

describe('homework and exams', () => {
  it('done out of the marks saved, for the school, each subject and each teacher, by name and never by share', () => {
    const rows = [
      { subject_id: 's1', subject_name: 'Maths', teacher_id: 't2', teacher_name: 'Zoya', done: 8, checked: 10 },
      { subject_id: 's2', subject_name: 'Art', teacher_id: 't1', teacher_name: 'Amit', done: 1, checked: 10 },
      { subject_id: 's1', subject_name: 'Maths', teacher_id: 't1', teacher_name: 'Amit', done: 6, checked: 10 },
      { subject_id: 's3', subject_name: 'Music', teacher_id: 't3', teacher_name: 'Beena', done: 0, checked: 0 },
    ];
    const h = homeworkShares(rows);
    expect(h.school).toMatchObject({ done: 15, checked: 30, rate: 50 });
    expect(h.bySubject.map((s) => [s.name, s.rate])).toEqual([['Art', 10], ['Maths', 70]]); // Music: nothing checked, not listed
    expect(h.byTeacher.map((s) => [s.name, s.done, s.checked])).toEqual([['Amit', 7, 20], ['Zoya', 8, 10]]);
    expect(homeworkShares([]).school.rate).toBeNull();
  });
  it('percent bands', () => {
    expect([0, 34.9, 35, 49.9, 50, 64, 65, 79.9, 80, 100].map(examBand)).toEqual(['under35', 'under35', '35to49', '35to49', '50to64', '50to64', '65to79', '65to79', '80up', '80up']);
  });
});
