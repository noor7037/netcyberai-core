import type { BlogTopicId } from '@/content/contract';
import { colors } from '@/lib/design-tokens';

// One drawn motif per topic for the blog covers, on a 200 by 200 grid: navy line work with one orange accent. Kept as
// data so the page draws it as SVG and the share card as a picture of the same lines.
export interface MotifShape {
  d: string;
  role: 'line' | 'soft' | 'accent' | 'accentLine';
}

export const MOTIF_STYLE: Record<MotifShape['role'], { fill: string; stroke: string; opacity: number }> = {
  line: { fill: 'none', stroke: colors.sapphire, opacity: 1 },
  soft: { fill: colors.royal, stroke: 'none', opacity: 0.12 },
  accent: { fill: colors.tangerine, stroke: 'none', opacity: 1 },
  accentLine: { fill: 'none', stroke: colors.tangerine, opacity: 1 },
};

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const box = (x: number, y: number, w: number, h: number, r = 10) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

export const MOTIFS: Record<BlogTopicId, readonly MotifShape[]> = {
  // A receipt with a torn edge, and a coin.
  fees: [
    { role: 'soft', d: 'M42 22h92v148l-15-12-15 12-16-12-15 12-15-12-16 12z' },
    { role: 'line', d: 'M42 22h92v148l-15-12-15 12-16-12-15 12-15-12-16 12z' },
    { role: 'line', d: 'M62 54h52M62 80h52M62 106h30' },
    { role: 'accent', d: circle(146, 122, 32) },
    { role: 'line', d: 'M134 108h24M134 119h24M137 108c20 0 20 22 0 22l15 16' },
  ],
  // A certificate with a seal.
  records: [
    { role: 'soft', d: box(20, 34, 160, 112) },
    { role: 'line', d: box(20, 34, 160, 112) },
    { role: 'line', d: 'M46 66h74M46 88h108M46 110h52' },
    { role: 'accent', d: 'M126 140l-8 40 18-11 18 11-8-40z' },
    { role: 'accent', d: circle(136, 128, 22) },
  ],
  // A register with one day marked.
  exams: [
    { role: 'soft', d: box(26, 36, 148, 136) },
    { role: 'line', d: box(26, 36, 148, 136) },
    { role: 'line', d: 'M26 72h148M64 22v26M136 22v26' },
    { role: 'line', d: 'M46 96l7 7 13-14M46 134l7 7 13-14M88 96l7 7 13-14' },
    { role: 'accent', d: box(120, 112, 38, 38, 8) },
    { role: 'line', d: 'M88 134h16M130 96h16' },
  ],
  // A question answered in a speech box.
  ai: [
    { role: 'soft', d: 'M34 34h132a12 12 0 0 1 12 12v78a12 12 0 0 1-12 12H92l-34 32v-32H34a12 12 0 0 1-12-12V46a12 12 0 0 1 12-12z' },
    { role: 'line', d: 'M34 34h132a12 12 0 0 1 12 12v78a12 12 0 0 1-12 12H92l-34 32v-32H34a12 12 0 0 1-12-12V46a12 12 0 0 1 12-12z' },
    { role: 'line', d: 'M48 70h44M48 98h30' },
    { role: 'accent', d: 'M132 50l9 26 26 9-26 9-9 26-9-26-26-9 26-9z' },
  ],
  // A phone with one message on it.
  parents: [
    { role: 'soft', d: box(58, 16, 92, 168, 16) },
    { role: 'line', d: box(58, 16, 92, 168, 16) },
    { role: 'line', d: 'M92 166h24M76 48h40M76 66h28' },
    { role: 'accent', d: 'M30 88h84a10 10 0 0 1 10 10v30a10 10 0 0 1-10 10H60l-20 18v-18H30a10 10 0 0 1-10-10V98a10 10 0 0 1 10-10z' },
  ],
  // A public building, its steps and a stamp.
  rules: [
    { role: 'soft', d: 'M100 24l78 42H22z' },
    { role: 'line', d: 'M100 24l78 42H22zM18 160h164M30 142h140' },
    { role: 'line', d: 'M46 82v46M82 82v46M118 82v46M154 82v46' },
    { role: 'accent', d: circle(150, 150, 30) },
    { role: 'line', d: 'M137 150l9 10 18-20' },
  ],
  // A week's timetable with one period to cover.
  operations: [
    { role: 'soft', d: box(22, 34, 156, 132) },
    { role: 'line', d: box(22, 34, 156, 132) },
    { role: 'line', d: 'M22 67h156M22 100h156M22 133h156M61 34v132M100 34v132M139 34v132' },
    { role: 'accent', d: box(104, 71, 31, 25, 4) },
  ],
};
