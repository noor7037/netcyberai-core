import { beforeAll, describe, expect, it } from 'vitest';
import type { Sql } from '@/lib/jobs/types';
import type { ControlInsights } from '@/lib/control/insights';
import { patternDecisions } from '@/components/dashboards/ControlPatterns';
import { MIN_GROUP, attendanceBand, findUnusualDrops, lastMonths, loadLearningPatterns, maskParts, maskSmall, median, peerComparison, type ClassWeek, type DropRow, type LearningPatterns } from '@/lib/control/learning-patterns';

// The patterns on the Control dashboard (C577): the pure rules (small groups hidden, medians, bands, the unusual-drop
// rule, peer comparison, the decisions) and the loader's shape on a stand-in connection. The queries themselves run
// against the real migrations in the screenshot harness. Made-up names only.

const wk = (rate: number | null, marks = 40): ClassWeek => ({ rate, marks });
const row = (over: Partial<DropRow> & { weeks: ClassWeek[] }): DropRow => ({ classId: 'c1', schoolId: 's1', school: 'North School', className: '8-A', children: 30, ...over });

describe('small groups', () => {
  it('hides a count of 1 to 4 people, keeps 0 and 5 or more', () => {
    expect([0, 1, 4, 5, 40].map(maskSmall)).toEqual([0, null, null, 5, 40]);
    expect(MIN_GROUP).toBe(5);
  });
  it('hides every part of a spread whose total is under 5, else only the small parts', () => {
    expect(maskParts([2, 0, 1, 0])).toEqual([null, 0, null, 0]);
    expect(maskParts([30, 3, 0, 12])).toEqual([30, null, 0, 12]);
    expect(maskParts([0, 0, 0, 0])).toEqual([0, 0, 0, 0]);
  });
});

describe('median and bands', () => {
  it('takes the middle, the mean of the two middle ones, and nothing from nothing', () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });
  it('puts a child in under 50, 50 to 75, 75 to 90 or 90 and over', () => {
    expect([0, 49.9, 50, 74.9, 75, 89.9, 90, 100].map(attendanceBand)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
  it('lists the last six India months, oldest first, across a year end', () => {
    expect(lastMonths(new Date('2026-12-07T10:00:00Z'), 6)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    expect(lastMonths(new Date('2027-02-10T10:00:00Z'), 3)).toEqual(['2026-12', '2027-01', '2027-02']);
    // 20:00 UTC on the 31st is already the 1st in India.
    expect(lastMonths(new Date('2026-12-31T20:00:00Z'), 1)).toEqual(['2027-01']);
  });
});

describe('unusual drops', () => {
  const steady = [wk(85), wk(86), wk(84), wk(85), wk(86), wk(84)];
  it('flags a class 10 or more points under its own normal, with its z-score', () => {
    const [d] = findUnusualDrops([row({ weeks: [wk(70), ...steady] })]);
    expect(d).toMatchObject({ classId: 'c1', current: 70, usual: 85, drop: 15 });
    expect(d.z).toBeLessThan(-2);
  });
  it('flags a smaller fall that is far outside a very steady class, but not one inside a noisy class', () => {
    expect(findUnusualDrops([row({ weeks: [wk(79), ...steady] })])).toHaveLength(1);
    const noisy = [wk(70), wk(95), wk(80), wk(98), wk(72), wk(90)];
    expect(findUnusualDrops([row({ weeks: [wk(77), ...noisy] })])).toHaveLength(0);
  });
  it('leaves out a class with a small fall, too few marks, too short a history or fewer than 5 children', () => {
    expect(findUnusualDrops([row({ weeks: [wk(83), ...steady] })])).toHaveLength(0);
    expect(findUnusualDrops([row({ weeks: [wk(60, 19), ...steady] })])).toHaveLength(0);
    expect(findUnusualDrops([row({ weeks: [wk(60), wk(85), wk(86), ...Array.from({ length: 4 }, () => wk(null, 0))] })])).toHaveLength(0);
    expect(findUnusualDrops([row({ children: 4, weeks: [wk(60), ...steady] })])).toHaveLength(0);
  });
  it('ignores normal weeks with too few marks, and puts the biggest drop first', () => {
    const thin = [wk(50, 3), wk(85), wk(86), wk(84), wk(null, 0), wk(null, 0)];
    expect(findUnusualDrops([row({ weeks: [wk(70), ...thin] })])[0]?.usual).toBe(85);
    const out = findUnusualDrops([row({ classId: 'a', weeks: [wk(74), ...steady] }), row({ classId: 'b', weeks: [wk(60), ...steady] })]);
    expect(out.map((d) => d.classId)).toEqual(['b', 'a']);
  });
});

describe('peer comparison', () => {
  const school = (n: string, attendance: number | null, homework: number | null, feesCollected: number | null, lessons: number, teachers: number) => ({ schoolId: n, name: n, attendance, homework, feesCollected, lessons, teachers });
  it('gives no median with fewer than 3 schools holding a figure', () => {
    const rows = peerComparison([school('A', 90, 80, null, 10, 5), school('B', 70, 60, null, 4, 4)]);
    expect(rows.find((r) => r.metric === 'attendance')).toMatchObject({ median: null, best: null, weakest: null });
  });
  it('names the best and the weakest against the median, and compares lessons per teacher', () => {
    const rows = peerComparison([school('A', 95, 90, 80, 20, 10), school('B', 85, 70, 60, 30, 10), school('C', 60, 50, 40, 5, 10), school('D', null, 65, 90, 12, 0)]);
    const att = rows.find((r) => r.metric === 'attendance');
    expect(att?.median).toBe(85);
    expect([att?.best?.name, att?.weakest?.name]).toEqual(['A', 'C']);
    expect(att?.schools.find((s) => s.schoolId === 'C')?.gap).toBe(-25);
    expect(att?.schools.find((s) => s.schoolId === 'D')).toMatchObject({ value: null, gap: null });
    const les = rows.find((r) => r.metric === 'lessons');
    expect(les?.schools.find((s) => s.schoolId === 'B')?.value).toBe(3);
    expect(les?.schools.find((s) => s.schoolId === 'D')?.value).toBeNull();
    expect(les?.median).toBe(2);
  });
});

const empty = (over: Partial<LearningPatterns> = {}): LearningPatterns => ({ ...(emptyPatterns as LearningPatterns), ...over });
let emptyPatterns: LearningPatterns;
beforeAll(async () => {
  emptyPatterns = await loadLearningPatterns({ query: async () => ({ rows: [], rowCount: 0 }) } as unknown as Sql);
});

const fakeDb = (answer: (sql: string) => Record<string, unknown>[]) => {
  const seen: string[] = [];
  const db = { query: async (sql: string) => (seen.push(sql), { rows: answer(sql), rowCount: 0 }) } as unknown as Sql;
  return { db, seen };
};

describe('loadLearningPatterns on a stand-in connection', () => {
  it('says null or none, never a made-up number, when there is nothing', async () => {
    const { db } = fakeDb(() => []);
    const p = await loadLearningPatterns(db);
    expect(p.weekdays).toHaveLength(6);
    expect(p.weekdays.every((w) => w.rate === null && w.marks === 0)).toBe(true);
    expect(p.bands).toEqual({ counts: [0, 0, 0, 0], total: 0 });
    expect(p.chronic).toHaveLength(8);
    expect(p.chronic.every((c) => c.low === null)).toBe(true);
    expect(p.homeworkSet.perClassWeek).toBeNull();
    expect(p.support.ticketReplyHours).toBeNull();
    expect(p.support.complaintsOpenDays).toBeNull();
    expect(p.growth).toHaveLength(6);
    expect(p.parents.ratingsTotal).toBe(0);
  });

  it('reads only what Control may read, and only live schools', async () => {
    const { db, seen } = fakeDb(() => []);
    await loadLearningPatterns(db);
    const all = seen.join('\n');
    expect(all).not.toMatch(/\b(from|join)\s+(marks|exams|exam_publications|online_\w+|early_warning_\w+|school_health_runs|family\.\w+)\b/i);
    for (const sql of seen) expect(sql).toContain('is_test_fixture');
    expect(seen.length).toBeGreaterThan(15);
  });

  it('hides small groups and keeps the rest', async () => {
    const { db } = fakeDb((sql) => {
      if (sql.includes('as b0') && sql.includes('rate < 50')) return [{ b0: 2, b1: 12, b2: 30, b3: 40 }];
      if (sql.includes('from parent_feedback')) return [{ rating: 5, n: 3 }, { rating: 4, n: 9 }];
      if (sql.includes('from teachers t')) return [{ school_id: 's1', name: 'Tiny', total: 3, active: 2, lessons_now: 0, lessons_before: 6 }, { school_id: 's2', name: 'Big', total: 12, active: 9, lessons_now: 20, lessons_before: 22 }];
      if (sql.includes('from event_replies')) return [{ answer: 'yes', n: 2 }, { answer: 'no', n: 1 }];
      return [];
    });
    const p = await loadLearningPatterns(db);
    expect(p.bands.counts).toEqual([null, 12, 30, 40]);
    expect(p.parents.ratings).toEqual([0, 0, 0, 9, null]);
    expect(p.parents.eventYes).toBeNull();
    expect(p.teachers.schools[0]).toMatchObject({ total: null, active: null, lessonsBefore: 6 });
    expect(p.teachers.schools[1]).toMatchObject({ total: 12, active: 9 });
    expect(p.teachers.activeTotal).toBe(11);
  });
});

describe('the decisions the patterns add', () => {
  const ins = (over: Partial<ControlInsights> = {}) => ({ classes: [], schools: [], ...over }) as unknown as ControlInsights;
  const klass = (classId: string, over: Record<string, unknown> = {}) => ({ schoolId: 's1', school: 'North School', classId, className: classId, children: 30, lowAttendance: 0, attendance: 80, attendancePrev: 80, homework: 80, ...over });

  it('is empty with nothing to say', () => {
    expect(patternDecisions(empty(), ins(), 'en')).toEqual([]);
  });

  it('names an unusual-drop class that Decide today does not name already', () => {
    const drops = [1, 2, 3, 4].map((i) => ({ classId: `c${i}`, schoolId: 's1', school: 'North School', className: `C${i}`, children: 30, current: 70, usual: 85, drop: 15, z: -3, marks: 40 }));
    // c1 to c3 are the three the existing list shows (low attendance), so only c4 is added.
    const classes = [1, 2, 3].map((i) => klass(`c${i}`, { lowAttendance: 4 }));
    const out = patternDecisions(empty({ drops }), ins({ classes } as never), 'en');
    expect(out.map((d) => d.id)).toEqual(['pat-drop-c4']);
    expect(out[0]).toMatchObject({ tone: 'watch', href: '/control/schools/s1' });
  });

  it('flags a subject with low homework only with enough checks, a school far under its peers, late complaints and a school that stopped logging', () => {
    const p = empty({
      subjects: [{ key: 'maths', name: 'Maths', share: 40, checked: 100, set: 4 }, { key: 'art', name: 'Art', share: 30, checked: 5, set: 1 }, { key: 'x', name: 'Hidden', share: null, checked: 0, set: 0 }],
      support: { ...emptyPatterns.support, complaintsLate: 2 },
      teachers: { ...emptyPatterns.teachers, schools: [{ schoolId: 's9', name: 'Quiet School', total: 8, active: 1, lessonsNow: 0, lessonsBefore: 9 }, { schoolId: 's8', name: 'Busy School', total: 8, active: 8, lessonsNow: 9, lessonsBefore: 9 }] },
    });
    const schools = [90, 88, 85, 62].map((score, i) => ({ schoolId: `p${i}`, name: `School ${i}`, score }));
    const out = patternDecisions(p, ins({ schools } as never), 'en');
    expect(out.map((d) => d.id).sort()).toEqual(['pat-complaints', 'pat-hw-maths', 'pat-peer-p3', 'pat-stopped-s9'].sort());
    expect(out.find((d) => d.id === 'pat-complaints')).toMatchObject({ tone: 'fault', href: '/control/tickets' });
    expect(out.every((d) => d.title && d.why && d.href && d.action)).toBe(true);
  });

  it('does not name a school already under 60 (the health decision has it) or when there are too few schools to have a middle', () => {
    const schools = [90, 88, 85, 50].map((score, i) => ({ schoolId: `p${i}`, name: `School ${i}`, score }));
    expect(patternDecisions(empty(), ins({ schools } as never), 'en')).toEqual([]);
    expect(patternDecisions(empty(), ins({ schools: schools.slice(2) } as never), 'en')).toEqual([]);
  });
});
