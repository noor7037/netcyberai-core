import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fillDiagramTexts } from '@/lib/family/tutor-context';
import { asPicture, fitLabels } from '@/lib/family/visuals/fit-labels';

// C675: the chapter's pictures inside the tutor, drawn as an image. Every letter is half its size wide here.
const measure = (t: string, size: number) => t.length * size * 0.5;
const one = (attrs: string, words: string, before = '', after = '') => `<svg viewBox="0 0 200 100">${before}<text ${attrs}>${words}</text>${after}</svg>`;
const num = (svg: string, re: RegExp) => Number(re.exec(svg)?.[1]);

describe('fitting a label inside the picture', () => {
  it('leaves a label that fits exactly as it is', () => {
    const svg = one('x="100" y="20" font-size="12" text-anchor="middle"', 'Short &amp; clear');
    expect(fitLabels(svg, measure)).toBe(svg);
  });
  it('moves a label back inside', () => {
    const out = fitLabels(one('x="150" y="20" font-size="10"', 'eleven char'), measure);
    const x = num(out, /<text[^>]*\sx="([\d.]+)"/);
    const size = num(out, /font-size:([\d.]+)px/);
    expect(size).toBeGreaterThanOrEqual(8);
    expect(x + measure('eleven char', size)).toBeLessThanOrEqual(200);
  });
  it('puts a long line on more lines, all inside', () => {
    const words = 'a very long line of words that can never fit on one line of this picture';
    const out = fitLabels(one('x="100" y="50" font-size="10" text-anchor="middle"', words), measure);
    const lines = [...out.matchAll(/<tspan[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(' ')).toBe(words);
    const size = num(out, /font-size:([\d.]+)px/);
    for (const l of lines) expect(measure(l, size)).toBeLessThanOrEqual(200);
  });
  it('reads the size and side from the group or the sheet, one rule after another', () => {
    const long = 'thirty characters in this line';
    expect(fitLabels(one('x="195" y="9"', long, '<g font-size="12" text-anchor="end">', '</g>'), measure)).toContain('x="195"');
    const css = '<style>.r{font-size:4px}.b{font-size:16px}</style>';
    expect(fitLabels(one('x="5" y="9" class="b"', long, css), measure)).toContain('font-size:');
    expect(fitLabels(one('x="5" y="9" class="r"', long, css), measure)).not.toMatch(/style="font-size/);
  });
  it('keeps out of a moved group, and keeps signs safe', () => {
    const moved = one('x="190" y="9" font-size="12"', 'far outside words', '<g transform="translate(-150 0)">', '</g>');
    expect(fitLabels(moved, measure)).toBe(moved);
    expect(fitLabels(one('x="150" y="9" font-size="12"', 'a &lt; b &amp; c &gt; d'), measure)).toContain('a &lt; b &amp; c &gt; d');
  });
  it('stays well-formed with a quoted font in the style and a letter written as a code', () => {
    const out = fitLabels(one(`x="150" y="9" style='font-size:12px;font-family:"Noto Sans"'`, 'caf&#xe9; &#233; and more words'), measure);
    expect(out).toContain('café é and more words');
    expect(out).toContain('font-family:&quot;Noto Sans&quot;');
    expect(slip(out)).toBeNull();
  });
  it('gives an image the namespace it needs, once', () => {
    const out = asPicture('<svg viewBox="0 0 9 9"><g/></svg>');
    expect(out).toMatch(/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(asPicture(out)).toBe(out);
  });
});

describe('the words the tutor writes in a picture', () => {
  it('uses the child language, also when the file carries an old line in the label', () => {
    const texts = { t1: { en: 'The warning', hi: 'चेतावनी' } };
    for (const label of ['<text x="1" data-t="t1"/>', '<text x="1" data-t="t1">t1</text>', '<text x="1" data-t="t1">An older line</text>'])
      expect(fillDiagramTexts(`<svg>${label}<text>H₂O</text></svg>`, texts, 'hi')).toBe('<svg><text x="1">चेतावनी</text><text>H₂O</text></svg>');
  });
});

// The reader forgives a slip in the drawing; an image shows nothing at all. So every picture must be well-formed XML.
function slip(svg: string): string | null {
  const open: string[] = [];
  const rest = svg.replace(/<style>[^<]*<\/style>|<!--[\s\S]*?-->/g, '').replace(/<(\/?)([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/g, (_m, close: string, name: string, attrs: string, self: string) => {
    const names = [...attrs.matchAll(/([\w:-]+)\s*=\s*(?:"[^"]*"|'[^']*')/g)].map((a) => a[1]);
    if (new Set(names).size !== names.length) return '<twice>';
    if (close) return open.pop() === name ? '' : '<unmatched>';
    if (!self) open.push(name);
    return '';
  });
  if (open.length) return `not closed: ${open.join(' ')}`;
  return /<|&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/i.exec(rest) ? rest.trim().slice(0, 80) : null;
}
describe('every lesson picture as an image', () => {
  it('is well-formed, so the tutor can show it', () => {
    expect(slip('<svg a="1" a="2"/>')).not.toBeNull();
    expect(slip('<svg><g></svg>')).not.toBeNull();
    expect(slip('<svg font-family=""Segoe UI""/>')).not.toBeNull();
    const files = (readdirSync('reader/content', { recursive: true }) as string[]).filter((f) => /[\\/]u\.[^\\/]+\.json$/.test(f));
    const bad = files.flatMap((f) =>
      (JSON.parse(readFileSync(join('reader/content', f), 'utf8')) as { topics: { id: string; steps: { svg?: string }[] }[] }).topics.flatMap((t) =>
        t.steps.flatMap((s) => (s.svg && slip(s.svg) ? [`${f} ${t.id}: ${slip(s.svg)}`] : []))
      )
    );
    expect(bad).toEqual([]);
  }, 120_000);
});
