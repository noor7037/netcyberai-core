import { describe, expect, it } from 'vitest';
import { TOOL_EXAMPLES } from '@/demo-fixture/free-tool-examples';
import { textWidth } from '@/lib/certificates/sheet/ops';
import { toolSpecs } from '@/lib/free-tools/specs';
import type { ToolReport } from '@/lib/free-tools/report';
import { canDraw, reportSheets } from './report-sheet';

const meta = { generatedOn: '1 January 2027', rulesUpdated: '1 January 2027', sourceLine: 'schoolingroot.com/free-tools' };
const inside = (r: ToolReport) => {
  const pages = reportSheets(r, meta);
  for (const s of pages)
    for (const o of s.ops)
      if (o.k === 'text') {
        const t = o.runs.map((x) => x.t).join('');
        const w = o.runs.reduce((a, x) => a + textWidth(x.t, x.font, o.size), 0);
        const x = o.anchor === 'end' ? o.x - w : o.x;
        expect(x, t).toBeGreaterThan(14);
        expect(x + w, t).toBeLessThan(197);
        expect(o.y, t).toBeLessThan(290);
      }
  return pages;
};
const words = (r: ToolReport) => reportSheets(r, meta).flatMap((s) => s.ops.flatMap((o) => (o.k === 'text' ? [o.runs.map((x) => x.t).join('')] : [])));

describe('a report as pages of real text', () => {
  for (const spec of toolSpecs)
    it(`${spec.slug} stays inside the page in both languages`, () => {
      for (const lang of ['en', 'hi'] as const) {
        const { report } = spec.compute(TOOL_EXAMPLES[spec.slug], lang);
        expect(canDraw(report)).toBe(true);
        inside(report);
      }
    });
  const long: ToolReport = {
    title: 'A list',
    sections: [{ kind: 'table', heading: 'Students', columns: ['Name', 'Class', 'Finding', 'In the school record', 'On the other paper', 'Parent', 'Phone'], rows: Array.from({ length: 90 }, (_, i) => [`Venkatanarasimharajuvaripeta ${i}`, '12 Science', 'Another order, an initial or a short form', 'Lakshminarayana Subramaniam', '14-02-2016', 'Chandrasekhar', '0000000000']) }],
    assumptions: ['One.'],
    disclaimer: 'Two.',
  };
  it('breaks a long table between rows and prints its headings again', () => {
    const pages = inside(long);
    expect(pages.length).toBeGreaterThan(2);
    expect(words(long).filter((t) => t === 'Class')).toHaveLength(pages.length);
    expect(words(long).filter((t) => /^Page \d+ of \d+$/.test(t))).toHaveLength(pages.length);
  });
  it('leaves a report with letters the print fonts lack to the device’s own fonts', () => {
    expect(canDraw({ ...long, title: 'आरव की सूची' })).toBe(true);
    expect(canDraw({ ...long, title: 'தமிழ்' })).toBe(false);
  });
});
