import { ORIENTATION, cardDate, cardSizeMm, cardsPerA4, type IdCardStudent, type IdCardTemplate } from '@/lib/students/id-card';
import type { CertImage } from '../definitions';
import { INK, Pen, SOFT, moved, safeAccent, textWidth, tint, type Sheet } from './ops';
import { initials } from './parts';

// Student identity cards at the bank-card size (the school app's own sizes, designs and student facts,
// src/lib/students/id-card.ts), a whole class to an A4 page, ready to cut. No QR code: nothing is stored here, so a code
// would have nothing to open. A parent's phone is on the back only.

export const SHEET_DESIGNS = [
  { id: 'classic', name: 'Classic', note: 'Lying flat, school name across the top' },
  { id: 'band', name: 'Side band', note: 'Lying flat, photo on a coloured band' },
  { id: 'lanyard', name: 'Upright', note: 'For a lanyard or a clip' },
] as const satisfies readonly { id: IdCardTemplate; name: string; note: string }[];
export type SheetDesign = (typeof SHEET_DESIGNS)[number]['id'];

export interface CardSchool {
  name: string;
  address: string;
  phone: string;
  accent: string;
  session: string;
  validTill: string; // yyyy-mm-dd
  signTitle: string;
  logo?: CertImage;
  signature?: CertImage;
}

// An invented student says so on the card itself, in the photo's place.
export const EXAMPLE_ID = 'example';

const WHITE = '#FFFFFF';
const f2 = (n: number) => Number(n.toFixed(2));
// A block whose top corners are round and whose foot is square, or the other way up.
function cap(p: Pen, x: number, y: number, w: number, h: number, r: number, fill: string, foot = false) {
  const k = r * 0.4477;
  const [t, b] = foot ? [y + h, y] : [y, y + h];
  const s = foot ? -1 : 1;
  p.path(`M${f2(x)} ${f2(b)}V${f2(t + s * r)}C${f2(x)} ${f2(t + s * k)} ${f2(x + k)} ${f2(t)} ${f2(x + r)} ${f2(t)}H${f2(x + w - r)}C${f2(x + w - k)} ${f2(t)} ${f2(x + w)} ${f2(t + s * k)} ${f2(x + w)} ${f2(t + s * r)}V${f2(b)}Z`, { fill });
}

function badge(p: Pen, s: CardSchool, accent: string, cx: number, cy: number, r: number) {
  p.circle(cx, cy, r, { fill: WHITE, stroke: tint(accent, 0.5), w: 0.12 });
  if (s.logo) return p.image(cx - r * 0.78, cy - r * 0.78, r * 1.56, r * 1.56, s.logo.src);
  const ini = initials(s.name) || 'S';
  p.text(cx, cy + r * 0.3, ini, { font: 'serifB', size: p.fit(ini, 'serifB', r * 2.6, r * 1.5, 3), fill: accent, anchor: 'middle' });
}

function face(p: Pen, st: IdCardStudent, accent: string, x: number, y: number, w: number, h: number) {
  p.rect(x, y, w, h, { fill: WHITE, stroke: tint(accent, 0.55), w: 0.25 });
  if (st.photoUrl) return p.image(x, y, w, h, st.photoUrl);
  p.text(x + w / 2, y + h / 2 + 0.8, st.studentId === EXAMPLE_ID ? 'EXAMPLE' : 'Photo', { size: 6.5, fill: SOFT, anchor: 'middle' });
}

// The school's name in white, on one line or two.
function school(p: Pen, name: string, x: number, y: number, w: number, size: number, anchor: 'start' | 'middle' = 'start'): number {
  const t = name.toUpperCase();
  let z = size;
  let lines = p.wrap([{ t, font: 'serifB' }], z, w);
  while (z > 4.5 && (lines.length > 2 || lines.some((l) => textWidth(l.map((r) => r.t).join(''), 'serifB', z) > w))) {
    z -= 0.25;
    lines = p.wrap([{ t, font: 'serifB' }], z, w);
  }
  const lead = z * 0.3528 * 1.08;
  lines.forEach((l, i) => p.runs(anchor === 'middle' ? x + w / 2 : x, y + (i - (lines.length - 1) / 2) * lead, l, { size: z, fill: WHITE, anchor }));
  return ((lines.length - 1) / 2) * lead;
}

type Fact = [string, string];
const facts = (st: IdCardStudent, withClass: boolean): Fact[] =>
  (
    [
      ['Class', withClass ? st.classLabel : null],
      ['Roll number', st.rollNo],
      ['Admission no.', st.admissionNo],
      ['Date of birth', cardDate(st.dob, 'en')],
      ['Blood group', st.bloodGroup],
    ] as [string, string | null][]
  ).filter((x): x is Fact => Boolean(x[1]));

function pairs(p: Pen, list: Fact[], x: number, y: number, w: number, step = 6.4) {
  const col = w / 2;
  list.forEach(([k, v], i) => {
    const xx = x + (i % 2) * col;
    const yy = y + Math.floor(i / 2) * step;
    p.text(xx, yy, k, { size: 5, fill: SOFT });
    p.text(xx, yy + 2.9, v, { font: 'sansB', size: p.fit(v, 'sansB', 7, col - 1.2, 4.6) });
  });
}

function sign(p: Pen, s: CardSchool, x0: number, x1: number, y: number) {
  if (s.signature) p.image(x0, y - 5.4, x1 - x0, 5, s.signature.src);
  p.line(x0, y, x1, y, INK, 0.15);
  p.text((x0 + x1) / 2, y + 2.3, s.signTitle || 'Principal', { size: 5, fill: SOFT, anchor: 'middle' });
}
const validity = (s: CardSchool) => (s.validTill ? `Valid till ${cardDate(s.validTill, 'en')}` : s.session ? `Session ${s.session}` : '');

function front(t: SheetDesign, st: IdCardStudent, s: CardSchool, accent: string): Pen {
  const p = new Pen();
  const { width: W, height: H } = cardSizeMm(t);
  p.rect(0, 0, W, H, { fill: WHITE, r: 3 });
  const schoolName = s.name || 'Your school’s name';

  if (t === 'classic') {
    cap(p, 0, 0, W, 13.6, 3, accent);
    badge(p, s, accent, 8.6, 6.8, 4.9);
    const grow = school(p, schoolName, 15.6, s.address ? 5.9 : 7.6, W - 19, 9.6);
    if (s.address) p.text(15.6, 10.6 + grow * 0.7, s.address, { size: p.fit(s.address, 'sans', 5.2, W - 19, 3.8), fill: '#E8ECF4' });
    p.rect(0, 13.6, W, 4.4, { fill: tint(accent, 0.12) });
    p.text(4, 16.7, 'STUDENT IDENTITY CARD', { font: 'sansB', size: 5.6, fill: accent, track: 0.28 });
    if (s.session) p.text(W - 4, 16.7, s.session, { font: 'sansB', size: 5.8, fill: accent, anchor: 'end' });
    face(p, st, accent, 4, 21, 20, 25);
    p.text(27.4, 24.4, st.name, { font: 'serifB', size: p.fit(st.name, 'serifB', 11, W - 31, 6), fill: accent });
    p.line(27.4, 26, W - 4, 26, tint(accent, 0.4), 0.15);
    pairs(p, facts(st, true), 27.4, 28.7, W - 31, 6);
    p.text(4, 50.2, validity(s), { size: 5.2, fill: SOFT });
    sign(p, s, W - 28, W - 4, 48.6);
  } else if (t === 'band') {
    // The coloured side, round on its outer corners only.
    const bw = 27;
    const k = 3 * 0.4477;
    p.path(`M${bw} 0H3C${f2(k)} 0 0 ${f2(k)} 0 3V${f2(H - 3)}C0 ${f2(H - k)} ${f2(k)} ${H} 3 ${H}H${bw}Z`, { fill: accent });
    face(p, st, accent, 3.5, 7, 20, 25);
    if (st.classLabel) {
      p.rect(3.5, 35.4, 20, 6, { fill: WHITE, r: 3 });
      const cl = /^\d|^[IVX]+\b/.test(st.classLabel) ? `Class ${st.classLabel}` : st.classLabel;
      p.text(13.5, 39.3, cl, { font: 'sansB', size: p.fit(cl, 'sansB', 7.4, 18, 4.6), fill: accent, anchor: 'middle' });
    }
    if (s.session) p.text(13.5, 47.6, s.session, { font: 'sansB', size: 6, fill: WHITE, anchor: 'middle' });
    const x = bw + 4;
    badge(p, s, accent, x + 4, 8.4, 4);
    const nameW = W - x - 9.6 - 3.5;
    const lines = p.wrap([{ t: schoolName.toUpperCase(), font: 'serifB' }], p.fit(schoolName.toUpperCase(), 'serifB', 8.4, nameW * 1.75, 5), nameW).slice(0, 2);
    const z = p.fit(schoolName.toUpperCase(), 'serifB', 8.4, nameW * 1.75, 5);
    lines.forEach((l, i) => p.runs(x + 9.6, 8.2 + (i - (lines.length - 1) / 2) * 3.1 + (s.address ? 0 : 1), l, { size: z, fill: accent }));
    if (s.address) p.text(x + 9.6, 11.4 + (lines.length - 1) * 1.5, s.address, { size: p.fit(s.address, 'sans', 4.8, nameW, 3.6), fill: SOFT });
    p.line(x, 15.2, W - 4, 15.2, tint(accent, 0.4), 0.15);
    p.text(x, 18.8, 'STUDENT IDENTITY CARD', { font: 'sansB', size: 5, fill: SOFT, track: 0.25 });
    p.text(x, 24.2, st.name, { font: 'serifB', size: p.fit(st.name, 'serifB', 11.5, W - x - 4, 6), fill: accent });
    pairs(p, facts(st, false), x, 29, W - x - 4, 6.4);
    p.text(x, 50.2, s.validTill ? validity(s) : '', { size: 5.2, fill: SOFT });
    sign(p, s, W - 26, W - 4, 48.6);
  } else {
    cap(p, 0, 0, W, 31, 3, accent);
    // Where the clip or the punch goes.
    p.rect(W / 2 - 6.5, 2.6, 13, 2.6, { fill: WHITE, r: 1.3 });
    badge(p, s, accent, 8.4, 12.6, 4.4);
    school(p, schoolName, 14.6, s.address ? 11.9 : 13.4, W - 18, 8.2);
    if (s.address) {
      const ad = p.wrap([{ t: s.address, font: 'sans' }], 4.6, W - 18).slice(0, 1);
      p.runs(14.6, 16.4, ad[0], { size: p.fit(s.address, 'sans', 4.6, W - 18, 3.4), fill: '#E8ECF4' });
    }
    face(p, st, accent, W / 2 - 11, 19.4, 22, 27.5);
    p.text(W / 2, 52, st.name, { font: 'serifB', size: p.fit(st.name, 'serifB', 11.5, W - 7, 6), fill: accent, anchor: 'middle' });
    if (st.classLabel) {
      const cl = /^\d|^[IVX]+\b/.test(st.classLabel) ? `Class ${st.classLabel}` : st.classLabel;
      const w = Math.min(W - 10, textWidth(cl, 'sansB', 7) + 6);
      p.rect(W / 2 - w / 2, 53.8, w, 4.8, { fill: tint(accent, 0.12), r: 2.4 });
      p.text(W / 2, 57.1, cl, { font: 'sansB', size: p.fit(cl, 'sansB', 7, w - 3, 4.6), fill: accent, anchor: 'middle' });
    }
    pairs(p, facts(st, false), 5, 62.2, W - 9, 6.2);
    if (s.validTill) p.text(W / 2, H - 9, validity(s), { size: 5, fill: SOFT, anchor: 'middle' });
    cap(p, 0, H - 7, W, 7, 3, accent, true);
    p.text(W / 2, H - 2.6, ['STUDENT IDENTITY CARD', s.session].filter(Boolean).join('   '), { font: 'sansB', size: 5, fill: WHITE, anchor: 'middle', track: 0.15 });
  }
  p.rect(0, 0, W, H, { stroke: tint(INK, 0.35), w: 0.12, r: 3 });
  return p;
}

function back(t: SheetDesign, st: IdCardStudent, s: CardSchool, accent: string): Pen {
  const p = new Pen();
  const { width: W, height: H } = cardSizeMm(t);
  const tall = ORIENTATION[t] === 'portrait';
  p.rect(0, 0, W, H, { fill: WHITE, r: 3 });
  const band = tall ? 12 : 9.5;
  cap(p, 0, 0, W, band, 3, accent);
  school(p, s.name || 'Your school’s name', 4, band / 2 + 1.1, W - 8, tall ? 8 : 8.8, 'middle');
  let y = band + 5;
  p.text(4, y, 'If found, please return to', { size: 5.4, fill: SOFT });
  y += 3.4;
  for (const l of p.wrap([{ t: [s.name, s.address].filter(Boolean).join(', ') || 'The school office', font: 'sans' }], 6.2, W - 8).slice(0, 4)) {
    p.runs(4, y, l, { size: 6.2 });
    y += 2.9;
  }
  if (s.phone) p.text(4, y, `Phone ${s.phone}`, { font: 'sansB', size: p.fit(`Phone ${s.phone}`, 'sansB', 6.4, W - 8, 4.6) });
  y += 4.6;
  p.line(4, y, W - 4, y, tint(accent, 0.4), 0.15);
  y += 4.2;
  p.text(4, y, 'Student', { size: 5.2, fill: SOFT });
  const who = [st.name, st.classLabel ? `Class ${st.classLabel}` : ''].filter(Boolean).join(', ');
  p.text(4, y + 3.3, who, { font: 'sansB', size: p.fit(who, 'sansB', 7, W - 8, 4.6) });
  if (st.guardianPhone) {
    const [px, py] = tall ? [4, y + 7.6] : [W / 2 + 4, y];
    p.text(px, py, 'Parent’s phone', { size: 5.2, fill: SOFT });
    p.text(px, py + 3.3, st.guardianPhone, { font: 'sansB', size: p.fit(st.guardianPhone, 'sansB', 7.4, tall ? W - 8 : W / 2 - 8, 5) });
  }
  p.text(4, H - 4, validity(s), { size: 5.2, fill: SOFT });
  sign(p, s, W - (tall ? 24 : 30), W - 4, H - 6);
  p.rect(0, 0, W, H, { stroke: tint(INK, 0.35), w: 0.12, r: 3 });
  return p;
}

const GAP = 4;
export const perPage = (t: SheetDesign) => {
  const { columns, rows } = cardsPerA4(t);
  return columns * rows;
};

// The cards on A4 pages. With backs, every page of fronts is followed by its backs, turned left to right, so they meet
// when the sheet is printed on both sides along its long edge.
export function idCardSheets(t: SheetDesign, students: readonly IdCardStudent[], s: CardSchool, o: { backs?: boolean; example?: boolean } = {}): Sheet[] {
  const { columns, rows } = cardsPerA4(t);
  const { width: W, height: H } = cardSizeMm(t);
  const accent = safeAccent(s.accent);
  const x0 = (210 - columns * W - (columns - 1) * GAP) / 2;
  const y0 = (297 - rows * H - (rows - 1) * GAP) / 2;
  const n = columns * rows;
  const out: Sheet[] = [];
  const page = (list: readonly IdCardStudent[], draw: typeof front, turned: boolean, side: string) => {
    const p = new Pen();
    list.forEach((st, i) => {
      const c = i % columns;
      p.ops.push(...moved(draw(t, st, s, accent).ops, y0 + Math.floor(i / columns) * (H + GAP), x0 + (turned ? columns - 1 - c : c) * (W + GAP)));
    });
    const foot = [o.example ? 'Example cards, not real students.' : '', 'Print at 100 percent, actual size. Cut along the outline.', side].filter(Boolean).join('  ');
    p.text(105, 292.5, foot, { size: 7, fill: SOFT, anchor: 'middle' });
    out.push({ w: 210, h: 297, label: `Student identity cards, page ${out.length + 1}`, ops: p.ops });
  };
  for (let i = 0; i < Math.max(1, students.length); i += n) {
    const list = students.slice(i, i + n);
    page(list, front, false, o.backs ? 'Front' : '');
    if (o.backs) page(list, back, true, 'Back');
  }
  return out;
}
