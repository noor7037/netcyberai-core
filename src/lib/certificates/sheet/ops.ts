import WIDTHS from './widths.json';

// The drawing list every printed document is made of, in millimetres. The same list becomes the preview (svg.ts) and
// the PDF (pdf.ts), with the same font files, so what the office sees is what it prints. Text stays text in both.

export type FontId = 'serif' | 'serifB' | 'serifI' | 'sans' | 'sansB' | 'deva' | 'devaB';

// Free fonts under the SIL Open Font Licence (public/doc-fonts/OFL.txt): a serif for names and sentences, a sans for
// labels and figures (every digit has one width, so columns line up), and a Hindi face.
export const FONT_FILES: Record<FontId, { family: string; file: string }> = {
  serif: { family: 'Doc Serif', file: 'DocSerif-Regular.ttf' },
  serifB: { family: 'Doc Serif Bold', file: 'DocSerif-Bold.ttf' },
  serifI: { family: 'Doc Serif Italic', file: 'DocSerif-Italic.ttf' },
  sans: { family: 'Doc Sans', file: 'DocSans-Regular.ttf' },
  sansB: { family: 'Doc Sans Semibold', file: 'DocSans-Semibold.ttf' },
  deva: { family: 'Doc Devanagari', file: 'DocDevanagari-Regular.ttf' },
  devaB: { family: 'Doc Devanagari Bold', file: 'DocDevanagari-Bold.ttf' },
};
// The Hindi face a font hands over to for Devanagari letters.
export const HINDI_OF: Record<FontId, FontId> = { serif: 'deva', serifB: 'devaB', serifI: 'deva', sans: 'deva', sansB: 'devaB', deva: 'deva', devaB: 'devaB' };

export interface Run {
  t: string;
  font: FontId;
  fill?: string;
  z?: number; // size against the line's own, such as 1.2 for the child's name
}
export type Anchor = 'start' | 'middle' | 'end';
export type Op =
  | { k: 'text'; x: number; y: number; runs: Run[]; size: number; fill: string; anchor: Anchor; track: number; rotate?: number }
  | { k: 'path'; d: string; stroke?: string; w?: number; fill?: string; dash?: [number, number] }
  | { k: 'image'; x: number; y: number; w: number; h: number; src: string; opacity?: number };

export interface Sheet {
  w: number;
  h: number;
  label: string;
  ops: Op[];
}

const PT = 25.4 / 72;
export const pt = (n: number) => n * PT;

const isDeva = (ch: string) => ch >= '\u0900' && ch <= '\u097f';

// Splits text into runs of Hindi and everything else, so each is set in a font that has its letters. A space or a
// joiner stays with the Hindi around it.
export function splitScripts(t: string, font: FontId): Run[] {
  const out: Run[] = [];
  for (const part of t.match(/[\u0900-\u097f\u200c\u200d]+(?:[ .,()/:-]+[\u0900-\u097f\u200c\u200d]+)*|[^\u0900-\u097f\u200c\u200d]+/g) ?? []) {
    const hindi = isDeva(part[0]) || part[0] === '\u200d';
    // The Hindi face has no question mark or plus sign; they come from the sans beside it.
    const lacks = !hindi && font.startsWith('deva') && Array.from(part).some((ch) => ch > ' ' && !table.get(font)?.has(ch.charCodeAt(0)));
    out.push({ t: part, font: hindi ? HINDI_OF[font] : lacks ? (font === 'devaB' ? 'sansB' : 'sans') : font });
  }
  return out;
}

const table = new Map<FontId, Map<number, number>>();
for (const [f, runs] of Object.entries(WIDTHS as unknown as Record<FontId, [number, number[]][]>)) {
  const m = new Map<number, number>();
  for (const [start, ws] of runs) ws.forEach((w, i) => m.set(start + i, w));
  table.set(f as FontId, m);
}

// Whether the font (and the Hindi face beside it) has every letter of a text.
export const hasGlyphs = (t: string, font: FontId): boolean => splitScripts(t, font).every((r) => Array.from(r.t).every((ch) => ch <= ' ' || (table.get(r.font) as Map<number, number>).has(ch.codePointAt(0) as number)));

// Width in millimetres from the fonts' own advance tables, so a line breaks in the same place on the server, in the
// preview and in the PDF. Kerning is left out: the real line is never wider than this.
export function textWidth(t: string, font: FontId, sizePt: number, track = 0): number {
  let w = 0;
  for (const r of splitScripts(t, font)) {
    const m = table.get(r.font) as Map<number, number>;
    for (let i = 0; i < r.t.length; i++) {
      const c = r.t.charCodeAt(i);
      const own = m.get(c) ?? 560;
      // A consonant joined to the next one prints as a half letter.
      w += r.t.charCodeAt(i + 1) === 0x94d ? own * 0.62 : own;
    }
  }
  return pt((w / 1000) * sizePt) + track * t.length;
}

export interface TextStyle {
  size?: number; // points
  font?: FontId;
  fill?: string;
  anchor?: Anchor;
  track?: number; // letter spacing, millimetres
  rotate?: number;
}

export const INK = '#16181D';
export const SOFT = '#4A5160'; // labels: 7.9:1 on white, still dark on a photocopy

const f2 = (n: number) => Number(n.toFixed(2));

export class Pen {
  ops: Op[] = [];

  text(x: number, y: number, t: string, o: TextStyle = {}) {
    if (t.trim()) this.runs(x, y, [{ t, font: o.font ?? 'sans' }], o);
  }
  runs(x: number, y: number, runs: Run[], o: TextStyle = {}) {
    const split = runs.flatMap((r) => splitScripts(r.t, r.font).map((s) => ({ ...s, fill: r.fill, z: r.z })));
    if (split.length) this.ops.push({ k: 'text', x, y, runs: split, size: o.size ?? 10, fill: o.fill ?? INK, anchor: o.anchor ?? 'start', track: o.track ?? 0, rotate: o.rotate });
  }
  // The largest size from `size` down to `min` at which one line fits.
  fit(t: string, font: FontId, size: number, width: number, min = size * 0.62, track = 0): number {
    let z = size;
    while (z > min && textWidth(t, font, z, track) > width) z -= 0.25;
    return z;
  }
  wrap(runs: Run[], size: number, width: number): Run[][] {
    const lines: Run[][] = [];
    let cur: Run[] = [];
    let w = 0;
    const words = runs.flatMap((r) => r.t.split(/(?<=\s)/).filter(Boolean).map((t) => ({ ...r, t })));
    for (const word of words) {
      const ww = textWidth(word.t.trimEnd(), word.font, size * (word.z ?? 1));
      // Punctuation never starts a line.
      if (cur.length && w + ww > width && !/^[,.;:)]/.test(word.t)) {
        lines.push(cur);
        cur = [];
        w = 0;
      }
      w += textWidth(word.t, word.font, size * (word.z ?? 1));
      const last = cur[cur.length - 1];
      if (last && last.font === word.font && last.fill === word.fill && last.z === word.z) last.t += word.t;
      else cur.push({ ...word });
    }
    if (cur.length) lines.push(cur);
    for (const l of lines) l[l.length - 1].t = l[l.length - 1].t.trimEnd();
    return lines;
  }
  // Wrapped text; returns the baseline after the last line.
  para(x: number, y: number, width: number, runs: Run[], o: TextStyle & { lead: number; maxLines?: number }): number {
    const lines = this.wrap(runs, o.size ?? 10, width).slice(0, o.maxLines ?? 99);
    const ax = o.anchor === 'middle' ? x + width / 2 : o.anchor === 'end' ? x + width : x;
    lines.forEach((l, i) => this.runs(ax, y + i * o.lead, l, o));
    return y + lines.length * o.lead;
  }
  path(d: string, o: { stroke?: string; w?: number; fill?: string; dash?: [number, number] }) {
    this.ops.push({ k: 'path', d, ...o });
  }
  line(x1: number, y1: number, x2: number, y2: number, stroke = INK, w = 0.2, dash?: [number, number]) {
    this.path(`M${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}`, { stroke, w, dash });
  }
  rect(x: number, y: number, w: number, h: number, o: { stroke?: string; w?: number; fill?: string; r?: number; dash?: [number, number] }) {
    const r = Math.min(o.r ?? 0, w / 2, h / 2);
    const k = r * 0.4477;
    const d = r
      ? `M${f2(x + r)} ${f2(y)}H${f2(x + w - r)}C${f2(x + w - k)} ${f2(y)} ${f2(x + w)} ${f2(y + k)} ${f2(x + w)} ${f2(y + r)}V${f2(y + h - r)}C${f2(x + w)} ${f2(y + h - k)} ${f2(x + w - k)} ${f2(y + h)} ${f2(x + w - r)} ${f2(y + h)}H${f2(x + r)}C${f2(x + k)} ${f2(y + h)} ${f2(x)} ${f2(y + h - k)} ${f2(x)} ${f2(y + h - r)}V${f2(y + r)}C${f2(x)} ${f2(y + k)} ${f2(x + k)} ${f2(y)} ${f2(x + r)} ${f2(y)}Z`
      : `M${f2(x)} ${f2(y)}H${f2(x + w)}V${f2(y + h)}H${f2(x)}Z`;
    this.path(d, { stroke: o.stroke, w: o.w, fill: o.fill, dash: o.dash });
  }
  circle(cx: number, cy: number, r: number, o: { stroke?: string; w?: number; fill?: string; dash?: [number, number] }) {
    this.path(arc(cx, cy, r, 0, 1), o);
  }
  image(x: number, y: number, w: number, h: number, src: string | undefined, opacity?: number) {
    // Only a picture made in this browser is ever placed, never an address.
    if (src && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src)) this.ops.push({ k: 'image', x, y, w, h, src, opacity });
  }
}

// Moves a path. Paths made by Pen use M, L, C, V, H and Z in absolute form, and h, v, z inside a QR code.
export function shiftPath(d: string, dy: number, dx = 0): string {
  const f3 = (n: number) => Number(n.toFixed(3));
  return d.replace(/([MLCVHhvz]|Z)([^MLCVHhvzZ]*)/g, (_, cmd: string, args: string) => {
    if (cmd === 'V') return `V${f3(Number(args) + dy)}`;
    if (cmd === 'H') return `H${f3(Number(args) + dx)}`;
    if (!'MLC'.includes(cmd)) return cmd + args;
    const n = args.trim().split(/[\s,]+/).map(Number);
    return cmd + n.map((x, i) => f3(x + (i % 2 ? dy : dx))).join(' ');
  });
}
// A drawing set down somewhere else on the page.
export const moved = (ops: readonly Op[], dy: number, dx = 0): Op[] => ops.map((o) => (o.k === 'path' ? { ...o, d: shiftPath(o.d, dy, dx) } : { ...o, x: o.x + dx, y: o.y + dy }));

// Part of a circle from the top, clockwise, as curves (share 1 is the whole circle).
export function arc(cx: number, cy: number, r: number, from: number, to: number): string {
  const n = Math.max(1, Math.ceil((to - from) * 8));
  const at = (s: number) => [cx + r * Math.sin(s * 2 * Math.PI), cy - r * Math.cos(s * 2 * Math.PI)] as const;
  const step = (to - from) / n;
  const k = (4 / 3) * Math.tan((step * 2 * Math.PI) / 4) * r;
  let [x0, y0] = at(from);
  let d = `M${f2(x0)} ${f2(y0)}`;
  for (let i = 0; i < n; i++) {
    const a = (from + i * step) * 2 * Math.PI;
    const b = (from + (i + 1) * step) * 2 * Math.PI;
    const [x1, y1] = at(from + (i + 1) * step);
    d += `C${f2(x0 + k * Math.cos(a))} ${f2(y0 + k * Math.sin(a))} ${f2(x1 - k * Math.cos(b))} ${f2(y1 - k * Math.sin(b))} ${f2(x1)} ${f2(y1)}`;
    [x0, y0] = [x1, y1];
  }
  return to - from >= 1 ? `${d}Z` : d;
}

// ---- colour ----------------------------------------------------------------------

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const hexOf = (c: number[]) => `#${c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
// The colour at a strength from 0 (white) to 1, as a flat ink: no transparency, so it prints the same everywhere.
export const tint = (hex: string, strength: number) => hexOf(rgb(hex).map((c) => 255 - (255 - c) * strength));
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrastOnWhite = (hex: string) => 1.05 / (lum(hex) + 0.05);

export const DEFAULT_ACCENT = '#14284B';
export const ACCENTS: { name: string; hex: string }[] = [
  { name: 'Navy', hex: DEFAULT_ACCENT },
  { name: 'Maroon', hex: '#6B1D2C' },
  { name: 'Bottle green', hex: '#12492F' },
  { name: 'Royal blue', hex: '#1E3A8A' },
  { name: 'Plum', hex: '#4A235A' },
  { name: 'Black', hex: '#1F1F1F' },
];

// The school's colour, darkened until it can be read as small print on white paper and on a photocopy.
export function safeAccent(hex: string | undefined): string {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return DEFAULT_ACCENT;
  let c = hex.toUpperCase();
  for (let i = 0; i < 40 && contrastOnWhite(c) < 7; i++) c = hexOf(rgb(c).map((x) => x * 0.93));
  return c;
}
