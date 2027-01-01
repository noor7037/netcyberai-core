'use client';

import { FONT_FILES, HINDI_OF, pt, type Sheet } from './ops';
import { fontsUsed } from './pdf';

// The drawing list as one picture, for a message: the same page, painted on this device and saved as a PNG.

type Painter = Pick<CanvasRenderingContext2D, 'save' | 'restore' | 'scale' | 'translate' | 'rotate' | 'fillRect' | 'drawImage' | 'fillText' | 'measureText' | 'fill' | 'stroke' | 'setLineDash'> & {
  fillStyle: unknown;
  strokeStyle: unknown;
  lineWidth: number;
  font: string;
  globalAlpha: number;
  textBaseline: string;
  letterSpacing?: string;
};

// Text is set at ten times its size and scaled back, because a browser rounds type smaller than a pixel or so.
const Z = 10;

export function paint(ctx: Painter, s: Sheet, scale: number, pictures: Map<string, CanvasImageSource & { width: number; height: number }>, path: (d: string) => Path2D) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, s.w, s.h);
  ctx.textBaseline = 'alphabetic';
  for (const o of s.ops) {
    if (o.k === 'path') {
      const d = path(o.d);
      if (o.fill) {
        ctx.fillStyle = o.fill;
        ctx.fill(d);
      }
      if (o.stroke) {
        ctx.strokeStyle = o.stroke;
        ctx.lineWidth = o.w ?? 0.2;
        ctx.setLineDash(o.dash ? [...o.dash] : []);
        ctx.stroke(d);
      }
    } else if (o.k === 'image') {
      const img = pictures.get(o.src);
      if (!img) continue;
      const k = Math.min(o.w / img.width, o.h / img.height);
      ctx.globalAlpha = o.opacity ?? 1;
      ctx.drawImage(img, o.x + (o.w - img.width * k) / 2, o.y + (o.h - img.height * k) / 2, img.width * k, img.height * k);
      ctx.globalAlpha = 1;
    } else {
      const set = (font: keyof typeof FONT_FILES, z = 1) => {
        ctx.font = `${pt(o.size * z) * Z}px "${FONT_FILES[font].family}", "${FONT_FILES[HINDI_OF[font]].family}", sans-serif`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = font.startsWith('deva') ? '0px' : `${o.track * Z}px`;
      };
      ctx.save();
      ctx.translate(o.x, o.y);
      if (o.rotate) ctx.rotate((o.rotate * Math.PI) / 180);
      ctx.scale(1 / Z, 1 / Z);
      const widths = o.runs.map((r) => (set(r.font, r.z), ctx.measureText(r.t).width));
      const total = widths.reduce((a, b) => a + b, 0) - ('letterSpacing' in ctx ? o.track * Z : 0);
      let x = o.anchor === 'middle' ? -total / 2 : o.anchor === 'end' ? -total : 0;
      o.runs.forEach((r, i) => {
        set(r.font, r.z);
        ctx.fillStyle = r.fill ?? o.fill;
        ctx.fillText(r.t, x, 0);
        x += widths[i];
      });
      ctx.restore();
    }
  }
  ctx.restore();
}

export async function sheetToPng(s: Sheet, width: number): Promise<Blob> {
  await Promise.all(
    fontsUsed([s]).map(async (f) => {
      const face = new FontFace(FONT_FILES[f].family, `url("/doc-fonts/${FONT_FILES[f].file}")`);
      document.fonts.add(await face.load());
    }),
  );
  const pictures = new Map<string, HTMLImageElement>();
  for (const o of s.ops) {
    if (o.k !== 'image' || pictures.has(o.src)) continue;
    const img = new Image();
    img.src = o.src;
    await img.decode();
    pictures.set(o.src, img);
  }
  const c = document.createElement('canvas');
  c.width = width;
  c.height = Math.round((width * s.h) / s.w);
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('This browser could not make the picture. Download the PDF instead.');
  paint(ctx as unknown as Painter, s, width / s.w, pictures, (d) => new Path2D(d));
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('This browser could not make the picture. Download the PDF instead.'))), 'image/png'));
}
