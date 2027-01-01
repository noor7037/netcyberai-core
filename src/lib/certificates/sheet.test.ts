import { inflateSync } from 'node:zlib';
import fs from 'node:fs';
import PDFDocument from 'pdfkit';
import { describe, expect, it } from 'vitest';
import { CERT_EXAMPLES, CERT_SCHOOL_EXAMPLE } from '@/demo-fixture/certificate-examples';
import { CERT_DEFS, findCertDef, type CertType } from './definitions';
import { LAYOUTS, drawSheet, type SheetDoc } from './sheet';
import { academicYear, attendancePercent, cardFigures, classInWords, classLabel, classNumber, marksProblems, outcomeLines, purposeSentence, receiptFigures, salaryFigures, transferLines, unrecorded } from './sheet/data';
import { ACCENTS, FONT_FILES, Pen, contrastOnWhite, safeAccent, shiftPath, splitScripts, textWidth, type FontId, type Sheet } from './sheet/ops';
import { fontsUsed, sheetsPdf, type PdfMaker } from './sheet/pdf';
import { sheetSvg } from './sheet/svg';

const docOf = (type: CertType, sheet: Partial<SheetDoc['sheet']> = {}, extra: Partial<SheetDoc> = {}): SheetDoc => {
  const ex = CERT_EXAMPLES[type];
  return { def: findCertDef(type)!, template: 'classic', values: { ...CERT_SCHOOL_EXAMPLE, ...ex.values }, rows: ex.rows ?? {}, images: {}, options: { stampBox: true, qr: false }, sheet: { layout: LAYOUTS[type][0].id, lang: 'en', accent: '', ...sheet }, ...extra };
};
const words = (s: Sheet) => s.ops.flatMap((o) => (o.k === 'text' ? [o.runs.map((r) => r.t).join('')] : []));
const all = (s: Sheet) => words(s).join('\n');

describe('classes and years', () => {
  it('reads the ways a school writes a class', () => {
    expect([classNumber('8'), classNumber('Class 8 B'), classNumber('VIII'), classNumber('XII Science'), classNumber('Nursery'), classNumber('21')]).toEqual([8, 8, 8, 12, null, null]);
    expect(classLabel('7 B')).toBe('Class 7 B');
    expect(classLabel('Nursery')).toBe('Nursery');
    expect(classInWords('8')).toBe('Class 8 (Eight)');
    expect(classInWords('Class 8 (Eight)')).toBe('Class 8 (Eight)');
  });
  it('gives India’s school year, April to March', () => {
    expect([academicYear('2026-03-31'), academicYear('2026-04-01'), academicYear('2099-12-01'), academicYear('')]).toEqual(['2025-26', '2026-27', '2099-00', '']);
  });
});

describe('transfer certificate', () => {
  const v = { ...CERT_SCHOOL_EXAMPLE, studentName: 'A', lastClass: '8', outcome: 'Passed and promoted', reason: 'Family moved' };
  it('fills two lines from one result, and never over what was typed', () => {
    expect(outcomeLines(v)).toEqual({ exam: 'Annual examination, passed', promotion: 'Yes, to Class 9' });
    expect(outcomeLines({ ...v, promotion: 'Yes, to Class 10' }).promotion).toBe('Yes, to Class 10');
    expect(outcomeLines({ ...v, lastClass: '12' }).promotion).toBe('Yes');
    expect(outcomeLines({ lastClass: '8' })).toEqual({ exam: '', promotion: '' });
  });
  it('prints only filled lines in the simple layout, and every usual line in the CBSE style', () => {
    const lines = (layout: string) => transferLines(v, layout).flatMap((g) => g.lines);
    expect(lines('simple').map((l) => l.en)).toEqual(['Class last studied', 'Last examination and result', 'Promotion to higher class', 'Reason for leaving']);
    expect(lines('cbse').length).toBeGreaterThanOrEqual(14);
    expect(lines('cbse').find((l) => l.en === 'Nationality')!.value).toBe('Not recorded');
    expect(unrecorded(v, 'cbse')).toContain('Mother’s name');
    expect(unrecorded(v, 'simple')).toEqual([]);
  });
  it('says nothing about fees unless the school typed a month', () => {
    for (const layout of ['simple', 'cbse']) {
      expect(JSON.stringify(transferLines({ ...v, dues: 'No' }, layout))).not.toMatch(/dues|paid/i);
      expect(all(drawSheet(docOf('transfer', { layout })))).not.toMatch(/dues|fees paid|cleared/i);
    }
    expect(JSON.stringify(transferLines({ ...v, duesMonth: 'March 2026' }, 'simple'))).toContain('March 2026');
  });
});

describe('sentences', () => {
  it('writes the parents and the period the way a Hindi certificate does', () => {
    const hi = (type: CertType, layout: string, extra: Record<string, string>) => {
      const d = docOf(type, { layout, lang: 'both' });
      return words(drawSheet({ ...d, values: { ...d.values, studentName: 'A', ...extra } })).join(' ').replace(/\s+/g, ' ');
    };
    expect(hi('birth', 'full', { relation: 'ward', parentName: 'B', motherName: 'C' })).toContain('A, B एवं C के पाल्य, इस विद्यालय');
    expect(hi('birth', 'full', { relation: 'daughter', parentName: '', motherName: 'C' })).toContain('A, पुत्री C, इस विद्यालय');
    expect(hi('character', 'full', { period: '2014-15 to 2025-26' })).toContain('सत्र 2014-15 से 2025-26 तक इस विद्यालय');
    expect(hi('character', 'full', { period: '2025-26' })).toContain('सत्र 2025-26 में इस विद्यालय');
  });
  it('writes the purpose in correct English whatever was typed', () => {
    expect(purposeSentence('to open a bank account.')).toBe('It is issued at the request of the parent, to open a bank account.');
    expect(purposeSentence('opening a bank account')).toBe('It is issued at the request of the parent for the purpose of opening a bank account.');
    expect(purposeSentence('bank account')).toBe('It is issued at the request of the parent. Purpose: bank account.');
    expect(purposeSentence(' ')).toBe('');
  });
  it('says nothing on discipline unless it was typed', () => {
    expect(all(drawSheet(docOf('character')))).not.toMatch(/disciplin/i);
  });
});

describe('report card', () => {
  const rows = { subjects: [{ subject: 'English', max: '100', theory: '88', practical: '' }, { subject: 'Maths', max: '50', theory: 'AB', practical: '' }, { subject: 'Science', max: '', theory: '20', practical: '' }] };
  it('adds up, grades, and counts an absent paper as zero marked AB', () => {
    const f = cardFigures({}, rows);
    expect([f.total, f.max, f.complete]).toEqual([108, 250, true]);
    expect(f.percent).toBeCloseTo(43.2);
    expect(f.subjects.map((s) => s.grade)).toEqual(['A2', 'AB', 'E']);
    expect(f.weak).toEqual(['Maths', 'Science']);
  });
  it('gives no percentage or grade for an unfinished card', () => {
    const f = cardFigures({}, { subjects: [...rows.subjects, { subject: 'Hindi', max: '100', theory: '', practical: '' }] });
    expect([f.complete, f.result]).toEqual([false, '']);
  });
  it('names marks that cannot be right', () => {
    expect(marksProblems({ subjects: [{ subject: 'Hindi', max: '50', theory: '45', practical: '10' }, { subject: 'Art', max: '50', theory: 'x', practical: '' }, { subject: 'Maths', max: '50', theory: 'ab', practical: '' }] })).toEqual(['Hindi: the marks are more than the maximum of 50.', 'Art: write the marks as a number, or AB for absent.']);
  });
  it('reads attendance the ways it is written', () => {
    expect(attendancePercent('96 of 102 days')).toBeCloseTo(94.1, 1);
    expect(attendancePercent('48/50')).toBe(96);
    expect(attendancePercent(`${91.5}%`)).toBe(91.5);
    expect(attendancePercent('good')).toBeNull();
    expect(attendancePercent('120 of 100')).toBeNull();
  });
});

describe('fee receipt', () => {
  const rows = { heads: [{ head: 'Tuition fee', amount: '12,000' }, { head: 'Transport', amount: '3000' }, { head: '', amount: '' }] };
  it('takes the full amount as paid unless a part payment is typed', () => {
    expect(receiptFigures({ discount: '1000', lateFee: '200' }, rows)).toMatchObject({ subtotal: 15000, payable: 14200, paid: 14200, balance: 0 });
    expect(receiptFigures({ paid: '5000' }, rows)).toMatchObject({ payable: 15000, paid: 5000, balance: 10000 });
    expect(receiptFigures({ paid: '0' }, rows).paid).toBe(0);
  });
  it('shows a balance only when there is one, and a stamp space only above Rs 5,000', () => {
    const d = docOf('fee-receipt');
    expect(all(drawSheet(d))).not.toMatch(/Balance/);
    expect(all(drawSheet(d))).toMatch(/Revenue/);
    const small = all(drawSheet({ ...d, values: { ...d.values, paid: '500' } }));
    expect(small).toMatch(/Balance due ₹ 12,300\.00/);
    expect(small).not.toMatch(/Revenue/);
  });
  it('prints two copies when a long bill would not fit on three', () => {
    const heads = Array.from({ length: 8 }, (_, i) => ({ head: `Head ${i}`, amount: '100' }));
    const count = (r: SheetDoc['rows']) => words(drawSheet({ ...docOf('fee-receipt', { layout: 'three' }), rows: r })).filter((t) => t === 'FEE RECEIPT').length;
    expect([count(rows), count({ heads })]).toEqual([3, 2]);
  });
});

describe('date of birth certificate and salary slip', () => {
  it('says on the page that it is not a birth certificate, and names the paper only when it was typed', () => {
    const d = docOf('birth');
    for (const l of LAYOUTS.birth) expect(all(drawSheet({ ...d, sheet: { ...d.sheet, layout: l.id } }))).toContain('It is not a birth certificate.');
    expect(all(drawSheet(d))).toContain('Fourteenth September Two Thousand Thirteen');
    expect(all(drawSheet({ ...d, values: { ...d.values, proof: '' } }))).not.toMatch(/Paper seen/);
  });
  it('adds up the pay, and prints both copies', () => {
    const d = docOf('salary');
    expect(salaryFigures(d.rows)).toMatchObject({ gross: 30200, cut: 2800, net: 27400 });
    const t = words(drawSheet(d));
    expect(t.filter((x) => x === '₹ 27,400.00')).toHaveLength(2);
    expect(t).toContain('Employee copy');
    expect(all(drawSheet({ ...d, rows: { ...d.rows, deductions: [] } }))).toContain('None');
  });
});

describe('drawing', () => {
  const inside = (s: Sheet) => {
    for (const o of s.ops) if (o.k === 'text') {
      const w = o.runs.reduce((a, r) => a + textWidth(r.t, r.font, o.size * (r.z ?? 1), o.track), 0);
      const x0 = o.anchor === 'middle' ? o.x - w / 2 : o.anchor === 'end' ? o.x - w : o.x;
      const t = o.runs.map((r) => r.t).join('');
      expect(x0, t).toBeGreaterThan(4);
      expect(x0 + w, t).toBeLessThan(s.w - 4);
      expect(o.y, t).toBeGreaterThan(2);
      expect(o.y, t).toBeLessThan(s.h - 2);
    }
  };
  it('draws every document, layout and language inside the page, with nothing broken', () => {
    for (const d of CERT_DEFS) for (const l of LAYOUTS[d.type]) for (const lang of ['en', 'both'] as const) {
      const s = drawSheet(docOf(d.type, { layout: l.id, lang, photoBox: true }));
      inside(s);
      const svg = sheetSvg(s);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(all(s)).toContain('SUNRISE PUBLIC SCHOOL');
      expect(/[\u0900-\u097f]/.test(svg), `${d.type} ${lang}`).toBe(lang === 'both');
    }
  });
  it('keeps very long names on the page', () => {
    const long = { schoolName: 'Shri Guru Harkrishan International Senior Secondary Public School and Junior College', studentName: 'Venkatanarasimharajuvaripeta Lakshminarayana Subramaniam', fatherName: 'Venkatanarasimharajuvaripeta Subramaniam Chandrasekhar', recipientName: 'Venkatanarasimharajuvaripeta Lakshminarayana Subramaniam', parentName: 'Venkatanarasimharajuvaripeta Subramaniam Chandrasekhar' };
    for (const d of CERT_DEFS) for (const l of LAYOUTS[d.type]) inside(drawSheet({ ...docOf(d.type, { layout: l.id }), values: { ...CERT_SCHOOL_EXAMPLE, ...CERT_EXAMPLES[d.type].values, ...long } }));
  });
  it('tags a page that still holds the example, and only that page', () => {
    expect(all(drawSheet(docOf('bonafide', { example: true })))).toContain('EXAMPLE');
    expect(all(drawSheet(docOf('bonafide')))).not.toContain('EXAMPLE');
  });
  it('escapes typed text, and places only pictures made on the device', () => {
    const svg = sheetSvg(drawSheet({ ...docOf('bonafide'), values: { ...docOf('bonafide').values, studentName: '<script>x</script>' }, images: { logo: { src: 'https://evil.example/x.png', aspect: 1 } } }));
    expect(svg).not.toMatch(/<script>|evil\.example/);
  });
  it('moves a path down without changing its shape', () => {
    expect(shiftPath('M1 2H5V9C1 2 3 4 5 6Zh2v3h-2z', 10)).toBe('M1 12H5V19C1 12 3 14 5 16Zh2v3h-2z');
  });
  it('keeps every school colour dark enough to read', () => {
    for (const a of ACCENTS) expect(contrastOnWhite(a.hex), a.name).toBeGreaterThan(7);
    expect(contrastOnWhite(safeAccent('#FFD23F'))).toBeGreaterThanOrEqual(7);
    expect(safeAccent('red')).toBe(ACCENTS[0].hex);
  });
  it('sets Hindi inside an English line in the Hindi face', () => {
    expect(splitScripts('Class कक्षा 8', 'sansB').map((r) => r.font)).toEqual(['sansB', 'devaB', 'sansB']);
    expect(new Pen().wrap([{ t: 'one two three', font: 'sans' }], 10, 12).length).toBeGreaterThan(1);
  });
});

describe('the PDF', () => {
  it('holds real text in embedded fonts, asks for Hindi fonts only when needed, and one page per document', async () => {
    const pages = [drawSheet(docOf('transfer', { layout: 'cbse', lang: 'both' })), drawSheet(docOf('marksheet'))];
    expect(fontsUsed([pages[1]])).not.toContain('deva');
    const fonts = Object.fromEntries((Object.keys(FONT_FILES) as FontId[]).map((f) => [f, new Uint8Array(fs.readFileSync(`public/doc-fonts/${FONT_FILES[f].file}`))]));
    const out = Buffer.from(await sheetsPdf(PDFDocument as unknown as PdfMaker, fonts, pages, 'T'));
    const raw = out.toString('latin1');
    expect(raw.startsWith('%PDF')).toBe(true);
    expect(raw.match(/\/Type \/Page\b/g)).toHaveLength(2);
    expect(raw).toMatch(/\/FontFile[23]/);
    expect(raw).toMatch(/\/ToUnicode/);
    expect(raw).not.toMatch(/\/Subtype \/Image/);
    // Each Hindi run carries its plain spelling, marked inside the text's own coordinates so a reader finds it in place.
    const drawn = [...raw.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map((m) => {
      try {
        return inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1');
      } catch {
        return '';
      }
    }).join('\n');
    const spelt = Array.from('स्थानांतरण प्रमाण पत्र', (ch) => ch.charCodeAt(0).toString(16).padStart(4, '0')).join('');
    expect(drawn).toMatch(new RegExp(`/ActualText <feff${spelt}>>> BDC\\s+BT`));
    expect(drawn.match(/ BDC\s+BT/g)?.length).toBe(drawn.match(/ET\s+EMC/g)?.length);
    await expect(sheetsPdf(PDFDocument as unknown as PdfMaker, {}, pages, 'T')).rejects.toThrow(/could not be loaded/);
  });
});
