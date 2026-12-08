import { describe, expect, it } from 'vitest';
import { averageOf, spreadOf } from '@/lib/exams/result-insights';

describe('result insights', () => {
  it('counts children in four steps and never ranks them', () => {
    expect(spreadOf([10, 39.9, 40, 59, 60, 79.9, 80, 100])).toEqual([2, 2, 2, 2]);
    expect(spreadOf([])).toEqual([0, 0, 0, 0]);
  });
  it('an average of nothing is no figure, not zero', () => {
    expect(averageOf([])).toBeNull();
    expect(averageOf([50, 75])).toBe(62.5);
  });
});
