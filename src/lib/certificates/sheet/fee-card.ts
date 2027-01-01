import { payDays, type FeeSheet, type Plan } from '@/lib/free-tools/fee-structure';
import { INK, Pen, SOFT, textWidth, tint, type Run, type Sheet } from './ops';
import { contactLine, crest, exampleTag, letterhead, schoolCtx, seal, signature, signer, title, type Ctx, type SheetDoc, type SheetOptions } from './parts';

// The fee structure a school hands to parents, or sends as one picture: an A4 page, or a card the shape of a phone.

export interface FeeCardDoc {
  values: Record<string, string>;
  images: SheetDoc['images'];
  sheet: SheetOptions; // layout: 'a4' or 'phone'
  session: string;
  fees: FeeSheet;
  plan: Plan;
  dueDay: number;
  notes: string[];
}

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

function feeTable(c: Ctx, f: FeeSheet, L: number, R: number, y0: number, room: number, big: number): number {
  const { p } = c;
  const W = R - L;
  const pad = 2.4;
  const heads = [...f.columns, ...(f.hasTotal ? [f.totalLabel] : [])];
  const body = f.rows.map((r) => [r.name, ...r.cells, ...(f.hasTotal ? [`₹ ${inr.format(r.total)}`] : [])]);
  const last = heads.length - 1;
  const strong = (i: number) => i === 0 || (f.hasTotal && i === last);
  let size = big;
  let widths: number[] = [];
  // Amounts never break; the class names and the headings share what is left, and the print gets smaller if it must.
  // A class name stays on one line unless that would make the print much smaller.
  for (; size > 5; size -= 0.3) {
    const whole = size > big * 0.7;
    const word = (t: string, font: 'sansB' | 'sans', z: number) => Math.max(0, ...t.split(/\s+/).map((w) => textWidth(w, font, z)));
    const min = heads.map((h, i) => Math.max(word(h, 'sansB', size * 0.86), ...body.map((r) => (i === 0 ? word(r[0], 'sansB', size) : textWidth(r[i] ?? '', strong(i) ? 'sansB' : 'sans', size)))) + 2 * pad);
    const spare = W - min.reduce((a, b) => a + b, 0);
    if (spare < 0) continue;
    const want = Math.max(0, Math.max(...body.map((r) => textWidth(r[0], 'sansB', size))) + 2 * pad - min[0]);
    if (whole && want > spare) continue;
    const first = Math.min(spare, want);
    widths = min.map((m, i) => m + (i === 0 ? first : 0) + (spare - first) / min.length);
    break;
  }
  if (!widths.length) widths = heads.map(() => W / heads.length);
  const wrapped = heads.map((h, i) => p.wrap([{ t: h, font: 'sansB' }] as Run[], size * 0.86, widths[i] - 2 * pad + 0.1));
  const names = body.map((r) => p.wrap([{ t: r[0], font: 'sansB' }] as Run[], size, widths[0] - 2 * pad + 0.1));
  const lead = size * 0.3528 * 1.25;
  const hh = Math.max(...wrapped.map((l) => l.length)) * lead + 4;
  const extra = names.reduce((a, n) => a + (n.length - 1) * lead, 0);
  const row = Math.max(lead + 1.6, Math.min(lead + (big > 11 ? 8 : 6), (room - hh - extra) / Math.max(1, body.length)));
  let y = y0;
  p.rect(L, y, W, hh, { fill: c.accent });
  let x = L;
  wrapped.forEach((ls, i) => {
    const top = y + (hh - ls.length * lead) / 2 + lead * 0.74;
    ls.forEach((l, k) => p.runs(i ? x + widths[i] - pad : x + pad, top + k * lead, l, { size: size * 0.86, fill: '#FFFFFF', anchor: i ? 'end' : 'start' }));
    x += widths[i];
  });
  y += hh;
  const top = y;
  body.forEach((r, ri) => {
    const h = row + (names[ri].length - 1) * lead;
    if (ri % 2) p.rect(L, y, W, h, { fill: tint(c.accent, 0.045) });
    if (f.hasTotal) p.rect(R - widths[last], y, widths[last], h, { fill: tint(c.accent, 0.11) });
    let xx = L;
    r.forEach((t, i) => {
      if (i === 0) names[ri].forEach((l, k) => p.runs(xx + pad, y + row / 2 + size * 0.123 + k * lead, l, { size }));
      else if (t) p.text(xx + widths[i] - pad, y + h / 2 + size * 0.123, t, { font: strong(i) ? 'sansB' : 'sans', size: p.fit(t, strong(i) ? 'sansB' : 'sans', size, widths[i] - 2 * pad + 0.1, 4.6), anchor: 'end', fill: f.hasTotal && i === last ? c.accent : INK });
      xx += widths[i];
    });
    y += h;
    if (ri < body.length - 1) p.line(L, y, R, y, tint(INK, 0.18), 0.12);
  });
  p.rect(L, top - hh, W, y - top + hh, { stroke: tint(c.accent, 0.6), w: 0.2 });
  return y;
}

function when(c: Ctx, d: FeeCardDoc, L: number, R: number, y: number, size: number): number {
  const days = payDays(d.plan, d.dueDay);
  if (!days.length) return y;
  const { p } = c;
  p.runs(L, y, [{ t: 'When to pay', font: 'sansB' }, ...(c.both ? [{ t: '   भुगतान कब करें', font: 'devaB' as const }] : [])], { size: size * 1.04, fill: c.accent });
  const line = d.plan === 'Monthly' ? `By the ${d.dueDay}${ordinal(d.dueDay)} of every month` : days.length === 1 ? `By ${days[0]}` : '';
  y += size * 0.62;
  if (line) {
    p.text(L, y, line, { size });
    return y + size * 0.5;
  }
  const w = (R - L) / days.length;
  const h = size * 0.98;
  y -= size * 0.28;
  days.forEach((t, i) => {
    p.rect(L + i * w, y, w, h, { stroke: tint(c.accent, 0.45), w: 0.18, fill: tint(c.accent, 0.04) });
    p.text(L + i * w + w / 2, y + h * 0.64, t, { font: 'sansB', size: p.fit(t, 'sansB', size, w - 3, 5), anchor: 'middle' });
  });
  return y + h + size * 0.42;
}
const ordinal = (n: number) => (n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));

const noteLines = (c: Ctx, n: string, width: number, size: number) => Math.min(3, c.p.wrap([{ t: n, font: 'sans' }], size, width - 3.4).length);
const notesHeight = (c: Ctx, list: string[], width: number, size: number) => list.reduce((a, n) => a + noteLines(c, n, width, size) * size * 0.3528 * 1.45 + 0.7, 0);

function notes(c: Ctx, list: string[], L: number, R: number, y: number, size: number): number {
  const lead = size * 0.3528 * 1.45;
  for (const n of list) {
    c.p.circle(L + 0.9, y - size * 0.11, 0.5, { fill: c.accent });
    y = c.p.para(L + 3.4, y, R - L - 3.4, [{ t: n, font: 'sans' }], { size, lead, maxLines: 3 }) + 0.7;
  }
  return y;
}

export function feeCardSheet(d: FeeCardDoc): Sheet {
  const c = schoolCtx(d.values, d.images, d.sheet, 'Fee structure');
  const { p, v } = c;
  const label = `Fee structure${v('schoolName') ? `, ${v('schoolName')}` : ''}`;
  const lines = [...d.notes.filter((x) => x.trim()), ...(d.fees.note ? [d.fees.note] : [])];

  if (d.sheet.layout === 'phone') {
    // 4 by 5, the shape a phone shows without cutting.
    const [W, H, L, R] = [108, 135, 7, 101];
    p.rect(0, 0, W, 2.2, { fill: c.accent });
    crest(c, L, 7, 14);
    const name = (v('schoolName') || 'Your school’s name').toUpperCase();
    const ls = p.wrap([{ t: name, font: 'serifB' }], 12.4, R - L - 18);
    const z = ls.length > 2 ? p.fit(name, 'serifB', 12.4, (R - L - 18) * 1.9, 7) : 12.4;
    const two = ls.length > 2 ? p.wrap([{ t: name, font: 'serifB' }], z, R - L - 18).slice(0, 2) : ls;
    two.forEach((l, i) => p.runs(L + 18, (two.length > 1 ? 11.6 : 13.6) + i * 4.9, l, { size: z, fill: v('schoolName') ? c.accent : tint(c.accent, 0.45) }));
    const ad = v('address');
    if (ad) p.text(L + 18, two.length > 1 ? 20.8 : 18.4, ad, { size: p.fit(ad, 'sans', 6.6, R - L - 18, 4.4), fill: SOFT });
    p.text(L, 30.6, 'Fee structure', { font: 'serifB', size: 19, fill: c.accent });
    if (d.session) p.text(R, 30.4, d.session, { font: 'sansB', size: 11, fill: c.accent, anchor: 'end' });
    if (c.both) p.text(L, 36, 'शुल्क विवरण', { font: 'devaB', size: 10.5, fill: c.accent });
    const top = c.both ? 39.4 : 34.6;
    if (d.sheet.example) exampleTag(c, R - 13, 3.4);
    const tail = 6 + (d.plan ? 17.6 : 0) + notesHeight(c, lines, R - L, 7.4) + 9.6;
    let y = feeTable(c, d.fees, L, R, top, H - tail - top, 10.4) + 6;
    y = when(c, d, L, R, y, 8.2) + 3.2;
    notes(c, lines, L, R, y, 7.4);
    const foot = contactLine(c) || v('phone');
    p.line(L, H - 8.4, R, H - 8.4, tint(c.accent, 0.4), 0.18);
    p.text(W / 2, H - 4, foot ? `Questions? ${foot}` : 'Questions? Please ask the school office.', { size: p.fit(`Questions? ${foot}`, 'sans', 7.4, R - L, 5), fill: SOFT, anchor: 'middle' });
    return { w: W, h: H, label, ops: p.ops };
  }

  const [L, R] = [18, 192];
  p.rect(8, 8, 194, 281, { stroke: c.accent, w: 0.3 });
  exampleTag(c, 105, 5.4);
  let y = letterhead(c, { x0: L, x1: R, y: 15, crest: 25, size: 24 });
  y = title(c, 105, y + 15, 'Fee structure', 'शुल्क विवरण', 21) + 7;
  if (d.session) p.text(105, y, `Session ${d.session}`, { font: 'sansB', size: 11.5, anchor: 'middle' });
  y += 9;
  const tail = 12 + (d.plan ? 25 : 0) + notesHeight(c, lines, R - L, 10.4) + 46;
  y = feeTable(c, d.fees, L, R, y, 289 - tail - y, 13) + 12;
  y = when(c, d, L, R, y, 11.4) + 6;
  notes(c, lines, L, R, y, 10.4);
  seal(c, 105, 264, 13);
  signature(c, 138, R, 270, signer(c), 9);
  return { w: 210, h: 297, label, ops: p.ops };
}
