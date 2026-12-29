// C675: a chapter's diagram in the tutor. The reader draws it inside the page and fits its labels there (fitLabels in
// reader/reader.js); the tutor draws it as an <img>, where nothing can be measured or moved, so long labels ran past the
// edge. This does the same fitting on the SVG's text before it is drawn, with the widths this device really gives.
// Pure: it takes the measuring function, puts nothing in the page and leaves a drawing it cannot read as it is.

export type Measure = (text: string, size: number, weight: string) => number;

// An image cannot use the page's web fonts, so the drawing and the measuring both name the device's own.
export const PICTURE_FONT = 'system-ui, sans-serif';
const NS = 'http://www.w3.org/2000/svg';

type Props = { size?: number; weight?: string; anchor?: string };
const attr = (tag: string, name: string): string | undefined => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(tag);
  return m ? (m[1] ?? m[2]) : undefined;
};
const cssProps = (css: string): Props => ({
  size: Number(/font-size:\s*([\d.]+)px/.exec(css)?.[1]) || undefined,
  weight: /font-weight:\s*(\w+)/.exec(css)?.[1],
  anchor: /text-anchor:\s*(\w+)/.exec(css)?.[1],
});
const defined = (p: Props): Props => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined));
const plain = (s: string): string =>
  s.replace(/&#(x[\da-f]+|\d+);/gi, (_, n: string) => String.fromCodePoint(Number(/^x/i.test(n) ? `0${n}` : n))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const escaped = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const put = (tag: string, name: string, value: string): string => {
  const said = `${name}="${value.replace(/"/g, '&quot;')}"`;
  return attr(tag, name) === undefined ? tag.replace(/^<\w+/, (open) => `${open} ${said}`) : tag.replace(new RegExp(`(\\s)${name}\\s*=\\s*(?:"[^"]*"|'[^']*')`), (_, gap: string) => gap + said);
};

// The lines of a label too wide for one, of about the same length (the reader's own rule).
function wrap(words: string[], rows: number): string[] {
  const full = words.join(' ').length / rows;
  const lines = [''];
  for (const w of words) {
    const now = lines[lines.length - 1];
    if (now && lines.length < rows && now.length + w.length / 2 > full) lines.push(w);
    else lines[lines.length - 1] = `${now} ${w}`.trim();
  }
  return lines;
}

// Ready to be drawn as an image: the namespace an image file needs, and one font for every device.
export function asPicture(svg: string): string {
  return svg.replace(/<svg\b[^>]*>/, (open) => {
    const named = /\sxmlns\s*=/.test(open) ? open : put(open, 'xmlns', NS);
    return /\sfont-family\s*=/.test(named) ? named : put(named, 'font-family', PICTURE_FONT);
  });
}

export function fitLabels(svg: string, measure: Measure): string {
  const box = attr(/<svg\b[^>]*>/.exec(svg)?.[0] ?? '', 'viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (!box || box.length !== 4 || box.some((n) => !Number.isFinite(n)) || box[2] <= 0) return svg;
  const pad = box[2] * 0.012;
  const left = box[0] + pad;
  const right = box[0] + box[2] - pad;
  const room = right - left;

  const rules = new Map<string, Props>();
  for (const [, css] of svg.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g))
    for (const [, name, body] of css.matchAll(/(\.[\w-]+|\btext)\s*\{([^{}]*)\}/g)) rules.set(name, { ...rules.get(name), ...defined(cssProps(body)) });
  // What a tag says about its words: its attributes, then the sheet's rules, then its own style.
  const own = (tag: string): Props => ({
    ...defined({ size: parseFloat(attr(tag, 'font-size') ?? '') || undefined, weight: attr(tag, 'font-weight'), anchor: attr(tag, 'text-anchor') }),
    ...(/^<text\b/.test(tag) ? rules.get('text') : undefined),
    ...(attr(tag, 'class') ?? '').split(/\s+/).reduce<Props>((p, c) => ({ ...p, ...rules.get(`.${c}`) }), {}),
    ...defined(cssProps(attr(tag, 'style') ?? '')),
  });

  const stack: { props: Props; moved: boolean }[] = [{ props: { size: 16, weight: '400', anchor: 'start' }, moved: false }];
  return svg.replace(/<style\b[\s\S]*?<\/style>|<(?:g|svg)\b[^>]*>|<\/(?:g|svg)>|(<text\b[^>]*[^/]>)([^<]*)<\/text>/g, (all: string, tag?: string, inner?: string) => {
    const top = stack[stack.length - 1];
    if (tag === undefined) {
      if (all.startsWith('</')) {
        if (stack.length > 1) stack.pop();
      } else if (!all.startsWith('<style') && !all.endsWith('/>')) stack.push({ props: { ...top.props, ...own(all) }, moved: top.moved || attr(all, 'transform') !== undefined });
      return all;
    }
    const x = Number(attr(tag, 'x') ?? NaN);
    const text = plain(inner ?? '').trim().replace(/\s+/g, ' ');
    if (!text || !Number.isFinite(x) || top.moved || attr(tag, 'transform') !== undefined) return all;
    const { size = 16, weight = '400', anchor = 'start' } = { ...top.props, ...own(tag) };
    // How much of the width lies before the point the label is set from.
    const before = anchor === 'middle' ? 0.5 : anchor === 'end' ? 1 : 0;
    let lines = [text];
    let now = size;
    const width = (): number => Math.max(...lines.map((l) => measure(l, now, weight)));
    let wide = width();
    if (!wide || (x - wide * before >= left - pad && x + wide * (1 - before) <= right + pad)) return all;

    const words = text.split(' ');
    if (wide * 0.75 > room && words.length > 3) {
      lines = wrap(words, Math.min(3, Math.ceil((wide * 0.8) / room)));
      wide = width();
    }
    const fits = Math.min(before && wide ? (x - left) / (wide * before) : 9, before < 1 ? (right - x) / (wide * (1 - before)) : 9);
    if (fits < 1) {
      now = size * Math.max(fits, 0.8);
      wide = width();
    }
    if (wide > room) {
      now = Math.max(size * 0.7, (now * room) / wide);
      wide = width();
    }
    const start = x - wide * before;
    const at = (x + (start < left ? left - start : Math.min(0, right - start - wide))).toFixed(1);
    // The size goes in the style too: a sheet's rule would win over the attribute.
    const style = [attr(tag, 'style')?.replace(/;\s*$/, ''), `font-size:${now.toFixed(2)}px`].filter(Boolean).join(';');
    const open = put(put(tag, 'x', at), 'style', style);
    const body = lines.length === 1 ? escaped(text) : lines.map((l, i) => `<tspan x="${at}" dy="${i ? '1.1em' : `${(-0.55 * (lines.length - 1)).toFixed(2)}em`}">${escaped(l)}</tspan>`).join('');
    return `${open}${body}</text>`;
  });
}

// This device's own text widths, from a canvas that is never shown. Null where there is no canvas.
let pen: CanvasRenderingContext2D | null | undefined;
export function deviceMeasure(): Measure | null {
  if (pen === undefined) pen = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  const c = pen;
  if (!c) return null;
  return (text, size, weight) => {
    c.font = `${weight} ${size}px ${PICTURE_FONT}`;
    return c.measureText(text).width;
  };
}
