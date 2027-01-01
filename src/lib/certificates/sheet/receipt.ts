import { formatDate, rupeesInWords } from '../words';
import { STAMP_ABOVE, academicYear, classLabel, receiptFigures } from './data';
import { INK, Pen, SOFT, textWidth, tint, type Sheet } from './ops';
import { codesLine, contactLine, crest, ctxOf, exampleTag, label, qr, seal, signature, strip, type SheetDoc } from './parts';
import { cutLine, shiftPath } from './letter';

// The fee receipt: the same receipt two or three times on one A4, for the parent, the office and the accounts file.

const inr = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (n: number) => inr.format(n);

const COPIES = [['Parent copy', 'अभिभावक प्रति'], ['Office copy', 'कार्यालय प्रति'], ['Accounts copy', 'लेखा प्रति']];

function receipt(doc: SheetDoc, H: number, copy: string[]): Pen['ops'] {
  const c = ctxOf(doc);
  const { p, v } = c;
  const [L, R] = [14, 196];
  const small = H < 120;
  const f = receiptFigures(doc.values, doc.rows);

  // Header: the school on the left, the receipt on the right.
  const top = small ? 5 : 9;
  const cr = small ? 13 : 17;
  exampleTag(c, small ? 150 : 105, 1.8);
  crest(c, L, top, cr);
  const nx = L + cr + 4;
  const nameW = 112;
  const name = (v('schoolName') || 'Your school’s name').toUpperCase();
  const ns = p.fit(name, 'serifB', small ? 14 : 16.5, nameW, 8, 0.12);
  let y = top + (small ? 4 : 4.6);
  p.text(nx, y, name, { font: 'serifB', size: ns, fill: v('schoolName') ? c.accent : tint(c.accent, 0.45), track: 0.12 });
  if (c.both && v('schoolNameHi')) p.text(nx, (y += small ? 3.9 : 5), v('schoolNameHi'), { font: 'devaB', size: small ? 8.5 : 10, fill: c.accent });
  const under = small ? [[v('address'), v('phone')].filter(Boolean).join('  ·  '), codesLine(c)] : [v('address'), codesLine(c), contactLine(c)];
  for (const l of under.filter(Boolean)) {
    y += small ? 3 : 3.8;
    p.text(nx, y, l, { size: p.fit(l, 'sans', small ? 7 : 7.6, nameW, 5.6), fill: SOFT });
  }
  p.text(R, top + (small ? 4 : 5), 'FEE RECEIPT', { font: 'serifB', size: small ? 13 : 15.5, fill: c.accent, anchor: 'end', track: 0.3 });
  if (c.both) p.text(R, top + (small ? 8.2 : 10), 'शुल्क रसीद', { font: 'devaB', size: small ? 8.5 : 10, fill: c.accent, anchor: 'end' });
  // Which copy this is, as a small tab.
  const tag = c.both ? `${copy[0]}  ${copy[1]}` : copy[0];
  const tw = textWidth(tag, 'sans', 7.2) + 6;
  const ty = top + (c.both ? (small ? 10.4 : 12.4) : small ? 7.4 : 8.6);
  p.rect(R - tw, ty, tw, 4.6, { stroke: tint(c.accent, 0.5), w: 0.18, r: 2.3 });
  p.text(R - tw / 2, ty + 3.15, tag, { size: 7.2, fill: c.accent, anchor: 'middle' });
  y = Math.max(y + (small ? 1.8 : 2.5), top + cr + (small ? 1.4 : 2));
  p.line(L, y, R, y, c.accent, 0.45);
  y += small ? 1.6 : 3;

  y = strip(c, L, R, y, small ? 8.2 : 10.2, [
    { en: 'Receipt number', hi: 'रसीद संख्या', value: v('number'), w: 1.1 },
    { en: 'Date', hi: 'दिनांक', value: formatDate(v('paymentDate')), w: 0.8 },
    { en: v('period') ? 'Fee period' : 'Academic year', hi: v('period') ? 'शुल्क अवधि' : 'शैक्षणिक सत्र', value: v('period') || v('year') || academicYear(v('paymentDate')), w: 1.1 },
  ], { size: small ? 8.8 : 9.4, fill: tint(c.accent, 0.05) });
  y += small ? 3.6 : 5.2;

  label(c, L, y, small && v('parentName') ? `Received from (parent: ${v('parentName')})` : 'Received from', small && v('parentName') ? undefined : 'प्राप्तकर्ता विद्यार्थी');
  const side: [string, string, string][] = [['Class', 'कक्षा', classLabel(v('className')).replace(/^Class\s+/i, '')], ['Admission no.', 'प्रवेश संख्या', v('admissionNo')]].filter((x) => x[2]) as [string, string, string][];
  side.forEach(([en, hi, value], i) => {
    const x = R - (side.length - i) * 38;
    label(c, x, y, en, hi, 36);
    p.text(x, y + 4.7, value, { font: 'sansB', size: p.fit(value, 'sansB', 10, 36, 7) });
  });
  const nmw = R - L - side.length * 38 - 4;
  p.text(L, y + 5.1, v('studentName'), { font: 'serifB', size: p.fit(v('studentName'), 'serifB', small ? 13 : 14.5, nmw), fill: INK });
  y += 5.1;
  if (v('parentName') && !small) {
    y += 4;
    p.text(L, y, `Parent: ${v('parentName')}`, { size: 8.4, fill: SOFT });
  }
  y += small ? 2.4 : 4.4;

  // Fee heads. The receipt is as tall as what it holds: rows close up only when there are many.
  const lines: [string, string, boolean][] = f.heads.map((h) => [h.head || 'Fee', money(h.amount), false]);
  if (f.discount) lines.push(['Less: concession or discount', `- ${money(f.discount)}`, false]);
  if (f.late) lines.push(['Add: late fee', money(f.late), false]);
  const signY = H - (small ? 7.4 : 15.5);
  const need = small ? 24 : 35; // the total, the words, the mode and room to sign
  const row = Math.max(3.4, Math.min(small ? 5.4 : 6.6, (signY - need - y) / (lines.length + 1)));
  const amountX = R - 3;
  p.rect(L, y, R - L, row, { fill: c.accent });
  p.runs(L + 3, y + row * 0.68, [{ t: 'Particulars', font: 'sansB' }, ...(c.both ? [{ t: '  विवरण', font: 'devaB' as const }] : [])], { size: 8, fill: '#FFFFFF' });
  p.runs(amountX, y + row * 0.68, [{ t: 'Amount (₹)', font: 'sansB' }, ...(c.both ? [{ t: '  राशि', font: 'devaB' as const }] : [])], { size: 8, fill: '#FFFFFF', anchor: 'end' });
  const tableTop = y;
  y += row;
  lines.forEach(([head, amount], i) => {
    const z = Math.min(9.4, row * 1.75);
    p.text(L + 3, y + row * 0.68, head, { size: p.fit(head, 'sans', z, R - L - 50, 6.5) });
    p.text(amountX, y + row * 0.68, amount, { size: z, anchor: 'end' });
    y += row;
    if (i < lines.length - 1) p.line(L, y, R, y, tint(INK, 0.18), 0.12);
  });
  p.rect(L, tableTop, R - L, y - tableTop, { stroke: tint(c.accent, 0.6), w: 0.2 });

  // The total, in the one tinted box on the page.
  const th = small ? 8 : 12;
  p.rect(L, y, R - L, th, { fill: tint(c.accent, 0.1), stroke: tint(c.accent, 0.6), w: 0.2 });
  p.runs(L + 3, y + th * 0.64, [{ t: f.balance > 0 ? 'Amount received' : 'Total received', font: 'sansB' }, ...(c.both ? [{ t: '  प्राप्त राशि', font: 'devaB' as const }] : [])], { size: 9.4 });
  p.text(amountX, y + th * 0.7, `₹ ${money(f.paid)}`, { font: 'sansB', size: small ? 13 : 17.5, fill: c.accent, anchor: 'end' });
  y += th + (small ? 3.9 : 5.4);
  p.runs(L, y, [{ t: 'In words  ', font: 'sans', fill: SOFT, z: 0.8 }, { t: rupeesInWords(f.paid), font: 'serifB' }], { size: p.fit(`In words: ${rupeesInWords(f.paid)}`, 'serifB', small ? 9.5 : 10.5, R - L, 7) });
  y += small ? 3.7 : 5.2;
  const mode = v('mode') || 'Cash';
  const paidBy = `Paid by ${mode === 'UPI' ? mode : mode.toLowerCase()}${mode !== 'Cash' && v('transactionId') ? `, number ${v('transactionId')}` : ''}`;
  p.text(L, y, paidBy, { size: small ? 8 : 8.8 });
  if (f.balance > 0) p.text(R, y, `Payable ₹ ${money(f.payable)}.  Balance due ₹ ${money(f.balance)}`, { font: 'sansB', size: 9.4, anchor: 'end' });
  else if (f.balance < 0) p.text(R, y, `Payable ₹ ${money(f.payable)}.  Advance kept ₹ ${money(-f.balance)}`, { font: 'sansB', size: 9.4, anchor: 'end' });

  // Signatures; a stamp box only on a receipt large enough to need one.
  const cashier = { en: 'Received by', hi: 'प्राप्तकर्ता', name: v('cashier') };
  signature(c, L, L + 46, signY, cashier, 8, small);
  const r = small ? 7.5 : 10.5;
  if (c.doc.options.qr) qr(c, 84, signY - 2 * r + 4, 2 * r);
  else seal(c, small ? 110 : 97, signY - r + (small ? 5 : 6), r);
  if (f.paid > STAMP_ABOVE && !small) {
    p.rect(118, signY - 16, 18, 21, { stroke: tint(c.accent, 0.5), w: 0.18, dash: [0.9, 0.9] });
    p.text(127, signY - 6.6, 'Revenue', { size: 6.5, fill: SOFT, anchor: 'middle' });
    p.text(127, signY - 3.8, 'stamp', { size: 6.5, fill: SOFT, anchor: 'middle' });
  }
  const signer = v('signTitle') || 'Accounts office';
  signature(c, R - 50, R, signY, { en: signer, hi: '', name: v('signName'), image: doc.images.signature }, 8, small);
  return p.ops;
}

export function receiptSheet(doc: SheetDoc): Sheet {
  // Three copies leave room for six lines each; a longer bill prints as two.
  const f = receiptFigures(doc.values, doc.rows);
  const long = f.heads.length + (f.discount ? 1 : 0) + (f.late ? 1 : 0) > 6;
  const n = doc.sheet.layout === 'three' && !long ? 3 : doc.sheet.layout === 'one' ? 1 : 2;
  const H = n === 1 ? 148.5 : 297 / n;
  const p = new Pen();
  for (let i = 0; i < n; i++) {
    const dy = i * H;
    p.ops.push(...receipt(doc, H, COPIES[i]).map((o) => (o.k === 'path' ? { ...o, d: shiftPath(o.d, dy) } : { ...o, y: o.y + dy })));
  }
  for (let i = 1; i < n; i++) cutLine(p, i * H);
  return { w: 210, h: n === 1 ? 148.5 : 297, label: `Fee receipt${doc.values.schoolName ? `, ${doc.values.schoolName}` : ''}`, ops: p.ops };
}
