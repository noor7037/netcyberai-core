import QRCode from 'qrcode';
import type { CertDef, CertDoc, CertImage } from '../definitions';
import { formatDate } from '../words';
import { val } from './data';
import { INK, Pen, SOFT, arc, safeAccent, textWidth, tint, type Run } from './ops';

// The pieces every document shares: the letterhead, the fine engraved lines, the border, the strip of facts and the
// signature row. Each takes a pen and millimetres; none knows which document it is on.

export type SheetLang = 'en' | 'both';
export interface SheetOptions {
  layout: string;
  lang: SheetLang;
  accent: string;
  example?: boolean; // prints an "Example" tag, so a page with invented details can never pass as a real one
  photoBox?: boolean;
}
export type SheetDoc = CertDoc & { sheet: SheetOptions; images: CertDoc['images'] & { photo?: CertImage } };

export interface Ctx {
  p: Pen;
  doc: SheetDoc;
  v: (id: string) => string;
  accent: string;
  both: boolean;
}
export function ctxOf(doc: SheetDoc): Ctx {
  return { p: new Pen(), doc, v: (id) => val(doc.values, id), accent: safeAccent(doc.sheet.accent), both: doc.sheet.lang === 'both' };
}

// A page that is not one of the certificates (a form, a fee card) uses the same letterhead, seal and signature.
export function schoolCtx(values: Record<string, string>, images: SheetDoc['images'], sheet: SheetOptions, docTitle: string): Ctx {
  const def: CertDef = { type: 'bonafide', slug: '', name: docTitle, docTitle, numberField: '', personField: '', fields: [], templates: [] };
  return ctxOf({ def, template: 'classic', values, rows: {}, images, options: { stampBox: true, qr: false }, sheet });
}

// ---- engraved lines ----------------------------------------------------------------

const f2 = (n: number) => Number(n.toFixed(2));

// A sine line as curves, whole half-waves only so that it ends on its own axis.
function wave(x0: number, x1: number, y: number, amp: number, half: number, flip: boolean, vertical = false): string {
  const n = Math.max(1, Math.round((x1 - x0) / half));
  const h = (x1 - x0) / n;
  const pt = (a: number, b: number) => (vertical ? `${f2(b)} ${f2(a)}` : `${f2(a)} ${f2(b)}`);
  let d = `M${pt(x0, y)}`;
  for (let i = 0; i < n; i++) {
    const s = (i % 2 === 0) !== flip ? -1 : 1;
    const c = y + s * amp * 1.3333;
    const a = x0 + i * h;
    d += `C${pt(a + h * 0.3642, c)} ${pt(a + h * 0.6358, c)} ${pt(a + h, y)}`;
  }
  return d;
}

// The band under a letterhead: two strong rules with interlaced waves between them.
export function waveBand(p: Pen, x0: number, x1: number, y: number, accent: string, amp = 0.9) {
  const ink = tint(accent, 0.55);
  p.line(x0, y, x1, y, accent, 0.45);
  const mid = y + 0.9 + amp;
  for (const [a, flip] of [[amp, false], [amp, true], [amp * 0.5, false], [amp * 0.5, true]] as const) p.path(wave(x0, x1, mid, a, 2.6, flip), { stroke: ink, w: 0.11 });
  p.line(x0, mid + amp + 0.7, x1, mid + amp + 0.7, accent, 0.18);
  return mid + amp + 0.7;
}

// A certificate's border: two fine lines with a woven line between them, and a small mark in each corner.
export function border(p: Pen, w: number, h: number, accent: string, inset = 7.5) {
  const band = 3.2;
  const a = inset;
  const b = inset + band;
  const ink = tint(accent, 0.5);
  p.rect(a, a, w - 2 * a, h - 2 * a, { stroke: accent, w: 0.42 });
  p.rect(b, b, w - 2 * b, h - 2 * b, { stroke: accent, w: 0.16 });
  const c = a + band / 2;
  for (const flip of [false, true]) {
    for (const y of [c, h - c]) p.path(wave(b, w - b, y, 1.05, 3, flip), { stroke: ink, w: 0.13 });
    for (const x of [c, w - c]) p.path(wave(b, h - b, x, 1.05, 3, flip, true), { stroke: ink, w: 0.13 });
  }
  for (const x of [a, w - b]) for (const y of [a, h - b]) {
    p.rect(x, y, band, band, { stroke: accent, w: 0.16, fill: '#FFFFFF' });
    const m = [x + band / 2, y + band / 2];
    p.path(`M${f2(m[0])} ${f2(m[1] - 1)}L${f2(m[0] + 1)} ${f2(m[1])}L${f2(m[0])} ${f2(m[1] + 1)}L${f2(m[0] - 1)} ${f2(m[1])}Z`, { fill: accent });
  }
}

// A woven rosette, faint enough to read through and to fade on a photocopy.
export function rosette(p: Pen, cx: number, cy: number, r: number, accent: string, strength = 0.1) {
  const ink = tint(accent, strength);
  for (const [scale, petals, depth] of [[1, 12, 0.16], [0.66, 12, 0.2]] as const) {
    for (let k = 0; k < 4; k++) {
      const pts = Array.from({ length: 216 }, (_, i) => {
        const t = (i / 216) * 2 * Math.PI;
        const q = r * scale * (1 - depth + depth * Math.sin(petals * t + (k * Math.PI) / 2));
        return `${f2(cx + q * Math.cos(t))} ${f2(cy + q * Math.sin(t))}`;
      });
      p.path(`M${pts.join('L')}Z`, { stroke: ink, w: 0.16 });
    }
  }
}

// ---- the crest ------------------------------------------------------------------------

export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{M}\s]/gu, ' ').split(/\s+/).filter((w) => w && !/^(of|and|the|for)$/i.test(w));
  return words.slice(0, 3).map((w) => w[0].toUpperCase()).join('');
}

// The school's logo inside a square of `size`, or its initials in two thin rings when it has none.
export function crest(c: Ctx, x: number, y: number, size: number) {
  const logo = c.doc.images.logo;
  if (logo) return c.p.image(x, y, size, size, logo.src);
  const r = size / 2;
  const [cx, cy] = [x + r, y + r];
  const ini = initials(c.v('schoolName')) || 'S';
  c.p.circle(cx, cy, r - 0.3, { stroke: c.accent, w: 0.5, fill: '#FFFFFF' });
  c.p.circle(cx, cy, r - 1.5, { stroke: c.accent, w: 0.16 });
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * 2 * Math.PI;
    c.p.circle(cx + (r - 0.9) * Math.cos(a), cy + (r - 0.9) * Math.sin(a), 0.16, { fill: c.accent });
  }
  const z = c.p.fit(ini, 'serifB', size * (ini.length > 2 ? 1.05 : 1.35), size * 0.66, 4);
  c.p.text(cx, cy + z * 0.3528 * 0.33, ini, { font: 'serifB', size: z, fill: c.accent, anchor: 'middle', track: 0.05 });
}

export function watermark(c: Ctx, cx: number, cy: number, r: number) {
  const logo = c.doc.images.logo;
  if (logo) return c.p.image(cx - r * 0.72, cy - r * 0.72, r * 1.44, r * 1.44, logo.src, 0.06);
  rosette(c.p, cx, cy, r, c.accent);
}

// ---- the letterhead ----------------------------------------------------------------------

const schoolName = (c: Ctx) => c.v('schoolName') || 'Your school’s name';

export function codesLine(c: Ctx): string {
  return [c.v('board'), c.v('affiliation') && `Affiliation No. ${c.v('affiliation')}`, c.v('schoolCode') && `School Code ${c.v('schoolCode')}`, c.v('udise') && `UDISE+ ${c.v('udise')}`].filter(Boolean).join('  ·  ');
}
export const contactLine = (c: Ctx) => [c.v('phone') && `Phone ${c.v('phone')}`, c.v('email')].filter(Boolean).join('  ·  ');

// Centred, with the crest at the left and, when asked for, the QR code balancing it at the right.
export function letterhead(c: Ctx, o: { x0: number; x1: number; y: number; crest: number; size: number; band?: boolean }): number {
  const { p } = c;
  const mid = (o.x0 + o.x1) / 2;
  const width = o.x1 - o.x0 - 2 * (o.crest + 4);
  crest(c, o.x0, o.y, o.crest);
  if (c.doc.options.qr) qr(c, o.x1 - o.crest, o.y, o.crest);
  const name = schoolName(c).toUpperCase();
  const fill = c.v('schoolName') ? c.accent : tint(c.accent, 0.45);
  const track = o.size * 0.012;
  let size = p.fit(name, 'serifB', o.size, width, 4, track);
  let lines = [name];
  if (size < o.size * 0.74) {
    // A long name takes two lines instead of shrinking to small print.
    size = o.size * 0.78;
    while (size > 6 && p.wrap([{ t: name, font: 'serifB' }], size * 1.06, width).length > 2) size -= 0.5;
    lines = p.wrap([{ t: name, font: 'serifB' }], size * 1.06, width).map((l) => l.map((r) => r.t).join(''));
  }
  const small: string[] = [[c.v('address')], [codesLine(c)], [contactLine(c)]].flat().filter(Boolean);
  const hindi = c.both ? c.v('schoolNameHi') : '';
  const lead = size * 0.3528 * 1.06;
  const step = Math.max(3.3, o.size * 0.3528 * 0.48);
  const hindiStep = o.size * 0.3528 * 0.78;
  const block = lines.length * lead + (hindi ? hindiStep : 0) + small.length * step;
  let y = o.y + Math.max(0, (o.crest - block) / 2) + size * 0.3528 * 0.74;
  for (const l of lines) {
    p.text(mid, y, l, { font: 'serifB', size, fill, anchor: 'middle', track });
    y += lead;
  }
  y -= lead - size * 0.3528 * 0.32;
  if (hindi) {
    y += hindiStep * 0.72;
    p.text(mid, y, hindi, { font: 'devaB', size: p.fit(hindi, 'devaB', o.size * 0.6, width), fill, anchor: 'middle' });
    y += hindiStep * 0.28;
  }
  for (const l of small) {
    y += step;
    p.text(mid, y, l, { font: 'sans', size: p.fit(l, 'sans', Math.max(7.5, Math.min(8.5, o.size * 0.42)), width, 6), fill: SOFT, anchor: 'middle' });
  }
  const bottom = Math.max(o.y + o.crest, y + 1) + 3;
  if (o.band === false) {
    p.line(o.x0, bottom, o.x1, bottom, c.accent, 0.45);
    return bottom;
  }
  return waveBand(p, o.x0, o.x1, bottom, c.accent);
}

export function title(c: Ctx, mid: number, y: number, en: string, hi: string, size: number, width = 170): number {
  const { p } = c;
  const track = size * 0.03;
  const t = en.toUpperCase();
  const z = p.fit(t, 'serifB', size, width, 6, track);
  p.text(mid, y, t, { font: 'serifB', size: z, fill: c.accent, anchor: 'middle', track });
  if (!c.both) return y;
  const yy = y + size * 0.3528 * 1.06;
  p.text(mid, yy, hi, { font: 'devaB', size: size * 0.7, fill: c.accent, anchor: 'middle' });
  return yy;
}

// ---- facts ------------------------------------------------------------------------------------

export interface Cell {
  en: string;
  hi?: string;
  value: string;
  w?: number; // share of the width
}

const labelRuns = (c: Ctx, en: string, hi: string | undefined): Run[] => [{ t: en, font: 'sans' }, ...(c.both && hi ? [{ t: `  ${hi}`, font: 'deva' as const }] : [])];

// Cells in one ruled strip: a small label over each answer.
export function strip(c: Ctx, x0: number, x1: number, y: number, h: number, cells: Cell[], o: { size?: number; fill?: string } = {}) {
  const { p } = c;
  const total = cells.reduce((a, x) => a + (x.w ?? 1), 0);
  p.rect(x0, y, x1 - x0, h, { stroke: tint(c.accent, 0.45), w: 0.18, fill: o.fill });
  let x = x0;
  cells.forEach((cell, i) => {
    const w = ((x1 - x0) * (cell.w ?? 1)) / total;
    if (i) p.line(x, y, x, y + h, tint(c.accent, 0.45), 0.18);
    label(c, x + 2.6, y + h * 0.37, cell.en, cell.hi, w - 4);
    const size = p.fit(cell.value, 'sansB', o.size ?? 10.5, w - 4.6, 6.5);
    p.text(x + 2.6, y + h * 0.8, cell.value, { font: 'sansB', size });
    x += w;
  });
  return y + h;
}

export function label(c: Ctx, x: number, y: number, en: string, hi: string | undefined, width = 80, size = 7.8) {
  let runs = labelRuns(c, en, hi);
  const w = (z: number) => runs.reduce((a, r) => a + textWidth(r.t, r.font, z), 0);
  let z = size;
  while (z > 6 && w(z) > width) z -= 0.2;
  if (w(z) > width) runs = [{ t: en, font: 'sans' }];
  c.p.runs(x, y, runs, { size: z, fill: SOFT });
}

// ---- signatures ----------------------------------------------------------------------------------

export interface Slot {
  en: string;
  hi: string;
  name?: string;
  image?: CertImage;
  strong?: boolean;
}

export function signature(c: Ctx, x0: number, x1: number, y: number, s: Slot, size = 8.5, oneLine = false) {
  const { p } = c;
  const mid = (x0 + x1) / 2;
  if (s.image) {
    const h = oneLine ? 9 : 15;
    p.image(x0 + 2, y - h - 0.6, x1 - x0 - 4, h, s.image.src);
  }
  p.line(x0, y, x1, y, INK, 0.25);
  let yy = y + 3.9;
  if (oneLine) {
    const runs: Run[] = [...(s.name ? [{ t: `${s.name}, `, font: 'sansB' as const }] : []), { t: s.name ? s.en.toLowerCase() : s.en, font: 'sans' }];
    return p.runs(mid, yy - 0.3, runs, { size: p.fit(runs.map((r) => r.t).join(''), 'sansB', size, x1 - x0 + 6, 5.5), anchor: 'middle' });
  }
  if (s.name) {
    p.text(mid, yy, s.name, { font: 'sansB', size: p.fit(s.name, 'sansB', size + 0.5, x1 - x0 + 4, 6), anchor: 'middle' });
    yy += 3.7;
  }
  p.runs(mid, yy, labelRuns(c, s.en, s.hi), { size: size - 0.5, fill: s.name ? SOFT : INK, anchor: 'middle' });
}

export function seal(c: Ctx, cx: number, cy: number, r: number) {
  const stamp = c.doc.images.stamp;
  if (stamp) return c.p.image(cx - r, cy - r, 2 * r, 2 * r, stamp.src);
  if (!c.doc.options.stampBox) return;
  c.p.circle(cx, cy, r, { stroke: tint(c.accent, 0.5), w: 0.18, dash: [0.9, 0.9] });
  const hindi = c.both && r > 9;
  c.p.text(cx, cy + (hindi ? -0.2 : 1), 'School seal', { size: 7, fill: SOFT, anchor: 'middle' });
  if (hindi) c.p.text(cx, cy + 3.4, 'विद्यालय की मुहर', { size: 7, font: 'deva', fill: SOFT, anchor: 'middle' });
}

export const signer = (c: Ctx, fallback = 'Principal', fallbackHi = 'प्रधानाचार्य'): Slot => {
  const t = c.v('signTitle') || fallback;
  return { en: t, hi: /^principal$/i.test(t) ? 'प्रधानाचार्य' : t === fallback ? fallbackHi : '', name: c.v('signName'), image: c.doc.images.signature, strong: true };
};

// ---- small marks ---------------------------------------------------------------------------------

export function photo(c: Ctx, x: number, y: number, w: number, h: number) {
  const img = c.doc.images.photo;
  if (img) c.p.image(x, y, w, h, img.src);
  c.p.rect(x, y, w, h, { stroke: tint(c.accent, 0.5), w: 0.2, dash: img ? undefined : [0.9, 0.9] });
  if (!img) c.p.text(x + w / 2, y + h / 2 + 1, c.both ? 'Photo  फ़ोटो' : 'Photo', { size: 7, fill: SOFT, anchor: 'middle' });
}

// A ring filled to a share, as a pie-free gauge: the number beside it is always printed too.
export function ring(p: Pen, cx: number, cy: number, r: number, share: number, accent: string) {
  p.circle(cx, cy, r, { stroke: tint(accent, 0.16), w: r * 0.26 });
  const s = Math.max(0, Math.min(1, share));
  if (s > 0.002) p.path(arc(cx, cy, r, 0, s), { stroke: accent, w: r * 0.26 });
}

export function qr(c: Ctx, x: number, y: number, size: number) {
  const date = formatDate(c.v('issueDate') || c.v('paymentDate'));
  const no = c.v(c.doc.def.numberField);
  const text = [c.v('schoolName'), c.doc.def.docTitle, no && `No. ${no}`, c.v(c.doc.def.personField), date && `Date ${date}`].filter(Boolean).join('\n');
  const code = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = code.modules.size;
  const cell = size / n;
  let d = '';
  for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) if (code.modules.data[r * n + i]) d += `M${f3(x + i * cell)} ${f3(y + r * cell)}h${f3(cell)}v${f3(cell)}h${f3(-cell)}z`;
  c.p.path(d, { fill: '#000000' });
}
const f3 = (n: number) => Number(n.toFixed(3));

// Printed on any page that still holds the invented details the tool opens with.
export function exampleTag(c: Ctx, cx: number, y: number) {
  if (!c.doc.sheet.example) return;
  c.p.rect(cx - 13, y, 26, 5.2, { fill: '#FFFFFF', stroke: c.accent, w: 0.25, r: 2.6 });
  c.p.text(cx, y + 3.65, 'EXAMPLE', { font: 'sansB', size: 7.5, fill: c.accent, anchor: 'middle', track: 0.35 });
}
