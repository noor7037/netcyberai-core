import { FONT_FILES, HINDI_OF, pt, type FontId, type Op, type Sheet } from './ops';

// The drawing list as SVG: the live preview and the browser's own print.

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const n = (x: number) => Number(x.toFixed(3));

// The fonts are this site's own files, and only what a page uses is fetched.
export const FONT_CSS = (Object.keys(FONT_FILES) as FontId[])
  .map((f) => `@font-face{font-family:"${FONT_FILES[f].family}";src:url("/doc-fonts/${FONT_FILES[f].file}") format("truetype");font-display:swap${f.startsWith('deva') ? ';unicode-range:U+0900-097F,U+200C-200D,U+25CC' : ''}}`)
  .join('');

// A Hindi run keeps its own spaces and stops, so the whole run comes from the Hindi face in both files.
const family = (f: FontId) => `${FONT_FILES[f].family}, ${FONT_FILES[HINDI_OF[f]].family}, ${f.startsWith('sans') ? 'sans-serif' : 'serif'}`;

function one(o: Op): string {
  if (o.k === 'path') return `<path d="${o.d}" fill="${o.fill ?? 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.w ?? 0.2}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash.join(' ')}"` : ''}/>`;
  if (o.k === 'image') return `<image x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}" preserveAspectRatio="xMidYMid meet"${o.opacity ? ` opacity="${o.opacity}"` : ''} href="${o.src}"/>`;
  // A browser adds the letter spacing after the last letter too; this takes that back out of the alignment.
  const x = o.x + (o.anchor === 'end' ? o.track : o.anchor === 'middle' ? o.track / 2 : 0);
  const head = `<text x="${n(x)}" y="${n(o.y)}" font-size="${n(pt(o.size))}" fill="${o.fill}"${o.anchor === 'start' ? '' : ` text-anchor="${o.anchor}"`}${o.rotate ? ` transform="rotate(${o.rotate} ${n(o.x)} ${n(o.y)})"` : ''} xml:space="preserve"`;
  // Hindi letters hang from one line, so they are never spaced apart.
  return `${head}>${o.runs.map((r) => `<tspan font-family="${family(r.font)}"${r.fill ? ` fill="${r.fill}"` : ''}${r.z ? ` font-size="${n(pt(o.size * r.z))}"` : ''}${o.track && !r.font.startsWith('deva') ? ` letter-spacing="${n(o.track)}"` : ''}>${esc(r.t)}</tspan>`).join('')}</text>`;
}

export function sheetSvg(s: Sheet): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.w} ${s.h}" width="${s.w}mm" height="${s.h}mm" role="img" aria-label="${esc(s.label)}"><rect width="${s.w}" height="${s.h}" fill="#ffffff"/>${s.ops.map(one).join('')}</svg>`;
}
