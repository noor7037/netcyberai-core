import { formatDate, rupeesInWords } from '../words';
import { salaryFigures } from './data';
import { INK, Pen, SOFT, moved, textWidth, tint, type Sheet } from './ops';
import { codesLine, crest, ctxOf, exampleTag, label, signature, strip, type Cell, type SheetDoc } from './parts';
import { cutLine } from './letter';

// The salary slip: half an A4. Two sit on a page, the employee's and the office's, or two members of staff.

const H = 148.5;
const inr = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function slip(doc: SheetDoc, copy: [string, string] | null): Pen['ops'] {
  const c = ctxOf(doc);
  const { p, v } = c;
  const [L, R] = [14, 196];
  const rule = tint(c.accent, 0.6);
  const f = salaryFigures(doc.rows);

  // Header: the school on the left, the slip and its month on the right.
  const top = 9;
  exampleTag(c, 105, 1.8);
  crest(c, L, top, 16);
  const name = (v('schoolName') || 'Your school’s name').toUpperCase();
  let y = top + 4.8;
  p.text(L + 20, y, name, { font: 'serifB', size: p.fit(name, 'serifB', 16, 108, 8, 0.12), fill: v('schoolName') ? c.accent : tint(c.accent, 0.45), track: 0.12 });
  if (c.both && v('schoolNameHi')) p.text(L + 20, (y += 4.9), v('schoolNameHi'), { font: 'devaB', size: 10, fill: c.accent });
  for (const l of [v('address'), codesLine(c)].filter(Boolean)) p.text(L + 20, (y += 3.8), l, { size: p.fit(l, 'sans', 7.6, 108, 5.6), fill: SOFT });
  p.text(R, top + 5, 'SALARY SLIP', { font: 'serifB', size: 15.5, fill: c.accent, anchor: 'end', track: 0.3 });
  if (c.both) p.text(R, top + 10, 'वेतन पर्ची', { font: 'devaB', size: 10, fill: c.accent, anchor: 'end' });
  const month = v('month');
  p.text(R, top + (c.both ? 15 : 10.8), month, { font: 'sansB', size: p.fit(month, 'sansB', 10.5, 56, 7), anchor: 'end' });
  y = Math.max(y + 2.5, top + 18);
  p.line(L, y, R, y, c.accent, 0.45);

  // Who.
  y += 5.4;
  label(c, L, y, 'Name', 'नाम');
  p.text(L, y + 5.6, v('employeeName'), { font: 'serifB', size: p.fit(v('employeeName'), 'serifB', 15, 108) });
  label(c, 126, y, 'Post', 'पद');
  p.text(126, y + 5.2, v('post'), { font: 'sansB', size: p.fit(v('post'), 'sansB', 10.5, R - 126, 7) });
  y += 9;
  const days = [v('daysPaid'), v('workingDays')];
  const cells: Cell[] = [
    { en: 'Employee number', hi: 'कर्मचारी संख्या', value: v('employeeNo') },
    { en: 'Days paid', hi: 'वेतन योग्य दिन', value: days[0] && days[1] ? `${days[0]} of ${days[1]}` : days[0] || '' },
    { en: 'UAN or PF number', hi: 'यूएएन / पीएफ संख्या', value: v('pfNo') },
    { en: 'Paid on', hi: 'भुगतान तिथि', value: formatDate(v('paymentDate')) },
    { en: 'Paid by', hi: 'भुगतान का माध्यम', value: v('mode') },
  ].filter((x) => x.value);
  if (cells.length) y = strip(c, L, R, y, 9.8, cells, { size: 9, fill: tint(c.accent, 0.05) });
  y += 4.4;

  // Earnings and deductions, side by side; both halves are as tall as the longer one.
  const SIGN = H - 14;
  const mid = (L + R) / 2;
  const lines = Math.max(f.earnings.length, f.deductions.length, 1);
  const row = Math.max(3.7, Math.min(6.4, (SIGN - 37 - y) / (lines + 2)));
  const z = Math.min(9.2, row * 1.72);
  const t0 = y;
  const head = (x0: number, x1: number, en: string, hi: string) => {
    p.rect(x0, y, x1 - x0, row, { fill: c.accent });
    p.runs(x0 + 3, y + row * 0.68, [{ t: en, font: 'sansB' }, ...(c.both ? [{ t: `  ${hi}`, font: 'devaB' as const }] : [])], { size: 8, fill: '#FFFFFF' });
    p.text(x1 - 3, y + row * 0.68, '₹', { font: 'sansB', size: 8, fill: '#FFFFFF', anchor: 'end' });
  };
  head(L, mid, 'Earnings', 'आय');
  head(mid, R, 'Deductions', 'कटौती');
  const column = (x0: number, x1: number, list: { head: string; amount: number }[], blank: string) => {
    if (!list.length) p.text(x0 + 3, t0 + row * 1.68, blank, { size: z, fill: SOFT });
    list.forEach((h, i) => {
      const yy = t0 + row * (i + 1);
      p.text(x0 + 3, yy + row * 0.68, h.head || 'Other', { size: p.fit(h.head || 'Other', 'sans', z, x1 - x0 - 32, 6) });
      p.text(x1 - 3, yy + row * 0.68, inr.format(h.amount), { size: z, anchor: 'end' });
    });
  };
  column(L, mid, f.earnings, '');
  column(mid, R, f.deductions, 'None');
  for (let i = 1; i < lines; i++) p.line(L, t0 + row * (i + 1), R, t0 + row * (i + 1), tint(INK, 0.18), 0.12);
  y = t0 + row * (lines + 1);
  p.rect(L, y, R - L, row, { fill: tint(c.accent, 0.07) });
  const total = (x0: number, x1: number, en: string, hi: string, n: number) => {
    p.runs(x0 + 3, y + row * 0.68, [{ t: en, font: 'sansB' }, ...(c.both ? [{ t: `  ${hi}`, font: 'devaB' as const }] : [])], { size: Math.min(z, 8.6) });
    p.text(x1 - 3, y + row * 0.68, inr.format(n), { font: 'sansB', size: z, anchor: 'end' });
  };
  total(L, mid, 'Total earnings', 'कुल आय', f.gross);
  total(mid, R, 'Total deductions', 'कुल कटौती', f.cut);
  y += row;
  p.line(L, y - row, R, y - row, rule, 0.18);
  p.line(mid, t0 + row, mid, y, rule, 0.18);
  p.rect(L, t0, R - L, y - t0, { stroke: rule, w: 0.2 });

  // The net pay, the one large figure on the page.
  p.rect(L, y, R - L, 11, { fill: tint(c.accent, 0.1), stroke: rule, w: 0.2 });
  p.runs(L + 3, y + 7, [{ t: 'Net pay', font: 'sansB' }, ...(c.both ? [{ t: '  शुद्ध वेतन', font: 'devaB' as const }] : [])], { size: 9.8 });
  p.text(R - 3, y + 7.6, `₹ ${inr.format(f.net)}`, { font: 'sansB', size: 16.5, fill: c.accent, anchor: 'end' });
  y += 16;
  const words = rupeesInWords(f.net);
  p.runs(L, y, [{ t: 'In words  ', font: 'sans', fill: SOFT, z: 0.8 }, { t: words, font: 'serifB' }], { size: p.fit(`In words: ${words}`, 'serifB', 10.5, R - L, 7) });
  if (v('note')) p.text(L, y + 4.6, v('note'), { size: p.fit(v('note'), 'sans', 8, R - L, 6), fill: SOFT });

  signature(c, L, L + 50, SIGN, { en: 'Employee', hi: 'कर्मचारी' }, 8);
  signature(c, R - 52, R, SIGN, { en: v('signTitle') || 'Accounts office', hi: '', name: v('signName'), image: doc.images.signature }, 8);
  if (copy) {
    const t = c.both ? `${copy[0]}  ${copy[1]}` : copy[0];
    const w = textWidth(t, 'sans', 7.2) + 6;
    p.rect(105 - w / 2, SIGN - 1, w, 4.6, { stroke: tint(c.accent, 0.5), w: 0.18, r: 2.3 });
    p.text(105, SIGN + 2.15, t, { size: 7.2, fill: c.accent, anchor: 'middle' });
  }
  return p.ops;
}

const down = (ops: Pen['ops']): Pen['ops'] => moved(ops, H);
const sheet = (ops: Pen['ops'], h: number, doc: SheetDoc): Sheet => ({ w: 210, h, label: `Salary slip${doc.values.schoolName ? `, ${doc.values.schoolName}` : ''}`, ops });

export function salarySheet(doc: SheetDoc): Sheet {
  if (doc.sheet.layout === 'one') return sheet(slip(doc, null), H, doc);
  const p = new Pen();
  p.ops.push(...slip(doc, ['Employee copy', 'कर्मचारी प्रति']), ...down(slip(doc, ['Office copy', 'कार्यालय प्रति'])));
  cutLine(p, H);
  return sheet(p.ops, 297, doc);
}

// The whole staff, two people to a page.
export function salaryPairs(docs: SheetDoc[]): Sheet[] {
  const out: Sheet[] = [];
  for (let i = 0; i < docs.length; i += 2) {
    const p = new Pen();
    p.ops.push(...slip(docs[i], null), ...(docs[i + 1] ? down(slip(docs[i + 1], null)) : []));
    if (docs[i + 1]) cutLine(p, H);
    out.push(sheet(p.ops, 297, docs[i]));
  }
  return out;
}
