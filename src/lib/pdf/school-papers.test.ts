import { describe, expect, it } from 'vitest';
import { LESSON_EXAMPLE } from '@/demo-fixture/lesson-plan-example';
import { STUDENT_DATA_CHECK_EXAMPLE } from '@/demo-fixture/student-data-check-example';
import { readStudentList } from '@/lib/free-tools/list/columns';
import { worksheetOf } from '@/lib/free-tools/lesson-plan';
import { checkList } from '@/lib/free-tools/student-list';
import { lettersFor } from '@/lib/free-tools/student-data-check';
import type { Sheet } from '@/lib/certificates/sheet/ops';
import { canDrawLetters, canDrawWorksheet, letterSheets, worksheetSheets } from './school-papers';

const textOf = (s: Sheet) => s.ops.flatMap((o) => (o.k === 'text' ? [o.runs.map((r) => r.t).join('')] : [])).join('\n');
const low = (s: Sheet) => Math.max(...s.ops.flatMap((o) => (o.k === 'text' ? [o.y] : [])));
const school = { name: 'Sunrise Public School', lines: ['Panipat'] };

describe('the worksheet', () => {
  const ws = worksheetOf(LESSON_EXAMPLE);
  it('prints every question, and the answers only on the key’s own page', () => {
    const pages = worksheetSheets(ws, school);
    const key = pages.findIndex((p) => textOf(p).includes('Answer key'));
    expect(key).toBeGreaterThan(0);
    const questions = pages.slice(0, key).map(textOf).join('\n');
    for (const it of ws.items) expect(questions).toContain(`${it.no}.`);
    expect(textOf(pages[key])).toContain(ws.items[0].answer.split(' ')[0]);
    pages.forEach((p) => expect(low(p)).toBeLessThan(297));
  });
  it('takes as many pages as a long paper needs', () => {
    const long = { ...ws, items: Array.from({ length: 40 }, (_, i) => ({ ...ws.items[0], no: i + 1, type: 'short' as const })) };
    const pages = worksheetSheets(long, school);
    expect(pages.length).toBeGreaterThan(4);
    pages.forEach((p) => expect(low(p)).toBeLessThan(297));
  });
  it('leaves a script the print fonts lack to the device', () => {
    expect(canDrawWorksheet(ws, school)).toBe(true);
    expect(canDrawWorksheet({ ...ws, title: 'தமிழ்' }, school)).toBe(false);
  });
});

describe('the letters to families', () => {
  const letters = lettersFor(checkList(readStudentList(STUDENT_DATA_CHECK_EXAMPLE), '2027-01-01').checked);
  const meta = { school, dateLine: '1 January 2027', signOff: ['Principal', 'Sunrise Public School'] };
  it('gives each family a page with both versions, the choices and room to sign', () => {
    expect(letters.length).toBeGreaterThan(2);
    expect(canDrawLetters(letters, meta)).toBe(true);
    const pages = letterSheets(letters, meta);
    expect(pages).toHaveLength(letters.length);
    letters.forEach((l, i) => {
      const t = textOf(pages[i]);
      for (const x of [l.student, l.fields[0].school, l.fields[0].aadhaar, ...l.choices, ...l.signLines]) expect(t).toContain(x);
      expect(low(pages[i])).toBeLessThan(297);
    });
  });
});
