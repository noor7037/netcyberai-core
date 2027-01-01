import { describe, expect, it } from 'vitest';
import { examName, fillExam, MAX_PAPERS, paperDays, paperKey, type FillInput } from '@/lib/exams/fill';

// "Make an exam" in one go (C691): the rule that fills in the papers.
const WEEK = [1, 2, 3, 4, 5, 6];
const base: FillInput = {
  classes: [{ classId: 'a', name: '5-A' }, { classId: 'b', name: '5-B' }, { classId: 'c', name: '6-A' }],
  subjects: [{ subjectId: 'en', name: 'English' }, { subjectId: 'hi', name: 'Hindi' }, { subjectId: 'ma', name: 'Mathematics' }],
  taught: [{ classId: 'a', subjectId: 'ma' }, { classId: 'a', subjectId: 'en' }, { classId: 'a', subjectId: 'hi' }, { classId: 'b', subjectId: 'ma' }],
  removed: new Set(),
  firstDay: '2027-01-02', // a Saturday
  weekdays: WEEK,
  holidays: ['2027-01-04'],
};

describe('the days papers fall on', () => {
  it('leaves out Sundays, holidays and days the school does not work', () => {
    expect(paperDays('2027-01-02', 3, WEEK, ['2027-01-04'])).toEqual(['2027-01-02', '2027-01-05', '2027-01-06']);
    expect(paperDays('2027-01-02', 2, [1, 2, 3, 4, 5], [])).toEqual(['2027-01-04', '2027-01-05']);
  });
  it('never a Sunday, even for a school that marks it as worked', () => {
    expect(paperDays('2027-01-03', 1, [0, ...WEEK], [])).toEqual(['2027-01-04']);
  });
  it('gives nothing without a first day or a day to work', () => {
    expect(paperDays('', 3, WEEK, [])).toEqual([]);
    expect(paperDays('2027-01-02', 1, [], [])).toEqual([]);
  });
});

describe('filling in the papers', () => {
  it('takes each class’s taught subjects, one a day, and names the classes with none', () => {
    const out = fillExam(base);
    expect(out.papers).toEqual([
      { classId: 'a', subjectId: 'en', date: '2027-01-02' },
      { classId: 'a', subjectId: 'hi', date: '2027-01-05' },
      { classId: 'a', subjectId: 'ma', date: '2027-01-06' },
      { classId: 'b', subjectId: 'ma', date: '2027-01-02' },
    ]);
    expect(out.without).toEqual(['6-A']);
    expect(out.classes.map((c) => c.name)).toEqual(['5-A', '5-B']);
  });
  it('a subject taken out has no paper and leaves no gap in the days', () => {
    const out = fillExam({ ...base, removed: new Set([paperKey('a', 'hi')]) });
    expect(out.papers.filter((p) => p.classId === 'a').map((p) => p.date)).toEqual(['2027-01-02', '2027-01-05']);
    expect(out.classes[0].subjects.map((s) => [s.subjectId, s.on])).toEqual([['en', true], ['hi', false], ['ma', true]]);
  });
  it('shows the chips before a first day is chosen, with no paper yet', () => {
    const out = fillExam({ ...base, firstDay: '' });
    expect(out.classes[0].subjects.every((s) => s.on && s.date === null)).toBe(true);
    expect(out.papers).toEqual([]);
  });
  it('drops none past the route’s limit: every paper is returned for the screen to split', () => {
    const classes = Array.from({ length: 30 }, (_, i) => ({ classId: `c${i}`, name: `C${i}` }));
    const subjects = Array.from({ length: 5 }, (_, i) => ({ subjectId: `s${i}`, name: `S${i}` }));
    const taught = classes.flatMap((c) => subjects.map((s) => ({ classId: c.classId, subjectId: s.subjectId })));
    const { papers } = fillExam({ ...base, classes, subjects, taught });
    expect(papers).toHaveLength(150);
    expect(papers.length).toBeGreaterThan(MAX_PAPERS);
    expect([...papers.slice(0, MAX_PAPERS), ...papers.slice(MAX_PAPERS)]).toHaveLength(150);
  });
});

describe('the exam’s name', () => {
  it('is the type, numbered when the session already has one', () => {
    expect(examName('Unit test', [])).toBe('Unit test');
    expect(examName('Unit test', ['unit test', 'Unit test 2'])).toBe('Unit test 3');
  });
});
