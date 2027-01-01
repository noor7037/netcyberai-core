import { dateInWords, formatDate } from '../words';
import { transferLines } from './data';
import { INK, SOFT, tint, type Run, type Sheet } from './ops';
import { border, ctxOf, exampleTag, label, letterhead, seal, signature, signer, strip, title, watermark, type Cell, type SheetDoc } from './parts';

// The transfer certificate: one A4 page that is full to the signature row whichever layout is chosen.
export function transferSheet(doc: SheetDoc): Sheet {
  const c = ctxOf(doc);
  const { p, v } = c;
  const [L, R, W, H] = [19, 191, 210, 297];
  const groups = transferLines(doc.values, doc.sheet.layout);

  border(p, W, H, c.accent);
  watermark(c, 105, 178, 50);
  exampleTag(c, 105, 4.6);
  let y = letterhead(c, { x0: L, x1: R, y: 16, crest: 24, size: 24 });
  y = title(c, 105, y + 9.8, 'Transfer Certificate', 'स्थानांतरण प्रमाण पत्र', 18) + 4.6;

  const cells: Cell[] = [
    { en: 'TC number', hi: 'क्रमांक', value: v('number') },
    { en: 'Admission number', hi: 'प्रवेश संख्या', value: v('admissionNo') },
    ...(v('pen') ? [{ en: 'PEN', value: v('pen') }] : []),
    { en: 'Date of issue', hi: 'जारी करने की तिथि', value: formatDate(v('issueDate')) },
  ];
  y = strip(c, L, R, y, 11, cells) + 6.2;

  // The child, largest on the page.
  label(c, L, y, 'Name of the student', 'विद्यार्थी का नाम');
  y += 7.2;
  p.text(L, y, v('studentName'), { font: 'serifB', size: p.fit(v('studentName'), 'serifB', 21, R - L), fill: c.accent });
  p.line(L, y + 2.4, R, y + 2.4, tint(c.accent, 0.55), 0.25);
  y += 6.8;
  const half = (R - L - 6) / 2;
  const fact = (x: number, yy: number, en: string, hi: string, value: string, w = half) => {
    label(c, x, yy, en, hi, w);
    if (value) p.text(x, yy + 4.9, value, { font: 'sansB', size: p.fit(value, 'sansB', 11, w, 7) });
    p.line(x, yy + 6.7, x + w, yy + 6.7, tint(INK, 0.28), 0.14);
  };
  const mother = v('motherName') || (doc.sheet.layout === 'cbse' ? 'Not recorded' : '');
  fact(L, y, 'Father’s or guardian’s name', 'पिता या अभिभावक का नाम', v('fatherName'), mother ? half : R - L);
  if (mother) fact(L + half + 6, y, 'Mother’s name', 'माता का नाम', mother);
  y += 10.9;
  fact(L, y, 'Date of birth, in figures', 'जन्म तिथि, अंकों में', formatDate(v('dob')), half * 0.62);
  fact(L + half * 0.62 + 6, y, 'In words', 'शब्दों में', dateInWords(v('dob')), R - L - half * 0.62 - 6);
  y += 12.4;

  // The numbered lines share whatever height is left above the certifying sentence.
  const FOOT = 242.5;
  const valueX = L + 76;
  const size = 10.2;
  const rows = groups.flatMap((g) => g.lines.map((l) => p.wrap([{ t: l.value, font: 'sansB' }] as Run[], size, R - valueX).slice(0, 3)));
  const extra = rows.reduce((a, r) => a + (r.length - 1) * 4.3, 0);
  // Each group is a heading, then its rows; a short certificate opens up instead of leaving the foot empty.
  const room = FOOT - y - extra;
  const pitch = Math.max(4.9, Math.min(13, (room + 3.1 - groups.length * 5.2) / (rows.length + groups.length * 0.55 - 0.56)));
  let no = 0;
  for (const g of groups) {
    p.runs(L, y, [{ t: g.en.toUpperCase(), font: 'sansB' }, ...(c.both ? [{ t: `   ${g.hi}`, font: 'devaB' as const }] : [])], { size: 7.8, fill: c.accent, track: 0.12 });
    p.line(L, y + 1.5, R, y + 1.5, c.accent, 0.25);
    y += 2.1 + pitch * 0.66;
    for (const l of g.lines) {
      const lines = rows[no];
      no += 1;
      p.text(L, y, `${no}.`, { size: 8.2, fill: SOFT });
      label(c, L + 7, y, l.en, l.hi, valueX - L - 9, 8.5);
      const blank = l.value === 'Not recorded' || l.value === 'Nil';
      lines.forEach((ln, i) => p.runs(valueX, y + i * 4.3, blank ? ln.map((r) => ({ ...r, font: 'sans' as const })) : ln, { size, fill: blank ? SOFT : INK }));
      y += (lines.length - 1) * 4.3;
      p.line(L + 7, y + pitch * 0.33, R, y + pitch * 0.33, tint(INK, 0.2), 0.12);
      y += pitch;
    }
    y += 3.1 - pitch * 0.11;
  }

  p.text(105, 249, 'Certified that the details above agree with the records of the school.', { font: 'serifI', size: 11.5, anchor: 'middle' });
  if (c.both) p.text(105, 253.5, 'प्रमाणित किया जाता है कि उपर्युक्त विवरण विद्यालय के अभिलेख के अनुसार है।', { font: 'deva', size: 8.2, anchor: 'middle', fill: SOFT });

  const base = 276;
  signature(c, L, L + 36, base, { en: 'Prepared by', hi: 'तैयारकर्ता', name: v('preparedBy') }, 8.2);
  signature(c, L + 42, L + 78, base, { en: 'Checked by', hi: 'जाँचकर्ता', name: v('checkedBy') }, 8.2);
  seal(c, 118, 270, 12.5);
  signature(c, 138, R, base, signer(c));
  return { w: W, h: H, label: `Transfer certificate${v('schoolName') ? `, ${v('schoolName')}` : ''}`, ops: p.ops };
}
