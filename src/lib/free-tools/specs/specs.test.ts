import { describe, expect, it } from 'vitest';
import { MARKS_EXAMPLE, TOOL_EXAMPLES } from '@/demo-fixture/free-tool-examples';
import { decodeShare, encodeShare, shareableValues, type Values } from '../engine';
import { analyseMarks, gradeFor, parseGrades, renameSubject, type MarksInput } from '../marks';
import { csvCell, money, reportToCsv, type ReportSection } from '../report';
import { jpegPagesToPdf } from '../../pdf/jpeg-pdf';
import { attendanceRecovery } from './attendance-recovery';
import { CBSE_REFERENCE } from './capacity';
import { splitInstalments } from './fee-planner';
import { findToolSpec, toolSpecs } from './index';
import { parseDay, parsePeriods } from './timetable';

const stat = (sections: ReportSection[], label: string) => {
  for (const s of sections) if (s.kind === 'stats') for (const it of s.items) if (it.label === label) return it.value;
  throw new Error(`no stat ${label}`);
};

describe('every tool spec', () => {
  for (const spec of toolSpecs) {
    it(`${spec.slug}: example computes cleanly in English and Hinglish`, () => {
      const ex = TOOL_EXAMPLES[spec.slug];
      expect(ex, 'example exists').toBeDefined();
      for (const lang of ['en', 'hi'] as const) {
        const r = spec.compute(ex, lang);
        expect(r.errors, `${spec.slug} ${lang}`).toEqual([]);
        expect(r.report.title.length).toBeGreaterThan(5);
        expect(r.report.assumptions.length).toBeGreaterThan(0);
        expect(r.report.disclaimer.length).toBeGreaterThan(20);
      }
    });
    it(`${spec.slug}: blank defaults ask for input instead of computing`, () => {
      expect(spec.compute(spec.defaults, 'en').errors.length).toBeGreaterThan(0);
    });
  }
});

describe('fee planner', () => {
  it('splits instalments into whole rupees that add up exactly', () => {
    expect(splitInstalments(43000, 3)).toEqual([14333, 14333, 14334]);
    expect(splitInstalments(43000, 3).reduce((a, b) => a + b, 0)).toBe(43000);
  });
  it('forecasts collection and shortfall from the example', () => {
    const r = findToolSpec('school-fee-planner')!.compute(TOOL_EXAMPLES['school-fee-planner'], 'en');
    // gross 48,000 x 620 = 2,97,60,000; discounts 4,800 x 64 + 12,000 x 22 = 5,71,200
    expect(stat(r.report.sections, 'Net fee billable this year')).toBe(money(29188800));
    // 5,000 x 620 down payments + 92 of every 100 instalment rupees
    expect(stat(r.report.sections, 'Expected collection')).toBe(money(3100000 + 26088800 * 0.92));
    expect(stat(r.report.sections, 'Instalment for a full-fee student')).toBe(money(10750));
  });
  it('refuses on-time plus late above 100', () => {
    const r = findToolSpec('school-fee-planner')!.compute({ ...TOOL_EXAMPLES['school-fee-planner'], onTime: '90', late: '20' }, 'en');
    expect(r.errors.join(' ')).toContain('100 percent');
  });
  it('a family’s link carries the fee and the dates, never the school’s own numbers', () => {
    const spec = findToolSpec('school-fee-planner')!;
    const ex = TOOL_EXAMPLES['school-fee-planner'];
    expect(Object.keys(shareableValues(spec, ex)).sort()).toEqual(['annualFee', 'downPayment', 'dueDay', 'lateFee', 'plan', 'startMonth']);
    // A link made before this rule still holds the other numbers in its address: they are dropped on opening.
    const old = btoa(JSON.stringify({ ...ex, students: '620' })).replace(/=+$/, '');
    expect(decodeShare(spec, old)!.students).toBe('');
    const card = spec.parentCard!.compute(decodeShare(spec, encodeShare(spec, ex))!, 'en');
    expect(card.errors).toEqual([]);
    expect(stat(card.report.sections, 'Annual fee')).toBe(money(48000));
    expect(stat(card.report.sections, 'Each instalment')).toBe(money(10750));
    expect(JSON.stringify(card.report)).not.toMatch(/620|shortfall|collection|sibling/i);
  });
});

describe('attendance recovery', () => {
  it('finds the days that must be attended and the most that can be missed', () => {
    // 98 + 34 + 64 = 196 days; 75 of every 100 is 147, so 49 more presents
    expect(attendanceRecovery(98, 34, 64, 75)).toMatchObject({ mustAttend: 49, maxMisses: 15 });
  });
  it('is exact on the boundary and reports unreachable targets', () => {
    expect(attendanceRecovery(150, 50, 0, 75)).toMatchObject({ mustAttend: 0, maxMisses: 0 });
    expect(attendanceRecovery(40, 60, 20, 75).mustAttend).toBeNull();
  });
  it('never offers a run of days longer than the days left', () => {
    const run = (remaining: string) => findToolSpec('attendance-recovery-planner')!.compute({ present: '60', absent: '40', remaining, target: '75', planned: '0' }, 'en');
    // 60 of 100 needs 60 more days in a row: possible with 70 left, not with 20.
    expect(stat(run('70').report.sections, 'Days in a row to be back on target')).toBe('60');
    expect(stat(run('20').report.sections, 'Days to attend of those left')).toBe('Not reachable');
    expect(JSON.stringify(run('20').report)).not.toContain('Days in a row');
  });
});

describe('capacity planner', () => {
  it('uses area or section size, whichever is tighter', () => {
    const r = findToolSpec('school-capacity-planner')!.compute(TOOL_EXAMPLES['school-capacity-planner'], 'en');
    // 480 sq ft x 0.85 / 10.76 = 37.9, so 37 seats (below the 40 limit)
    expect(stat(r.report.sections, 'Safe seats per classroom')).toBe('37');
    expect(stat(r.report.sections, 'Maximum capacity')).toBe('888');
    expect(stat(r.report.sections, 'Sections required')).toBe('24');
    // 24 sections x 48 periods / 30 = 38.4, so 39 teachers
    expect(stat(r.report.sections, 'Teachers required (teaching load)')).toBe('39');
  });
  it('gives the same seats in square metres, with no false warning at the norm', () => {
    const run = (over: Values) => findToolSpec('school-capacity-planner')!.compute({ ...TOOL_EXAMPLES['school-capacity-planner'], ...over }, 'en');
    expect(JSON.stringify(run({}).report)).not.toContain('below the 1 sq m');
    expect(stat(run({ unit: 'sqm', roomArea: '44.59', perStudent: '' }).report.sections, 'Safe seats per classroom')).toBe('37');
    expect(JSON.stringify(run({ perStudent: '9' }).report)).toContain('below the 1 sq m');
  });
  it('asks again instead of answering from a mixed-up unit or a room with no seat', () => {
    const run = (over: Values) => findToolSpec('school-capacity-planner')!.compute({ ...TOOL_EXAMPLES['school-capacity-planner'], ...over }, 'en');
    expect(run({ unit: 'sqm', roomArea: '44', perStudent: '10.76' }).errors.join(' ')).toContain('square feet');
    expect(run({ roomArea: '5' }).errors.join(' ')).toContain('no seat');
  });
  it('plans the admission season only when there are enquiries, and never past the open seats', () => {
    const run = (over: Values) => findToolSpec('school-capacity-planner')!.compute({ ...TOOL_EXAMPLES['school-capacity-planner'], ...over }, 'en');
    // 888 safe seats less 640 enrolled; 30 of every 100 of 540 is 162
    expect(stat(run({}).report.sections, 'Seats open for new students')).toBe('248');
    expect(stat(run({}).report.sections, 'Admissions you can expect')).toBe('162');
    expect(stat(run({}).report.sections, 'Fee income from them, first year')).toBe(money(162 * 53000));
    expect(stat(run({ enquiries: '2000' }).report.sections, 'Admissions you can expect')).toBe('248');
    expect(JSON.stringify(run({ enquiries: '' }).report)).not.toContain('admission season');
    expect(run({ join: '' }).errors.join()).toContain('Enquiries that take admission');
  });
  it('keeps the reference norms as cited', () => {
    expect(CBSE_REFERENCE).toEqual({ classroomSqft: 500, sectionSize: 40, sqmPerStudent: 1 });
  });
});

describe('timetable checker', () => {
  const spec = findToolSpec('timetable-clash-checker')!;
  const ex = TOOL_EXAMPLES['timetable-clash-checker'];
  const r = spec.compute(ex, 'en');
  const table = (x: ReturnType<typeof spec.compute>, heading: string) => {
    const s = x.report.sections.find((y) => y.kind === 'table' && y.heading.startsWith(heading));
    return s && s.kind === 'table' ? s : null;
  };
  it('finds the teacher clash, the unavailability break and short subjects', () => {
    expect(stat(r.report.sections, 'Teacher clashes')).toBe('1');
    expect(stat(r.report.sections, 'Unavailability breaks')).toBe('1');
    expect(stat(r.report.sections, 'Subjects short of required periods')).toBe('1');
  });
  it('suggests only free, available teachers, for one or for several away', () => {
    const subs = table(r, 'Who can cover')!;
    expect(subs.rows).toHaveLength(3);
    expect(JSON.stringify(subs.rows)).not.toContain('Anita');
    const two = table(spec.compute({ ...ex, absent: 'Anita Verma, Neha Joshi' }, 'en'), 'Who can cover')!;
    expect(two.rows).toHaveLength(6);
    for (const row of two.rows) expect(row[3]).not.toMatch(/Anita|Neha/);
  });
  it('holds each week to the school’s own limit, and never offers a teacher who is over it', () => {
    const load = table(spec.compute({ ...ex, maxPeriods: '14' }, 'en'), 'Teacher workload')!;
    const over = load.rows.filter((x) => x.at(-1) === 'Over your limit').map((x) => x[0]);
    expect(over.length).toBeGreaterThan(0);
    expect(load.rows.every((x) => (Number(x[1]) > 14) === (x.at(-1) === 'Over your limit'))).toBe(true);
    const subs = table(spec.compute({ ...ex, maxPeriods: '14' }, 'en'), 'Who can cover')!;
    for (const t of over) expect(JSON.stringify(subs.rows.map((x) => x[3]))).not.toContain(t);
  });
  it('adds the other work to the hours only when it is given', () => {
    expect(table(r, 'Teacher workload')!.columns).not.toContain('Hours a week');
    const t = table(spec.compute({ ...ex, duties: [{ teacher: 'imran sheikh', hours: '10' }] }, 'en'), 'Teacher workload')!;
    // 3 periods of 40 minutes and 10 hours
    expect(t.rows.find((x) => x[0] === 'Imran Sheikh')![4]).toBe('12');
  });
  it('parses days and period ranges', () => {
    expect(parseDay('Tuesday', 6)).toBe(1);
    expect(parseDay('7', 6)).toBeNull();
    expect([...parsePeriods('1-3, 6', 8)]).toEqual([1, 2, 3, 6]);
    expect(parsePeriods('all', 4).size).toBe(4);
  });
});

describe('leakage and operations cost', () => {
  it('fee leakage adds its three sources', () => {
    const r = findToolSpec('fee-leakage-calculator')!.compute({ students: '100', fee: '10000', overdue: '10', online: '50', failed: '10', cash: '10', reminder: '50', retry: '0', months: '5' }, 'en');
    // overdue 1,00,000; of the 9,00,000 that is paid, failed 45,000 + cash 45,000
    expect(stat(r.report.sections, 'Annual fee leakage')).toBe(money(190000));
    expect(stat(r.report.sections, 'Expected recovery')).toBe(money(95000));
  });
  it('leakage can never pass the fee that was billed', () => {
    const r = findToolSpec('fee-leakage-calculator')!.compute({ students: '100', fee: '10000', overdue: '100', online: '50', failed: '100', cash: '100', reminder: '0', retry: '0', months: '5' }, 'en');
    expect(stat(r.report.sections, 'Annual fee leakage')).toBe(money(1000000));
  });
  it('operations break-even fee accounts for collection', () => {
    const r = findToolSpec('school-operations-cost-calculator')!.compute({ payroll: '100000', students: '100', fee: '15000', collection: '80', margin: '0' }, 'en');
    // 12,00,000 a year / (100 x 0.8)
    expect(stat(r.report.sections, 'Break-even annual fee')).toBe(money(15000));
  });
  it('works the salary bill out from the staff list, with the school’s own share and a bonus month', () => {
    const run = (over: Values) => findToolSpec('school-operations-cost-calculator')!.compute({ payroll: '1', students: '40', fee: '15000', staff: [{ role: 'T', teaching: 'Y', people: '2', pay: '12000', extra: '10' }], ...over }, 'en');
    expect(stat(run({}).report.sections, 'Annual budget')).toBe(money(2 * 12000 * 1.1 * 12));
    expect(stat(run({ months: '13' }).report.sections, 'Annual budget')).toBe(money(2 * 12000 * 1.1 * 13));
    expect(JSON.stringify(run({}).report)).toContain('20 students to a teacher');
    expect(JSON.stringify(run({ raise: '10' }).report)).toContain(money(2 * 12000 * 1.1 * 12 * 0.1));
    expect(run({ staff: [{ role: 'T', teaching: 'Y', people: '', pay: '12000', extra: '' }] }).errors.join()).toContain('Staff line 1');
  });
});

describe('share links never carry personal data', () => {
  const spec = findToolSpec('timetable-clash-checker')!;
  const ex = TOOL_EXAMPLES['timetable-clash-checker'];
  it('replaces names with stable stand-ins and drops free text', () => {
    const s = shareableValues(spec, ex);
    const text = JSON.stringify(s);
    expect(text).not.toContain('Anita');
    expect(text).not.toContain('Farah');
    expect(s.absent).toBeUndefined();
    // Farah is the same stand-in in the timetable and the unavailability list.
    const entries = s.entries as Values[string] as { teacher: string; day: string; period: string; subject: string }[];
    const farah = entries.find((e) => e.day === 'Mon' && e.period === '3' && e.subject === 'Science')!.teacher;
    expect((s.unavailable as { teacher: string }[])[0].teacher).toBe(farah);
  });
  it('round-trips and still finds the same clash', () => {
    const back = decodeShare(spec, encodeShare(spec, ex))!;
    const r = spec.compute(back, 'en');
    const clashes = r.report.sections.find((x) => x.kind === 'stats');
    expect(clashes && clashes.kind === 'stats' ? clashes.items[0].value : '').toBe('1');
  });
  it('rejects junk and unknown fields', () => {
    expect(decodeShare(spec, '!!!')).toBeNull();
    const crafted = btoa(JSON.stringify({ days: '6', evil: '<script>', absent: 'x' })).replace(/=+$/, '');
    const v = decodeShare(spec, crafted)!;
    expect(v.evil).toBeUndefined();
    expect(v.absent).toBe('');
  });
});

describe('marks analyzer', () => {
  const r = analyseMarks(MARKS_EXAMPLE, 'en');
  it('computes results, fails, missing marks and at-risk', () => {
    expect(r.errors).toEqual([]);
    const kabir = r.results.find((x) => x.name === 'Kabir Singh')!;
    expect(kabir.failed).toEqual(['Maths']);
    const meera = r.results.find((x) => x.name === 'Meera Pillai')!;
    expect(meera.missing).toEqual(['Social Science']);
    const rohan = r.results.find((x) => x.name === 'Rohan Das')!;
    // 199 of 400 = 49.75, down from 66
    expect(rohan.percent).toBeCloseTo(49.75, 5);
    expect(rohan.change).toBeCloseTo(-16.25, 5);
  });
  it('renaming a subject keeps every mark and never takes another subject’s name', () => {
    const input: MarksInput = { ...MARKS_EXAMPLE, subjects: [{ name: 'Maths', max: '100', pass: '33' }, { name: 'Art', max: '50', pass: '17' }], students: [{ name: 'A', roll: '1', previous: '', marks: { Maths: '71', Art: '40' } }] };
    expect(renameSubject(input, 1, 'maths ')).toBeNull();
    const next = renameSubject(input, 1, 'Maths Lab')!;
    expect(next.students[0].marks).toEqual({ Maths: '71', 'Maths Lab': '40' });
    expect(next.subjects.map((s) => s.name)).toEqual(['Maths', 'Maths Lab']);
    // Two new, still unnamed subjects: naming one leaves the other as it was.
    const two = { ...input, subjects: [...input.subjects, { name: '', max: '10', pass: '3' }, { name: '', max: '10', pass: '3' }] };
    expect(renameSubject(two, 2, 'Music')!.subjects.map((s) => s.name)).toEqual(['Maths', 'Art', 'Music', '']);
  });
  it('applies a configurable grade scale', () => {
    const bands = parseGrades('A:90, B:75, C:0')!;
    expect(gradeFor(90, bands)).toBe('A');
    expect(gradeFor(89.9, bands)).toBe('B');
    expect(parseGrades('nonsense')).toBeNull();
  });
  it('rejects marks above the maximum', () => {
    const bad = { ...MARKS_EXAMPLE, students: [{ name: 'X', roll: '1', previous: '', marks: { English: '95' } }] };
    expect(analyseMarks(bad, 'en').errors.join(' ')).toContain('English');
  });
});

describe('report output', () => {
  it('neutralises spreadsheet formulas in CSV', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-1,200')).toBe('"-1,200"');
    const r = findToolSpec('school-operations-cost-calculator')!.compute(TOOL_EXAMPLES['school-operations-cost-calculator'], 'en');
    expect(reportToCsv(r.report)).toContain('Annual budget by category');
  });
  it('writes a structurally valid PDF with correct xref offsets', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdf = jpegPagesToPdf([{ bytes: jpeg, widthPx: 2480, heightPx: 3508 }, { bytes: jpeg, widthPx: 2480, heightPx: 3508 }], { title: 'Test (1)' });
    const text = new TextDecoder('latin1').decode(pdf);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Count 2');
    const xrefAt = Number(text.match(/startxref\n(\d+)/)![1]);
    expect(text.slice(xrefAt, xrefAt + 4)).toBe('xref');
    const offsets = text.slice(xrefAt).split('\n').slice(3, 12).map((l) => Number(l.slice(0, 10)));
    offsets.forEach((o, i) => expect(text.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`));
  });
});
