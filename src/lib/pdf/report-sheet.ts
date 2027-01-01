import type { ReportSchool, ReportStat, ReportTone, ToolReport } from '@/lib/free-tools/report';
import { DEFAULT_ACCENT, INK, Pen, SOFT, hasGlyphs, safeAccent, textWidth, tint, type FontId, type Run, type Sheet } from '@/lib/certificates/sheet/ops';

// A calculator's report as A4 pages drawn with the same pen as the school documents: real text that can be searched
// and copied, sharp at any size, and a small file. Everything is measured here, so a table breaks between rows and a
// heading never stands alone at the foot of a page.

export const W = 210;
export const H = 297;
export const L = 16;
export const R = W - 16;
const TOP = 15;
const BOTTOM = H - 17;
export const WIDTH = R - L;

const TONE: Record<ReportTone, string> = { good: '#04694B', warn: '#8A3E0C', bad: '#991B1B', neutral: INK };
export const mm = (size: number) => size * 0.3528;
// Two marks the print fonts do not hold.
export const plain = (s: string) => s.replace(/→/g, '–').replace(/≥/g, 'at least ').replace(/≤/g, 'at most ');

export interface ReportMeta {
  generatedOn: string;
  sourceLine: string;
  rulesUpdated: string;
  accent?: string;
}

const reportTexts = (r: ToolReport): string[] => [
  r.title,
  r.subtitle ?? '',
  r.disclaimer,
  ...r.assumptions,
  ...(r.school ? [r.school.name, ...r.school.lines] : []),
  ...r.sections.flatMap((s) => (s.kind === 'stats' ? [s.heading ?? '', ...s.items.flatMap((i) => [i.label, i.value, i.note ?? ''])] : s.kind === 'table' ? [s.heading, ...s.columns, ...s.rows.flat()] : s.kind === 'notes' ? [s.heading, ...s.items] : [s.heading ?? '', s.text])),
];
// False when somebody typed in a script the print fonts do not have (Tamil, Bengali, an emoji): that report is drawn
// with the device's own fonts instead (report-canvas.ts), so no name is ever printed as empty boxes.
export const canDraw = (r: ToolReport): boolean => reportTexts(r).every((t) => hasGlyphs(plain(t), 'sans') && hasGlyphs(plain(t), 'sansB'));

export class Pages {
  done: Pen[] = [];
  p = new Pen();
  y = TOP;
  constructor(
    readonly accent: string,
    private title: string,
  ) {}
  room(h: number) {
    if (this.y + h > BOTTOM) this.next();
  }
  next() {
    this.done.push(this.p);
    this.p = new Pen();
    this.p.text(L, TOP + 1, `${this.title}, continued`, { size: 8, fill: SOFT });
    this.p.line(L, TOP + 3.4, R, TOP + 3.4, tint(this.accent, 0.4), 0.18);
    this.y = TOP + 9;
  }
  // Wrapped lines, each free to start a new page.
  para(t: string, size: number, o: { font?: FontId; fill?: string; indent?: number; after?: number; lead?: number } = {}) {
    const lead = o.lead ?? mm(size) * 1.42;
    for (const line of this.p.wrap([{ t: plain(t), font: o.font ?? 'sans' }], size, WIDTH - (o.indent ?? 0))) {
      this.room(lead);
      this.y += lead;
      this.p.runs(L + (o.indent ?? 0), this.y - lead * 0.28, line, { size, fill: o.fill ?? INK });
    }
    this.y += o.after ?? 0;
  }
  heading(t: string, keep = 16) {
    this.room(keep);
    this.y += 4.6;
    this.p.text(L, this.y, plain(t), { font: 'serifB', size: this.p.fit(plain(t), 'serifB', 13, WIDTH, 9), fill: this.accent });
    this.y += 2.9;
  }
  bullets(items: string[], size: number, fill: string) {
    const lead = mm(size) * 1.42;
    for (const it of items) {
      const lines = this.p.wrap([{ t: plain(it), font: 'sans' }], size, WIDTH - 5);
      this.room(Math.min(3, lines.length) * lead);
      this.p.circle(L + 1.3, this.y + lead * 0.5, 0.5, { fill: this.accent });
      for (const line of lines) {
        this.room(lead);
        this.y += lead;
        this.p.runs(L + 5, this.y - lead * 0.28, line, { size, fill });
      }
      this.y += 1;
    }
  }
}

function stats(g: Pages, items: ReportStat[]) {
  const cols = items.length === 4 || items.length === 2 ? 2 : 3;
  const w = WIDTH / cols;
  const inner = w - 7;
  const rule = tint(g.accent, 0.4);
  for (let i = 0; i < items.length; i += cols) {
    const row = items.slice(i, i + cols).map((it) => ({
      it,
      label: g.p.wrap([{ t: plain(it.label), font: 'sans' }], 8.4, inner).slice(0, 2),
      size: g.p.fit(plain(it.value), 'sansB', 16, inner, 8.5),
      note: it.note ? g.p.wrap([{ t: plain(it.note), font: 'sans' }], 7.8, inner).slice(0, 3) : [],
    }));
    const labels = Math.max(...row.map((r) => r.label.length));
    const h = 4 + labels * 3.6 + 7.2 + Math.max(...row.map((r) => r.note.length)) * 3.4 + 2.4;
    g.room(h + 1);
    row.forEach((r, j) => {
      const x = L + j * w;
      g.p.rect(x, g.y, w, h, { stroke: rule, w: 0.18, fill: tint(g.accent, 0.03) });
      r.label.forEach((l, k) => g.p.runs(x + 3.5, g.y + 5.2 + k * 3.6, l, { size: 8.4, fill: SOFT }));
      const vy = g.y + 4.2 + labels * 3.6 + 6;
      g.p.text(x + 3.5, vy, plain(r.it.value), { font: 'sansB', size: r.size, fill: r.it.tone && r.it.tone !== 'neutral' ? TONE[r.it.tone] : g.accent });
      r.note.forEach((l, k) => g.p.runs(x + 3.5, vy + 4.4 + k * 3.4, l, { size: 7.8, fill: SOFT }));
    });
    g.y += h;
  }
  g.y += 3;
}

const longest = (t: string, font: FontId, size: number) => Math.max(0, ...t.split(/\s+/).map((w) => textWidth(w, font, size)));

function table(g: Pages, columns: string[], rows: string[][], numeric: boolean[] = [], tones: (ReportTone | undefined)[] = []) {
  const cols = columns.map(plain);
  const body = rows.map((r) => cols.map((_, i) => plain(r[i] ?? '')));
  const pad = 1.7;
  let size = cols.length > 8 ? 7 : cols.length > 6 ? 7.8 : 8.8;
  // Every column is at least as wide as its longest word; what is left goes to the columns that would wrap.
  let min: number[];
  do {
    const z = size;
    min = cols.map((c, i) => Math.max(longest(c, 'sansB', z), ...body.map((r) => longest(r[i], 'sansB', z))) + 2 * pad);
    if (min.reduce((a, b) => a + b, 0) <= WIDTH) break;
    size -= 0.4;
  } while (size > 5.4);
  const want = cols.map((c, i) => Math.max(textWidth(c, 'sansB', size), ...body.map((r) => textWidth(r[i], 'sans', size))) + 2 * pad);
  const minSum = min.reduce((a, b) => a + b, 0);
  const more = want.map((w, i) => Math.max(0, w - min[i]));
  const moreSum = more.reduce((a, b) => a + b, 0);
  const spare = WIDTH - minSum;
  const widths = min.map((m, i) => (spare <= 0 ? (m / minSum) * WIDTH : moreSum > spare ? m + (more[i] / moreSum) * spare : m + more[i] + (spare - moreSum) / cols.length));
  const lead = mm(size) * 1.32;

  const draw = (cells: string[], head: boolean, tone?: ReportTone) => {
    const font: FontId = head || (tone && tone !== 'neutral') ? 'sansB' : 'sans';
    const lines = cells.map((c, i) => g.p.wrap([{ t: c, font }] as Run[], size, widths[i] - 2 * pad + 0.05));
    const h = Math.max(1, ...lines.map((l) => l.length)) * lead + 2 * 1.25;
    if (!head && g.y + h > BOTTOM) {
      g.next();
      draw(cols, true);
    }
    if (head) g.p.rect(L, g.y, WIDTH, h, { fill: g.accent });
    let x = L;
    lines.forEach((ls, i) => {
      ls.forEach((l, k) =>
        g.p.runs(numeric[i] ? x + widths[i] - pad : x + pad, g.y + 1.25 + (k + 1) * lead - lead * 0.3, l, { size, fill: head ? '#FFFFFF' : tone ? TONE[tone] : INK, anchor: numeric[i] ? 'end' : 'start' }),
      );
      x += widths[i];
    });
    g.y += h;
    if (!head) g.p.line(L, g.y, R, g.y, tint(INK, 0.2), 0.12);
  };
  g.room(16);
  draw(cols, true);
  body.forEach((r, i) => draw(r, false, tones[i]));
  g.y += 3;
}

// The school's name and lines above a rule. The logo is drawn only when the school has one: a report is not a
// certificate, so it carries no crest.
export function schoolHead(g: Pages, s: ReportSchool | undefined) {
  if (s) {
    const side = s.logo ? 15 : 0;
    g.p.image(L, g.y, 15, 15, s.logo);
    const x = L + (side ? side + 4 : 0);
    const w = R - x;
    let y = g.y + 4.6;
    g.p.text(x, y, plain(s.name), { font: 'serifB', size: g.p.fit(plain(s.name), 'serifB', 14, w, 8), fill: g.accent });
    for (const l of s.lines) g.p.text(x, (y += 3.9), plain(l), { size: g.p.fit(plain(l), 'sans', 8, w, 5.5), fill: SOFT });
    g.y = Math.max(y + 2.6, g.y + side + 1.6);
  }
  g.p.line(L, g.y, R, g.y, g.accent, 0.45);
  g.y += 9;
}

export function reportSheets(report: ToolReport, meta: ReportMeta): Sheet[] {
  const g = new Pages(safeAccent(meta.accent || DEFAULT_ACCENT), plain(report.title));
  schoolHead(g, report.school);
  for (const l of g.p.wrap([{ t: plain(report.title), font: 'serifB' }], 20, WIDTH)) {
    g.p.runs(L, g.y, l, { size: 20, fill: g.accent });
    g.y += 8;
  }
  g.y -= 3.4;
  if (report.subtitle) g.para(report.subtitle, 10, { fill: INK, after: 0.4 });
  g.para(`Prepared on ${meta.generatedOn}. Rules last updated ${meta.rulesUpdated}.`, 8, { fill: SOFT, after: 3 });

  for (const x of report.sections) {
    if (x.heading) g.heading(x.heading, x.kind === 'table' ? 24 : 18);
    if (x.kind === 'stats') stats(g, x.items);
    else if (x.kind === 'table') table(g, x.columns, x.rows, x.numeric, x.rowTones);
    else if (x.kind === 'notes') {
      g.bullets(x.items, 9.2, x.tone ? TONE[x.tone] : INK);
      g.y += 2;
    }
    else g.para(x.text, 9.4, { after: 2 });
  }

  g.room(18);
  g.y += 3;
  g.p.line(L, g.y, R, g.y, tint(g.accent, 0.4), 0.18);
  g.y += 2;
  if (report.assumptions.length) {
    g.para('How this was worked out', 8.6, { font: 'sansB', after: 0.6 });
    g.bullets(report.assumptions, 8, SOFT);
  }
  g.para(report.disclaimer, 8, { fill: SOFT });

  const pens = [...g.done, g.p];
  return pens.map((p, i) => {
    p.text(L, H - 9.5, plain(meta.sourceLine), { size: 7.4, fill: SOFT });
    p.text(R, H - 9.5, `Page ${i + 1} of ${pens.length}`, { size: 7.4, fill: SOFT, anchor: 'end' });
    return { w: W, h: H, label: `${report.title}, page ${i + 1}`, ops: p.ops };
  });
}
