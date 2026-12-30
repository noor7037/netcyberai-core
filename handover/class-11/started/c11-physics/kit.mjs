export * from '../../skills/netcyber-content/scripts/author.mjs';
import { chk as chk0, N, P } from '../../skills/netcyber-content/scripts/author.mjs';
export const G = '#E4F3EA', Y = '#FBF1D3', V = '#EFE9FB', B = '#FBE6E3', S = '#E3EEF9', te = '#0F766E', or = '#E8702A', dp = '#C2410C', pl = '#6D28D9', re = '#B42318', sk = '#0369A1', ink = '#1C1B1A', line = '#E7E1D6';
const r = (n) => Math.round(n * 10) / 10;
// arrow from a to b with its own head
export const A = (x1, y1, x2, y2, c = ink, w = 3, cls = '') => { const L = Math.hypot(x2 - x1, y2 - y1), u = (x2 - x1) / L, v = (y2 - y1) / L, h = Math.min(9, L * .6), bx = x2 - u * h, by = y2 - v * h; return `<g${cls ? ` class="${cls}"` : ''}>${P(`M${r(x1)} ${r(y1)}L${r(bx)} ${r(by)}`, c, w)}<path d="M${r(x2)} ${r(y2)}L${r(bx - v * 5)} ${r(by + u * 5)}L${r(bx + v * 5)} ${r(by - u * 5)}Z" fill="${c}"/></g>`; };
export const D = (x, y, c = or, q = 5, cls = '') => `<circle cx="${r(x)}" cy="${r(y)}" r="${q}" fill="${c}"${cls ? ` class="${cls}"` : ''}/>`;
// a small graph: box at (x0,y0) size w×h, data ranges; returns X, Y, axes and fn(curve)
export const graph = (x0, y0, w, h, t1, lo, hi, yl, xl = 't (s)', o = {}) => {
  const X = (t) => x0 + t / t1 * w, Yy = (v) => y0 + h - (v - lo) / (hi - lo) * h;
  const axes = A(x0, y0 + h, x0, y0 - 10, ink, 1.8) + A(x0, Yy(0), x0 + w + 12, Yy(0), ink, 1.8) + N(yl, x0 + 8, y0 - 1, { a: 'start', s: 14, f: o.c || ink }) + (xl ? N(xl, x0 + w + 12, Yy(0) + (o.up ? -7 : 18), { a: 'end', s: 14 }) : '');
  const fn = (f, a, b, c = sk, k = 3, cls = '', n = 24) => P(Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return `${i ? 'L' : 'M'}${r(X(t))} ${r(Yy(f(t)))}`; }).join(''), c, k, cls);
  const poly = (pts, c = sk, k = 3, cls = '') => P(pts.map(([t, v], i) => `${i ? 'L' : 'M'}${r(X(t))} ${r(Yy(v))}`).join(''), c, k, cls);
  const area = (pts, f, op = 1) => `<path d="${pts.map(([t, v], i) => `${i ? 'L' : 'M'}${r(X(t))} ${r(Yy(v))}`).join('')}Z" fill="${f}" fill-opacity="${op}"/>`;
  return { X, Y: Yy, axes, fn, poly, area };
};
export const dash = (x1, y1, x2, y2, c = ink, w = 1.5) => `<path d="M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}" stroke="${c}" stroke-width="${w}" stroke-dasharray="5 5" fill="none"/>`;
export const house = (x, y) => `<path d="M${x - 12} ${y}V${y - 15}L${x} ${y - 27}L${x + 12} ${y - 15}V${y}Z" fill="${S}" stroke="${sk}" stroke-width="2"/>`;
export const car = (x, y, c = dp, cls = '') => `<g${cls ? ` class="${cls}"` : ''}><path d="M${x - 18} ${y - 5}v-7h7l5 -7h13l5 7h6v7z" fill="${Y}" stroke="${c}" stroke-width="2"/><circle cx="${x - 9}" cy="${y - 4}" r="4" fill="${ink}"/><circle cx="${x + 9}" cy="${y - 4}" r="4" fill="${ink}"/></g>`;
// lab check options that are only a value are one plain string for both languages
export const chk = (...items) => chk0(...items.map(([q, ...o]) => [q, ...o.map(([a, w]) => [a.startsWith('= ') ? a.slice(2) : a, w])]));
