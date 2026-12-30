import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// C672: a picture's label is always filled from its own words in the child's language, also when the file carries
// something inside the label (an English line, or a code such as "t1", which children saw in Class 10 English).
const source = readFileSync('reader/reader.js', 'utf8');
const at = source.indexOf('  function svgFill(s) {');
const body = source.slice(at, source.indexOf('\n  }\n', at) + 4);
const fillFor = (lang: 'en' | 'hi') =>
  new Function('t', 'esc', 'scopeCss', `let dgmSeq = 0; ${body} return svgFill;`)(
    (v: Record<string, string>) => v[lang],
    (v: string) => v,
    (v: string) => v
  ) as (s: { svg: string; texts: Record<string, { en: string; hi: string }> }) => string;

const texts = { t1: { en: 'The warning', hi: 'चेतावनी' } };

describe('a picture label in the chapter reader', () => {
  for (const [name, label] of [
    ['an empty label', '<text x="1" data-t="t1"/>'],
    ['a label with a code in it', '<text x="1" data-t="t1">t1</text>'],
    ['a label with an old English line in it', '<text x="1" data-t="t1">An older line</text>'],
  ]) {
    it(`fills ${name} in English and in Hindi, and leaves other text alone`, () => {
      const svg = `<svg viewBox="0 0 9 9">${label}<text x="2">H₂O</text></svg>`;
      expect(fillFor('en')({ svg, texts })).toContain('>The warning</text><text x="2">H₂O</text>');
      const hi = fillFor('hi')({ svg, texts });
      expect(hi).toContain('>चेतावनी</text><text x="2">H₂O</text>');
      expect(hi).not.toMatch(/older line|>t1</);
    });
  }
});
