import { describe, expect, it } from 'vitest';
import { CAREER_RULE_VERSION, isCareerClass, suggestClusters, type CareerFramework, type OwnMark } from '@/lib/career/rules';

// The framework below lives only in this test. The product ships none: every name is made up.
const FRAMEWORK: CareerFramework = {
  frameworkId: 'f1',
  status: 'adopted',
  clusters: [
    { clusterId: 'c-science', name: 'Test cluster one', sourceRef: 'test source 1' },
    { clusterId: 'c-arts', name: 'Test cluster two', sourceRef: 'test source 2' },
  ],
  rules: [
    { ruleId: 'r1', fromClass: 9, rule: { clusterId: 'c-science', subjects: ['Science', 'Maths'], minPercent: 60 } },
    { ruleId: 'r2', fromClass: 9, rule: { clusterId: 'c-arts', interests: ['drawing', 'music'] } },
    { ruleId: 'r3', fromClass: 11, rule: { clusterId: 'c-science', subjects: ['Maths'], interests: ['robots'] } },
    { ruleId: 'r4', fromClass: 9, rule: { clusterId: 'c-arts' } },
  ],
};
const marks: OwnMark[] = [
  { subject: 'Science', percent: 50, date: '2026-03-01' },
  { subject: 'Science', percent: 70, date: '2026-09-01' },
  { subject: 'Maths', percent: 40, date: '2026-09-01' },
];

describe('suggestClusters', () => {
  it('returns [] with no framework, a draft framework, or a class below 9', () => {
    expect(suggestClusters({ classLevel: 10, marks, interests: ['drawing'], framework: null })).toEqual([]);
    expect(suggestClusters({ classLevel: 10, marks, interests: ['drawing'], framework: undefined })).toEqual([]);
    expect(suggestClusters({ classLevel: 10, marks, interests: ['drawing'], framework: { ...FRAMEWORK, status: 'draft' } })).toEqual([]);
    expect(suggestClusters({ classLevel: 8, marks, interests: ['drawing'], framework: FRAMEWORK })).toEqual([]);
    expect(suggestClusters({ classLevel: 'LKG', marks, interests: ['drawing'], framework: FRAMEWORK })).toEqual([]);
    expect(suggestClusters({ classLevel: 'Nursery', marks, interests: [], framework: FRAMEWORK })).toEqual([]);
  });

  it('knows class 9 and above by the one class order', () => {
    expect([8, 9, 12, '9', '10', 'UKG', '5-A'].map(isCareerClass)).toEqual([false, true, true, true, true, false, false]);
  });

  it('uses the child’s own latest mark and own average, with the evidence rows it used', () => {
    const out = suggestClusters({ classLevel: 10, marks, interests: ['Drawing'], framework: FRAMEWORK });
    expect(out.map((s) => s.clusterId)).toEqual(['c-science', 'c-arts']);
    expect(out[0]).toMatchObject({ frameworkId: 'f1', ruleId: 'r1', ruleVersion: CAREER_RULE_VERSION });
    // Maths is below the line, so only Science is evidence.
    expect(out[0].evidence).toEqual([{ kind: 'marks', subject: 'Science', latestPercent: 70, ownAveragePercent: 60, examsCount: 2, latestDate: '2026-09-01' }]);
    expect(out[1].evidence).toEqual([{ kind: 'interest', interest: 'drawing' }]);
  });

  it('a rule that names a part (subject or interest) needs that part to show; a rule that asks for nothing matches no one', () => {
    const out = suggestClusters({ classLevel: 12, marks: [{ subject: 'Maths', percent: 90, date: '2026-09-01' }], interests: [], framework: FRAMEWORK });
    // r1 fires on Maths alone; r3 wants Maths and robots (no interest given); r4 asks for nothing.
    expect(out.map((s) => s.ruleId)).toEqual(['r1']);
    const both = suggestClusters({ classLevel: 12, marks: [{ subject: 'Maths', percent: 90, date: '2026-09-01' }], interests: ['robots'], framework: FRAMEWORK });
    expect(both.map((s) => s.ruleId)).toEqual(['r1', 'r3']);
  });

  it('a rule for class 11 does not fire for class 10', () => {
    const out = suggestClusters({ classLevel: 10, marks: [{ subject: 'Maths', percent: 90, date: '2026-09-01' }], interests: ['robots'], framework: FRAMEWORK });
    expect(out.map((s) => s.ruleId)).not.toContain('r3');
  });

  it('has no input for classmates: the marks type holds the child’s own marks only', () => {
    const own: OwnMark = { subject: 'Science', percent: 80, date: '2026-09-01' };
    expect(Object.keys(own).sort()).toEqual(['date', 'percent', 'subject']);
  });
});
