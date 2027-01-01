import { describe, expect, it } from 'vitest';
import { CERT_SCHOOL_EXAMPLE } from '@/demo-fixture/certificate-examples';
import { FEE_STRUCTURE_EXAMPLE, ID_CARD_EXAMPLE } from '@/demo-fixture/school-documents-example';
import { FORM_FIELDS, FORM_PAPERS, startFields, startPapers } from '@/lib/free-tools/admission-form';
import { feeSheet } from '@/lib/free-tools/fee-structure';
import { cardsFrom } from '@/lib/free-tools/id-list';
import { readStudentList } from '@/lib/free-tools/list/columns';
import { feeCardSheet } from './fee-card';
import { admissionFormSheet, enquirySheet } from './forms';
import { SHEET_DESIGNS, idCardSheets, perPage } from './id-cards';
import { textWidth, type Sheet } from './ops';

const textOf = (s: Sheet) => s.ops.flatMap((o) => (o.k === 'text' ? [o.runs.map((r) => r.t).join('')] : [])).join('\n');
// Nothing is drawn past the edge of the paper.
function inside(s: Sheet) {
  for (const o of s.ops) {
    if (o.k !== 'text' || o.rotate) continue;
    const w = o.runs.reduce((a, r) => a + textWidth(r.t, r.font, o.size * (r.z ?? 1)), 0);
    const x = o.anchor === 'end' ? o.x - w : o.anchor === 'middle' ? o.x - w / 2 : o.x;
    const t = o.runs.map((r) => r.t).join('');
    expect(x, t).toBeGreaterThan(-0.5);
    expect(x + w, t).toBeLessThan(s.w + 0.5);
    expect(o.y, t).toBeLessThan(s.h);
  }
}

describe('identity cards on A4', () => {
  const one = cardsFrom(readStudentList(ID_CARD_EXAMPLE), new Map()).students;
  const students = [...one, ...one, ...one];
  const school = { name: 'Sunrise Public School', address: 'Sector 12, Panipat', phone: '0180 000 0000', accent: '', session: '2026-27', validTill: '2027-03-31', signTitle: 'Principal' };
  for (const { id } of SHEET_DESIGNS) {
    it(`${id}: a card for every student, and a back behind every front`, () => {
      const fronts = idCardSheets(id, students, school, { backs: false });
      expect(fronts).toHaveLength(Math.ceil(students.length / perPage(id)));
      expect(fronts.map(textOf).join('\n').match(/Aarav Mehta/g)).toHaveLength(3);
      const both = idCardSheets(id, students, school, { backs: true });
      expect(both).toHaveLength(fronts.length * 2);
      both.forEach(inside);
      // The parent's phone is on the back only.
      expect(textOf(both[0])).not.toContain('90000');
      expect(textOf(both[1])).toContain('90000');
    });
  }
});

describe('the admission form and the enquiry slip', () => {
  const doc = (lang: 'en' | 'both', all: boolean) => ({
    values: CERT_SCHOOL_EXAMPLE,
    images: {},
    sheet: { layout: '', lang, accent: '' },
    session: '2027-28',
    fields: all ? new Set(FORM_FIELDS.map((f) => f.id)) : startFields(),
    papers: all ? new Set(FORM_PAPERS.map((p) => p.id)) : startPapers(),
  });
  it('fits the usual questions on one page, in one language or two', () => {
    for (const lang of ['en', 'both'] as const) {
      const pages = admissionFormSheet(doc(lang, false));
      expect(pages).toHaveLength(1);
      pages.forEach(inside);
    }
  });
  it('tells parents not to write an Aadhaar number, and has no box for one', () => {
    for (const t of admissionFormSheet(doc('en', true)).map(textOf)) expect(t.split('\n').filter((l) => /Aadhaar/.test(l))).toEqual(['Please do not write an Aadhaar number on this form.']);
  });
  it('prints every chosen question, on two pages when it must', () => {
    const pages = admissionFormSheet(doc('both', true));
    expect(pages.length).toBeLessThanOrEqual(2);
    pages.forEach(inside);
    expect(pages.map(textOf).join('\n')).toContain('School bus needed');
  });
  it('keeps the date boxes clear of their own label, however tight the page', () => {
    for (const lang of ['en', 'both'] as const)
      for (const all of [false, true])
        for (const s of [...admissionFormSheet(doc(lang, all)), ...enquirySheet(doc(lang, all))]) {
          const labels = s.ops.flatMap((o) => (o.k === 'text' && o.runs[0].t.startsWith('Date of birth') ? [o] : []));
          for (const l of labels) {
            // The first box's own letter stands 0.72 of the way down a 5.2 mm box.
            const day = s.ops.flatMap((o) => (o.k === 'text' && o.runs[0].t === 'D' && o.x > l.x && o.x < l.x + 6 && o.y > l.y && o.y < l.y + 14 ? [o.y - 5.2 * 0.72] : []))[0];
            expect(day, `${lang}, every question: ${all}`).toBeGreaterThan(l.y + 1);
          }
        }
  });
  it('puts two enquiry slips on a page', () => {
    const pages = enquirySheet(doc('both', false));
    expect(pages).toHaveLength(1);
    inside(pages[0]);
  });
});

describe('the fee structure page', () => {
  const d = (layout: string, lang: 'en' | 'both') => feeCardSheet({ values: CERT_SCHOOL_EXAMPLE, images: {}, sheet: { layout, lang, accent: '' }, session: '2027-28', fees: feeSheet(FEE_STRUCTURE_EXAMPLE, true), plan: 'Quarterly', dueDay: 10, notes: ['Pay at the school office or by UPI.'] });
  it('is an A4 page, or a card the shape of a phone screen', () => {
    expect([d('a4', 'en').w, d('a4', 'en').h]).toEqual([210, 297]);
    expect(d('phone', 'en').w).toBeLessThan(d('phone', 'en').h);
  });
  it('shows every class, its year and the days to pay', () => {
    for (const layout of ['a4', 'phone'])
      for (const lang of ['en', 'both'] as const) {
        const s = d(layout, lang);
        inside(s);
        for (const x of ['Nursery to UKG', '23,800', '10 April', '10 January']) expect(textOf(s), `${layout} ${lang}`).toContain(x);
      }
  });
});
