import { describe, expect, it } from 'vitest';
import { TOOL_EXAMPLES } from '@/demo-fixture/free-tool-examples';
import { STUDENT_IMPORT_EXAMPLE_CSV } from '@/demo-fixture/student-import-example';
import { checkImportCsv, importReport } from '../import-check';
import { markExample } from '../report';
import { ASK, leaveExample, splitSpec } from './ask';
import { findToolSpec } from './index';

describe('the boxes a planner asks first', () => {
  for (const [slug, example] of Object.entries(TOOL_EXAMPLES)) {
    it(slug, () => {
      const spec = findToolSpec(slug)!;
      const { ask, more } = splitSpec(spec);
      expect(ask.map((f) => f.id)).toEqual(ASK[slug]);
      expect(ask.length).toBeLessThanOrEqual(6);
      expect(ask.length + more.reduce((a, g) => a + g.fields.length, 0)).toBe(spec.groups.reduce((a, g) => a + g.fields.length, 0));
      // Everything folded away works at its neutral value, and holds nothing of the example's.
      const v = leaveExample(spec, example);
      expect(spec.compute(v, 'en').errors).toEqual([]);
      for (const g of more) for (const f of g.fields) expect(v[f.id], f.id).toEqual(spec.defaults[f.id]);
    });
  }
});

describe('the example marks itself', () => {
  it('in the report’s own text, so a PDF or print carries it', () => {
    const r = importReport(checkImportCsv(STUDENT_IMPORT_EXAMPLE_CSV, '2026-10-14'));
    expect(markExample(r, 'Example').subtitle).toBe('Example. 8 students read');
  });
  it('the list check’s example shows each problem it finds', () => {
    const r = checkImportCsv(STUDENT_IMPORT_EXAMPLE_CSV, '2026-10-14');
    expect([r.rowIssues.length, r.duplicateAdmissionNos.length, r.missingRequired.length]).toEqual([2, 1, 0]);
  });
});
