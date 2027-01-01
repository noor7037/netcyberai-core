import type PDFKit from 'pdfkit';
import { FONT_FILES, type FontId, type Op, type Run, type Sheet } from './ops';

// The drawing list as a PDF: real text in embedded fonts (so it can be searched, selected and copied), vector lines,
// and one small file for a whole class. Hindi is shaped by the font's own rules (pdfkit's fontkit) and carries its
// plain spelling beside the drawn letters. The same code runs in the browser and in the tests.

const MM = 72 / 25.4;

export type PdfMaker = new (options?: PDFKit.PDFDocumentOptions) => PDFKit.PDFDocument;
export type FontBytes = Partial<Record<FontId, ArrayBuffer | Uint8Array>>;

// The fonts a set of pages really uses: a page with no Hindi never asks for the Hindi files.
export function fontsUsed(pages: readonly Sheet[]): FontId[] {
  const used = new Set<FontId>();
  for (const p of pages) for (const o of p.ops) if (o.k === 'text') for (const r of o.runs) used.add(r.font);
  return [...used];
}

// Writes one run with its plain spelling (ActualText) around the drawn letters. The marks go just inside the text
// object's own coordinates: placed around the whole call, readers look for the words at the wrong end of the page.
function spelled(doc: PDFKit.PDFDocument, text: string, write: () => void) {
  const d = doc as unknown as { addContent?: (s: string) => unknown };
  const add = d.addContent!;
  const hex = Array.from(text, (ch) => Array.from({ length: ch.length }, (_, i) => ch.charCodeAt(i).toString(16).padStart(4, '0')).join('')).join('');
  d.addContent = function (s: string) {
    if (s === 'BT') add.call(this, `/Span <</ActualText <feff${hex}>>> BDC`);
    const out = add.call(this, s);
    if (s === 'ET') add.call(this, 'EMC');
    return out;
  };
  try {
    write();
  } finally {
    delete d.addContent; // back to the library's own
  }
}

function draw(doc: PDFKit.PDFDocument, o: Op) {
  if (o.k === 'path') {
    doc.save().scale(MM).path(o.d);
    if (o.dash) doc.dash(o.dash[0], { space: o.dash[1] });
    if (o.stroke) doc.lineWidth(o.w ?? 0.2).strokeColor(o.stroke);
    if (o.fill && o.stroke) doc.fillAndStroke(o.fill, o.stroke);
    else if (o.fill) doc.fill(o.fill);
    else doc.stroke();
    doc.restore();
    return;
  }
  if (o.k === 'image') {
    doc.save();
    if (o.opacity) doc.opacity(o.opacity);
    doc.image(o.src, o.x * MM, o.y * MM, { fit: [o.w * MM, o.h * MM], align: 'center', valign: 'center' });
    doc.restore();
    return;
  }
  // Hindi letters hang from one line, so they are never spaced apart.
  const track = (r: Run) => (r.font.startsWith('deva') ? 0 : o.track * MM);
  const widths = o.runs.map((r, i) => doc.font(r.font).fontSize(o.size * (r.z ?? 1)).widthOfString(r.t, { characterSpacing: track(r) }) + (i < o.runs.length - 1 ? track(r) : 0));
  const total = widths.reduce((a, b) => a + b, 0);
  let x = o.x * MM - (o.anchor === 'middle' ? total / 2 : o.anchor === 'end' ? total : 0);
  if (o.rotate) doc.save().rotate(o.rotate, { origin: [o.x * MM, o.y * MM] });
  o.runs.forEach((r, i) => {
    const hindi = r.font.startsWith('deva');
    const write = () => doc.font(r.font).fontSize(o.size * (r.z ?? 1)).fillColor(r.fill ?? o.fill).text(r.t, x, o.y * MM, { lineBreak: false, baseline: 'alphabetic', characterSpacing: track(r) });
    if (hindi) spelled(doc, r.t, write);
    else write();
    x += widths[i];
  });
  if (o.rotate) doc.restore();
}

export function sheetsPdf(Maker: PdfMaker, fonts: FontBytes, pages: readonly Sheet[], title: string): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const doc = new Maker({ autoFirstPage: false, margin: 0, font: null as unknown as string, info: { Title: title, Producer: 'SchoolingRoot', Creator: 'SchoolingRoot' } });
    const chunks: Uint8Array[] = [];
    doc.on('data', (c: Uint8Array) => chunks.push(c));
    doc.on('error', reject);
    doc.on('end', () => {
      const out = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0));
      let at = 0;
      for (const c of chunks) {
        out.set(c, at);
        at += c.length;
      }
      resolve(out);
    });
    try {
      for (const f of fontsUsed(pages)) {
        const b = fonts[f];
        if (!b) throw new Error(`The font ${FONT_FILES[f].family} could not be loaded.`);
        doc.registerFont(f, (b instanceof Uint8Array ? b : new Uint8Array(b)) as unknown as PDFKit.Mixins.PDFFontSource);
      }
      for (const p of pages) {
        doc.addPage({ size: [p.w * MM, p.h * MM], margin: 0 });
        for (const o of p.ops) draw(doc, o);
      }
      doc.end();
    } catch (e) {
      reject(e as Error);
    }
  });
}

