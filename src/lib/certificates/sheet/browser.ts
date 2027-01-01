'use client';

import { FONT_FILES, type FontId, type Sheet } from './ops';
import { fontsUsed, sheetsPdf, type FontBytes, type PdfMaker } from './pdf';

// Makes the PDF on the visitor's own device. The PDF writer is fetched only when the first PDF is asked for, and the
// font files are this site's own: nothing typed leaves the browser.

const fonts = new Map<FontId, Promise<ArrayBuffer>>();
function loadFont(f: FontId): Promise<ArrayBuffer> {
  const have = fonts.get(f);
  if (have) return have;
  const got = fetch(`/doc-fonts/${FONT_FILES[f].file}`).then((r) => {
    if (!r.ok) throw new Error('The print fonts could not be loaded. Check the internet connection and try again.');
    return r.arrayBuffer();
  });
  got.catch(() => fonts.delete(f));
  fonts.set(f, got);
  return got;
}

// The PDF format has no WebP: such a picture is redrawn as PNG.
async function pngOf(src: string): Promise<string> {
  const img = new Image();
  await new Promise<void>((ok, no) => {
    img.onload = () => ok();
    img.onerror = () => no(new Error('A picture on the page could not be read. Choose it again as PNG or JPG.'));
    img.src = src;
  });
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext('2d')?.drawImage(img, 0, 0);
  return c.toDataURL('image/png');
}

export async function sheetsToPdf(pages: readonly Sheet[], title: string): Promise<Blob> {
  const need = fontsUsed(pages);
  const [mod, ...files] = await Promise.all([import('pdfkit/js/pdfkit.standalone.js'), ...need.map(loadFont)]);
  const Maker = ((mod as { default?: unknown }).default ?? mod) as PdfMaker;
  const bytes: FontBytes = Object.fromEntries(need.map((f, i) => [f, files[i]]));
  const png = new Map<string, string>();
  for (const p of pages) for (const o of p.ops) if (o.k === 'image' && o.src.startsWith('data:image/webp') && !png.has(o.src)) png.set(o.src, await pngOf(o.src));
  const ready = png.size ? pages.map((p) => ({ ...p, ops: p.ops.map((o) => (o.k === 'image' && png.has(o.src) ? { ...o, src: png.get(o.src) as string } : o)) })) : pages;
  return new Blob([(await sheetsPdf(Maker, bytes, ready, title)) as BlobPart], { type: 'application/pdf' });
}
