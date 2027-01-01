import { formatDate } from '../words';
import { academicYear, attendancePercent, cardFigures, classLabel } from './data';
import { INK, SOFT, tint, type Run, type Sheet } from './ops';
import { ctxOf, exampleTag, label, letterhead, photo, ring, seal, signature, signer, type SheetDoc } from './parts';

// The report card for a school examination: one A4 page, full to the signature row. One colour, and a bar on every
// subject so a parent sees the strong ones at a glance, with the number always printed beside it.

const n1 = (x: number) => String(Number(x.toFixed(1)));

export function reportCardSheet(doc: SheetDoc): Sheet {
  const c = ctxOf(doc);
  const { p, v } = c;
  const [L, R] = [15, 195];
  const rule = tint(c.accent, 0.5);
  const f = cardFigures(doc.values, doc.rows);

  p.rect(7.5, 7.5, 195, 282, { stroke: c.accent, w: 0.35 });
  exampleTag(c, 105, 4.9);
  let y = letterhead(c, { x0: L, x1: R, y: 13, crest: 22, size: 21.5 });

  // Title band.
  y += 3.2;
  p.rect(L, y, R - L, 11, { fill: tint(c.accent, 0.1) });
  p.runs(L + 4, y + 7.5, [{ t: 'REPORT CARD', font: 'serifB' }, ...(c.both ? [{ t: '   प्रगति पत्र', font: 'devaB' as const }] : [])], { size: 15, fill: c.accent, track: 0.25 });
  const year = v('year') || academicYear(v('issueDate'));
  p.text(R - 4, y + 7, [v('examName'), year].filter(Boolean).join('  ·  '), { font: 'sansB', size: p.fit([v('examName'), year].join('  ·  '), 'sansB', 10.5, 92, 7), fill: c.accent, anchor: 'end' });
  y += 17;

  // The child.
  const ph = Boolean(doc.images.photo || doc.sheet.photoBox);
  const right = ph ? R - 30 : R;
  const top = y - 2;
  label(c, L, y, 'Student', 'विद्यार्थी');
  y += 7.2;
  p.text(L, y, v('studentName'), { font: 'serifB', size: p.fit(v('studentName'), 'serifB', 20, right - L), fill: c.accent });
  y += 3;
  p.line(L, y, right, y, rule, 0.22);
  y += 4.6;
  const facts: [string, string, string][] = (
    [
      ['Class and section', 'कक्षा', [classLabel(v('className')).replace(/^Class\s+/i, ''), v('section')].filter(Boolean).join(' ')],
      ['Roll number', 'अनुक्रमांक', v('rollNo')],
      ['Admission number', 'प्रवेश संख्या', v('admissionNo')],
      ['Date of birth', 'जन्म तिथि', formatDate(v('dob'))],
      ['Parent or guardian', 'अभिभावक', v('parentName')],
      ['Date of issue', 'जारी करने की तिथि', formatDate(v('issueDate'))],
    ] as [string, string, string][]
  ).filter((x) => x[2]);
  const cw = (right - L) / 3;
  facts.forEach(([en, hi, value], i) => {
    const x = L + (i % 3) * cw;
    const yy = y + Math.floor(i / 3) * 11;
    label(c, x, yy, en, hi, cw - 4, 7.6);
    p.text(x, yy + 4.9, value, { font: 'sansB', size: p.fit(value, 'sansB', 10.5, cw - 5, 7) });
  });
  y += Math.ceil(facts.length / 3) * 11;
  if (ph) {
    photo(c, R - 25, top, 25, 31);
    y = Math.max(y, top + 35);
  }

  // Three figures, large.
  const att = attendancePercent(v('attendance'));
  const box = 23;
  const cards: { en: string; hi: string; big: string; small: string; share?: number }[] = [
    { en: 'Percentage', hi: 'प्रतिशत', big: f.complete ? `${n1(f.percent)}%` : '', small: f.complete ? `${n1(f.total)} of ${n1(f.max)} marks` : 'Marks not complete', share: f.complete ? f.percent / 100 : 0 },
    { en: 'Overall grade', hi: 'कुल ग्रेड', big: f.complete ? f.grade : '', small: f.complete ? f.result : '' },
    ...(v('attendance') ? [{ en: 'Attendance', hi: 'उपस्थिति', big: att !== null ? `${n1(att)}%` : v('attendance'), small: att !== null && !/^\d+(\.\d+)?%$/.test(v('attendance')) ? v('attendance') : '', share: att !== null ? att / 100 : undefined }] : []),
  ];
  const gap = 5;
  const bw = (R - L - gap * (cards.length - 1)) / cards.length;
  cards.forEach((k, i) => {
    const x = L + i * (bw + gap);
    p.rect(x, y, bw, box, { stroke: rule, w: 0.2, r: 1.6, fill: '#FFFFFF' });
    const ringW = k.share !== undefined ? 19 : 0;
    if (k.share !== undefined) ring(p, x + bw - 11.5, y + box / 2, 7, k.share, c.accent);
    label(c, x + 4, y + 5.6, k.en, k.hi, bw - ringW - 5, 7.8);
    p.text(x + 4, y + 14.2, k.big, { font: 'serifB', size: p.fit(k.big, 'serifB', 24, bw - ringW - 6, 12), fill: c.accent });
    if (k.small) {
      const lines = p.wrap([{ t: k.small, font: 'sans' }], 7.4, bw - ringW - 5).slice(0, 2);
      lines.forEach((l, j) => p.runs(x + 4, y + (lines.length > 1 ? 18.1 : 19.2) + j * 3, l, { size: 7.4, fill: SOFT }));
    }
  });
  y += box + 6;

  // Marks.
  const co = (doc.rows.coscholastic ?? []).filter((r) => (r.area ?? '').trim() && (r.coGrade ?? '').trim());
  const remarks: [string, string, string][] = (
    [
      ['Strength', 'विशेषता', v('teacherRemarks')],
      ['Next step', 'अगला कदम', v('nextStep')],
      ['Principal', 'प्रधानाचार्य', v('principalRemarks')],
    ] as [string, string, string][]
  ).filter((x) => x[2]);
  const SIGN = 269;
  const lower = co.length || remarks.length ? 47 : 6;
  const rows = f.subjects.length;
  const rh = Math.max(5.2, Math.min(9.6, (SIGN - 24 - lower - y) / (rows + 2.1)));
  const cols = f.hasPractical
    ? [{ t: 'Written', h: 'लिखित', x: 128 }, { t: 'Practical', h: 'प्रायोगिक', x: 145.5 }, { t: 'Out of', h: 'पूर्णांक', x: 161 }, { t: 'Marks', h: 'प्राप्तांक', x: 177 }, { t: 'Grade', h: 'ग्रेड', x: 192 }]
    : [{ t: 'Out of', h: 'पूर्णांक', x: 146 }, { t: 'Marks', h: 'प्राप्तांक', x: 169 }, { t: 'Grade', h: 'ग्रेड', x: 191 }];
  const barX = L + 52;
  const barW = cols[0].x - 15 - barX;
  const tableTop = y;
  const hh = c.both ? Math.max(rh, 9) : rh;
  p.rect(L, y, R - L, hh, { fill: c.accent });
  const headY = y + hh * (c.both ? 0.42 : 0.64);
  p.text(L + 3, headY, 'Subject', { font: 'sansB', size: 8.2, fill: '#FFFFFF' });
  if (c.both) p.text(L + 3, headY + 3.5, 'विषय', { font: 'deva', size: 7.4, fill: '#FFFFFF' });
  for (const k of cols) {
    p.text(k.x, headY, k.t, { font: 'sansB', size: 8.2, fill: '#FFFFFF', anchor: 'end' });
    if (c.both) p.text(k.x, headY + 3.5, k.h, { font: 'deva', size: 7.4, fill: '#FFFFFF', anchor: 'end' });
  }
  y += hh;
  const num = (x: number) => (Number.isFinite(x) ? n1(x) : '');
  f.subjects.forEach((s, i) => {
    const base = y + rh * 0.64;
    if (i % 2) p.rect(L, y, R - L, rh, { fill: tint(c.accent, 0.035) });
    p.text(L + 3, base, s.subject, { font: 'sansB', size: p.fit(s.subject, 'sansB', Math.min(9.8, rh * 1.5), 46, 6.5) });
    const bh = 2.1;
    p.rect(barX, y + (rh - bh) / 2, barW, bh, { fill: tint(c.accent, 0.13), r: bh / 2 });
    if (s.percent > 3) p.rect(barX, y + (rh - bh) / 2, (barW * Math.min(100, s.percent)) / 100, bh, { fill: c.accent, r: bh / 2 });
    const cells = f.hasPractical ? [num(s.theory), num(s.practical), num(s.max), s.absent ? 'AB' : num(s.total), s.grade] : [num(s.max), s.absent ? 'AB' : num(s.total), s.grade];
    cells.forEach((t, j) => p.text(cols[j].x, base, t, { font: j >= cells.length - 2 ? 'sansB' : 'sans', size: Math.min(9.8, rh * 1.5), anchor: 'end' }));
    y += rh;
    p.line(L, y, R, y, tint(INK, 0.16), 0.12);
  });
  const th = rh * 1.1;
  p.rect(L, y, R - L, th, { fill: tint(c.accent, 0.1) });
  p.runs(L + 3, y + th * 0.64, [{ t: 'Total', font: 'sansB' }, ...(c.both ? [{ t: '  योग', font: 'devaB' as const }] : [])], { size: 10, fill: c.accent });
  const tail = cols.slice(-3);
  [num(f.max), num(f.total), f.complete ? f.grade : ''].forEach((t, j) => p.text(tail[j].x, y + th * 0.64, t, { font: 'sansB', size: 10.5, fill: c.accent, anchor: 'end' }));
  y += th;
  p.rect(L, tableTop, R - L, y - tableTop, { stroke: rule, w: 0.2 });
  y += 6.5;

  // Co-scholastic grades and remarks, side by side.
  const bottom = SIGN - 23;
  const both = co.length > 0 && remarks.length > 0;
  const leftW = both ? 74 : R - L;
  const heading = (x: number, w: number, en: string, hi: string) => {
    p.runs(x, y, [{ t: en, font: 'sansB' }, ...(c.both ? [{ t: `  ${hi}`, font: 'devaB' as const }] : [])], { size: 8.6, fill: c.accent });
    p.line(x, y + 1.7, x + w, y + 1.7, c.accent, 0.25);
  };
  if (co.length) {
    heading(L, leftW, 'Beyond the classroom', 'सह-शैक्षिक गतिविधियाँ');
    const step = Math.min(6.6, (bottom - y - 4) / co.length);
    co.forEach((r, i) => {
      const yy = y + 6.4 + i * step;
      p.text(L, yy, r.area.trim(), { size: p.fit(r.area.trim(), 'sans', 9, leftW - 14, 6.5) });
      p.text(L + leftW, yy, r.coGrade.trim(), { font: 'sansB', size: 9.4, anchor: 'end' });
      p.line(L, yy + 1.9, L + leftW, yy + 1.9, tint(INK, 0.16), 0.12);
    });
  }
  if (remarks.length) {
    const x = both ? L + leftW + 8 : L;
    const w = R - x;
    heading(x, w, 'Remarks', 'टिप्पणी');
    let yy = y + 6.6;
    for (const [en, hi, t] of remarks) {
      const lead: Run[] = [{ t: `${en}${c.both ? '' : ': '}`, font: 'sansB', fill: INK }, ...(c.both ? [{ t: ` ${hi}: `, font: 'devaB' as const, fill: INK }] : [])];
      yy = p.para(x, yy, w, [...lead, { t, font: 'serif' }], { size: 10, lead: 4.6, maxLines: 3 }) + 1.7;
    }
  }

  // Scale, date, signatures.
  const scale = f.bands ? f.bands.map((b, i) => (i === 0 ? `${b.grade} ${b.min} and above` : `${b.grade} ${b.min}`)).join('   ') : '';
  const note = `Grade scale, lowest percentage: ${scale}.   Pass mark ${n1(f.passMark)}%.${f.subjects.some((s) => s.absent) ? '   AB means absent.' : ''}`;
  p.text(105, 283.6, note, { size: p.fit(note, 'sans', 7.2, 182, 5.5), fill: SOFT, anchor: 'middle' });
  const w = 40;
  signature(c, L, L + w, SIGN, { en: 'Class teacher', hi: 'कक्षा अध्यापक', name: v('teacherName') }, 8);
  signature(c, 68, 68 + w - 4, SIGN, { en: 'Parent', hi: 'अभिभावक' }, 8);
  seal(c, 125, SIGN - 6, 11);
  signature(c, R - w - 6, R, SIGN, signer(c), 8);
  return { w: 210, h: 297, label: `Report card${v('schoolName') ? `, ${v('schoolName')}` : ''}`, ops: p.ops };
}

