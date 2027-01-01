import { readFileSync } from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';

// Hindi on a share card. The card renderer (next/og) places letters one by one, so Devanagari comes out broken: a
// conjunct shows its halant ("स्कूल" as "स् कू ल") and a short i stands on the wrong side. The letters must be shaped by
// the font's own rules first. pdfkit already carries that shaper for the school's Hindi PDFs (src/lib/pdf/unicode-pdf.ts),
// so a Hindi title is set here and handed to the card as a picture of its outlines.

interface Glyph {
  path: { toSVG(): string };
}
interface Run {
  glyphs: Glyph[];
  positions: { xAdvance: number; xOffset: number; yOffset: number }[];
}
interface ShapingFont {
  unitsPerEm: number;
  layout(text: string): Run;
}

let font: ShapingFont | null = null;
function bold(): ShapingFont {
  if (!font) {
    const doc = new PDFDocument({ autoFirstPage: false });
    doc.font(readFileSync(path.join(process.cwd(), 'public/fonts/NotoSansDevanagari-Bold.ttf')));
    font = (doc as unknown as { _font: { font: ShapingFont } })._font.font;
  }
  return font;
}

export const hasDevanagari = (text: string): boolean => /[ऀ-ॿ]/.test(text);

const widthOf = (run: Run) => run.positions.reduce((w, p) => w + p.xAdvance, 0);

export function shapedTextImage(text: string, { size, width, color, lineHeight = 1.45 }: { size: number; width: number; color: string; lineHeight?: number }): { uri: string; width: number; height: number } {
  const f = bold();
  const scale = size / f.unitsPerEm;
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && widthOf(f.layout(next)) * scale > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  const step = size * lineHeight;
  const height = Math.ceil(step * lines.length);
  const marks = lines.map((l, row) => {
    const run = f.layout(l);
    let x = 0;
    return run.glyphs
      .map((g, i) => {
        const p = run.positions[i];
        const d = g.path.toSVG();
        const out = d ? `<path transform="translate(${((x + p.xOffset) * scale).toFixed(2)} ${(step * row + size * 1.05 - p.yOffset * scale).toFixed(2)}) scale(${scale} ${-scale})" d="${d}"/>` : '';
        x += p.xAdvance;
        return out;
      })
      .join('');
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="${color}">${marks.join('')}</svg>`;
  return { uri: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width, height };
}
