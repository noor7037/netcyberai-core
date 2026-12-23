import { describe, expect, it } from 'vitest';
import { en } from '@/lib/i18n/messages/en';
import { hi } from '@/lib/i18n/messages/hi';
import { attendanceTarget, feeChange, hiring, parseInput, type AttendanceHistory, type FeeHistory, type HiringHistory, type Line, type TwinResult } from '@/lib/twin';

// Digital Twin v1 (C571): the three what-ifs are pure functions of the school's own records. Every school here is
// made up. Acceptance: each returns a range and at least three assumptions; too little history is "not enough data"
// and never a made-up figure; the principal's own figure is labelled as such.

const WINDOW = { from: '2024-04-01', to: '2026-12-05' };
const fee = (over: Partial<FeeHistory> = {}): FeeHistory => ({
  billedMinor: 100_000_00, collectedMinor: 90_000_00, years: [], currentRoll: 200, billedSession: '2025-26', window: WINDOW, ...over,
});
const years = (rates: [number, number][]) => rates.map(([openingRoll, leavers], i) => ({ label: `Y${i}`, openingRoll, leavers }));
const load = (n: number, each: number): HiringHistory['loads'] => Array.from({ length: n }, (_, i) => ({ teacherUserId: `t${i}`, periodsPerWeek: each }));
const week = (i: number, marked: number, attended: number) => ({ weekStart: `2026-0${(i % 9) + 1}-01`, marked, attended });

const lines = (r: TwinResult): Line[] => [r.basis, ...r.assumptions, ...(r.notEnoughData ? [r.notEnoughData] : [])];

describe('fee_change', () => {
  it('with no history at all: not enough data, no figure, still three assumptions', () => {
    const r = feeChange({ percent: 10 }, fee({ billedMinor: 0, billedSession: null }));
    expect(r.notEnoughData?.key).toBe('twin.nodata.noBilling');
    expect([r.low, r.high]).toEqual([null, null]);
    expect(r.assumptions.length).toBeGreaterThanOrEqual(3);
  });

  it('with one full year: not enough data, and nothing is invented', () => {
    const r = feeChange({ percent: 10 }, fee({ years: years([[100, 5]]) }));
    expect(r.notEnoughData).toEqual({ key: 'twin.nodata.feeYears', params: { have: 1, need: 2 } });
    expect([r.low, r.high]).toEqual([null, null]);
    expect(r.yourAssumption).toBeUndefined();
    expect(r.assumptions.length).toBeGreaterThanOrEqual(3);
  });

  it('a year with no roll at its start is not a full year', () => {
    const r = feeChange({ percent: 10 }, fee({ years: years([[0, 0], [100, 4]]) }));
    expect(r.notEnoughData?.params).toMatchObject({ have: 1 });
  });

  it('with one year, the principal’s own figure gives a range labelled "Your assumption"', () => {
    const r = feeChange({ percent: 10, ownLeavingPercent: 4 }, fee({ years: years([[100, 5]]) }));
    expect(r.notEnoughData).toBeUndefined();
    expect(r.yourAssumption).toBe(true);
    expect(r.basis.key).toBe('twin.fee.basis.own');
    expect(r.assumptions[0]).toEqual({ key: 'twin.fee.a.own', params: { percent: '4' } });
    // 100,000 rupees billed, +10%, 4% leave: 105,600 rupees.
    expect([r.low, r.high]).toEqual([105_600_00, 105_600_00]);
  });

  it('with full data, the range runs from the school’s highest to its lowest past leaving rate', () => {
    const r = feeChange({ percent: 10 }, fee({ years: years([[100, 2], [100, 5], [100, 8]]) }));
    expect(r.notEnoughData).toBeUndefined();
    expect(r.yourAssumption).toBeUndefined();
    // Billed 100,000 x 1.10 x (1 - 0.08) = 101,200; x (1 - 0.02) = 107,800.
    expect([r.low, r.high]).toEqual([101_200_00, 107_800_00]);
    expect(r.detail).toMatchObject({ leavingLowPercent: 2, leavingHighPercent: 8, leaversLow: 4, leaversHigh: 16, currentRoll: 200 });
    expect(r.assumptions.length).toBeGreaterThanOrEqual(3);
    expect(r.low!).toBeLessThanOrEqual(r.high!);
  });

  it('a fee cut gives a lower range than no change', () => {
    const history = fee({ years: years([[100, 2], [100, 8]]) });
    expect(feeChange({ percent: -10 }, history).high!).toBeLessThan(feeChange({ percent: 0 }, history).low!);
  });
});

describe('hiring', () => {
  it('with no periods set: not enough data, no figure', () => {
    const r = hiring({ teachers: 2 }, { loads: [], unavailableTeachers: 0, teachersWithoutLoad: 3, window: WINDOW });
    expect(r.notEnoughData?.key).toBe('twin.nodata.noLoads');
    expect([r.low, r.high]).toEqual([null, null]);
    expect(r.assumptions.length).toBeGreaterThanOrEqual(3);
  });

  it('shares the periods out: every load falls in the same proportion, from the lowest to the highest teacher', () => {
    const loads = [...load(2, 30), { teacherUserId: 't9', periodsPerWeek: 10 }, { teacherUserId: 't9', periodsPerWeek: 10 }];
    const r = hiring({ teachers: 2 }, { loads, unavailableTeachers: 1, teachersWithoutLoad: 0, window: WINDOW });
    // Three teachers with 30, 30 and 20 periods; two more join: x 3/5.
    expect(r.detail).toMatchObject({ nowLow: 20, nowHigh: 30, teachers: 3, newTeachers: 2 });
    expect([r.low, r.high]).toEqual([12, 18]);
    expect(r.assumptions.length).toBeGreaterThanOrEqual(3);
    // Leave and unavailability are said to be outside the model.
    expect(r.assumptions.some((a) => a.key === 'twin.hire.a.leave')).toBe(true);
  });
});

describe('attendance_target', () => {
  it('with fewer than four weeks marked: not enough data, no figure', () => {
    const r = attendanceTarget({ targetPercent: 95 }, { weeks: [week(1, 100, 90), week(2, 100, 92), week(3, 0, 0)], window: WINDOW });
    expect(r.notEnoughData).toEqual({ key: 'twin.nodata.attWeeks', params: { have: 2, need: 4 } });
    expect([r.low, r.high]).toEqual([null, null]);
    expect(r.assumptions.length).toBeGreaterThanOrEqual(3);
  });

  it('with full data: the current range, and the extra present-days a week from the highest to the lowest week', () => {
    const h: AttendanceHistory = { weeks: [week(1, 1000, 900), week(2, 1000, 920), week(3, 1000, 940), week(4, 1000, 910)], window: WINDOW };
    const r = attendanceTarget({ targetPercent: 95 }, h);
    expect(r.detail).toMatchObject({ rateLowPercent: 90, rateHighPercent: 94, markedPerWeek: 1000 });
    // 95% of 1000 is 950: 10 more than the best week, 50 more than the worst.
    expect([r.low, r.high]).toEqual([10, 50]);
    expect(r.assumptions.length).toBeGreaterThanOrEqual(3);
    // No forecast is made.
    expect(r.assumptions.some((a) => a.key === 'twin.att.a.noForecast')).toBe(true);
  });

  it('a target already met needs no extra days', () => {
    const r = attendanceTarget({ targetPercent: 80 }, { weeks: [week(1, 100, 90), week(2, 100, 95), week(3, 100, 92), week(4, 100, 91)], window: WINDOW });
    expect([r.low, r.high]).toEqual([0, 0]);
  });
});

describe('inputs and words', () => {
  it('a question is checked before anything is read', () => {
    expect(parseInput('fee_change', { percent: 200 })).toEqual({ ok: false, field: 'percent' });
    expect(parseInput('fee_change', { percent: '5', ownLeavingPercent: 'x' })).toEqual({ ok: false, field: 'ownLeavingPercent' });
    expect(parseInput('fee_change', { percent: '5', headId: 'nope' })).toEqual({ ok: false, field: 'headId' });
    expect(parseInput('hiring', { teachers: 1.5 })).toEqual({ ok: false, field: 'teachers' });
    expect(parseInput('attendance_target', { targetPercent: 0 })).toEqual({ ok: false, field: 'targetPercent' });
    expect(parseInput('mystery', {})).toEqual({ ok: false, field: 'kind' });
    expect(parseInput('fee_change', { percent: '5', headId: '', ownLeavingPercent: '' })).toEqual({ ok: true, input: { kind: 'fee_change', percent: 5 } });
  });

  it('every line any scenario can write has its words in English and Hindi, with the same numbers', () => {
    const results = [
      feeChange({ percent: 5 }, fee()),
      feeChange({ percent: 5 }, fee({ years: years([[100, 5]]) })),
      feeChange({ percent: 5, ownLeavingPercent: 3 }, fee()),
      feeChange({ percent: 5 }, fee({ years: years([[100, 2], [100, 4]]) })),
      hiring({ teachers: 1 }, { loads: [], unavailableTeachers: 0, teachersWithoutLoad: 0, window: WINDOW }),
      hiring({ teachers: 1 }, { loads: load(2, 20), unavailableTeachers: 0, teachersWithoutLoad: 0, window: WINDOW }),
      attendanceTarget({ targetPercent: 90 }, { weeks: [], window: WINDOW }),
      attendanceTarget({ targetPercent: 90 }, { weeks: [week(1, 10, 9), week(2, 10, 9), week(3, 10, 9), week(4, 10, 9)], window: WINDOW }),
    ];
    const all = results.flatMap(lines);
    expect(all.length).toBeGreaterThan(20);
    const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const line of all) {
      expect(line.key in en, line.key).toBe(true);
      expect(line.key in hi, line.key).toBe(true);
      const key = line.key as keyof typeof en;
      expect(holes(en[key]), line.key).toEqual(holes(hi[key]));
      for (const name of holes(en[key])) expect(line.params, `${line.key}.${name}`).toHaveProperty(name);
    }
  });
});
