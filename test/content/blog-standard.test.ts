import { describe, expect, it } from 'vitest';
import sitemap from '@/app/sitemap';
import { blogPosts, getBlogPost } from '@/content/blog';
import { blogAuthors } from '@/content/blog-authors';
import type { GuideBlock, GuidePost } from '@/content/contract';
import { findFreeTool } from '@/content/free-tools';
import { blockTexts, countWords, headingId, parseInline, plain } from '@/lib/blog/text';

// The rules every new guide (standard 2) obeys. docs/website/BLOG_WRITING.md says the same to a writer in plain words.
// The posts of the first format are exempt until they are rewritten.
const guides = blogPosts.filter((p): p is GuidePost => p.standard === 2);

const PAGES = new Set(sitemap().map((e) => new URL(e.url).pathname));
const DAY = /^\d{4}-\d{2}-\d{2}$/;
// States a rule, a law, a date or a number: then two sources stand behind it.
const STATES_A_FACT = /\d|\b(rules?|acts?|law|circular|notification|deadline|must|court)\b|नियम|कानून|परिपत्र|अधिसूचना/i;
// Blocks a reader can use as they stand.
const USABLE = new Set<GuideBlock['type']>(['table', 'steps', 'example', 'message', 'notice', 'checklist', 'comparison', 'bars', 'timeline', 'flow']);

const bodyTexts = (g: GuidePost) => g.body.flatMap(blockTexts);
const marked = (g: GuidePost) => [...g.atAGlance.map((f) => f.value), ...bodyTexts(g)];
const all = (g: GuidePost) => [
  g.title, g.description, g.line, g.answerFirst, g.cover.figure, g.cover.label,
  ...g.atAGlance.flatMap((f) => [f.label, f.value]), ...bodyTexts(g), ...(g.hindiSummary ?? []),
  ...g.faqs.flatMap((f) => [f.question, f.answer]), g.nextStep.title, g.nextStep.text, g.nextStep.label,
];
const hrefs = (g: GuidePost) => [
  ...marked(g).flatMap(parseInline).flatMap((p) => (p.kind === 'link' ? [p.href] : [])),
  ...g.body.flatMap((b) => (b.type === 'product' ? [b.href] : b.type === 'tool' ? [`/free-tools/${b.slug}`] : [])),
  g.nextStep.href,
];
const refs = (g: GuidePost) => marked(g).flatMap(parseInline).flatMap((p) => (p.kind === 'ref' ? [p.n] : []));

describe('the guide standard', () => {
  it('there is at least one guide, and no two answer the same search', () => {
    expect(guides.length).toBeGreaterThan(0);
    const keywords = guides.map((g) => g.keyword.trim().toLowerCase().replace(/\s+/g, ' '));
    expect(new Set(keywords).size, keywords.join(' | ')).toBe(keywords.length);
    const titles = blogPosts.map((p) => p.title.toLowerCase());
    expect(new Set(titles).size).toBe(titles.length);
  });

  for (const g of guides) {
    describe(g.slug, () => {
      it('title 60 or fewer, description 150 to 160, a short line and cover', () => {
        expect(g.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(g.title.length, 'title').toBeLessThanOrEqual(60);
        expect(g.description.length, 'description').toBeGreaterThanOrEqual(150);
        expect(g.description.length, 'description').toBeLessThanOrEqual(160);
        expect(g.line.length, 'line').toBeLessThanOrEqual(90);
        expect(g.cover.figure.length, 'cover figure').toBeLessThanOrEqual(8);
        expect(g.cover.label.length, 'cover label').toBeLessThanOrEqual(32);
        // A number on the cover is one the guide states and cites, never a new claim.
        const said = [g.answerFirst, ...marked(g)].map(plain).join(' ');
        for (const n of `${g.cover.figure} ${g.cover.label}`.match(/\d[\d,.]*/g) ?? []) expect(said, `cover number ${n}`).toContain(n);
      });

      it('answers in 40 to 60 words, with no marks, and gives 3 to 6 facts at a glance', () => {
        const n = countWords(g.answerFirst);
        expect(n, 'answer words').toBeGreaterThanOrEqual(40);
        expect(n, 'answer words').toBeLessThanOrEqual(60);
        for (const t of [g.answerFirst, g.title, g.description, g.line, ...(g.hindiSummary ?? []), ...g.faqs.flatMap((f) => [f.question, f.answer]), ...g.body.flatMap((b) => (b.type === 'tool' || b.type === 'product' ? [b.text] : []))])
          expect(parseInline(t).every((p) => p.kind === 'text'), `no marks are drawn in: ${t}`).toBe(true);
        expect(g.atAGlance.length).toBeGreaterThanOrEqual(3);
        expect(g.atAGlance.length).toBeLessThanOrEqual(6);
      });

      it('has sections, mostly asked as questions, each with its own address, and something to use', () => {
        const headings = g.body.flatMap((b) => (b.type === 'heading' ? [b.text] : []));
        expect(headings.length).toBeGreaterThanOrEqual(3);
        expect(headings.filter((h) => h.trim().endsWith('?')).length / headings.length, 'share of question headings').toBeGreaterThanOrEqual(0.6);
        const ids = headings.map(headingId);
        expect(new Set(ids).size, 'two headings read the same').toBe(ids.length);
        expect(g.body.some((b) => USABLE.has(b.type)), 'a table, steps, example, message, notice, checklist or drawing').toBe(true);
        for (const b of g.body) {
          if (b.type === 'table') for (const row of b.rows) expect(row.length, `${b.caption}: ${row[0]}`).toBe(b.columns.length);
          if (b.type === 'message') expect(Boolean(b.en || b.hi), `${b.title} has no message`).toBe(true);
          if (b.type === 'tool') expect(findFreeTool(b.slug), b.slug).toBeDefined();
        }
        if (g.faqs.length) {
          expect(g.faqs.length).toBeGreaterThanOrEqual(2);
          expect(g.faqs.length).toBeLessThanOrEqual(6);
        }
        if (g.language === 'en') expect(g.hindiSummary?.length, 'an English guide carries its main points in Hindi').toBeGreaterThanOrEqual(3);
      });

      it('stands on two or more https sources read by a person, each marked where it is used', () => {
        if (!g.ourView || STATES_A_FACT.test(all(g).map(plain).join(' '))) expect(g.sources.length, 'sources').toBeGreaterThanOrEqual(2);
        expect(new Set(g.sources.map((s) => s.url)).size).toBe(g.sources.length);
        for (const s of g.sources) {
          expect(new URL(s.url).protocol, s.url).toBe('https:');
          expect(s.checkedOn, s.url).toMatch(DAY);
          expect(s.checkedOn <= g.factsCheckedOn, `${s.url} was read after the facts were checked`).toBe(true);
          expect(s.publisher, `${s.url} names its publisher`).toBeTruthy();
        }
        const used = new Set(refs(g));
        for (const n of used) expect(g.sources[n - 1], `[^${n}] points at no source`).toBeDefined();
        g.sources.forEach((s, i) => expect(used.has(i + 1), `${s.label} is listed but never marked with [^${i + 1}]`).toBe(true));
      });

      it('has true dates and a real author entry', () => {
        for (const d of [g.publishedOn, g.factsCheckedOn, ...(g.updatedOn ? [g.updatedOn] : [])]) expect(d).toMatch(DAY);
        if (g.updatedOn) expect(g.updatedOn > g.publishedOn).toBe(true);
        if (g.author) expect(blogAuthors[g.author], g.author).toBeDefined();
      });

      it('links only to pages that exist', () => {
        for (const href of hrefs(g)) {
          if (href.startsWith('https://')) continue;
          expect(href.startsWith('/'), href).toBe(true);
          expect(PAGES.has(href.replace(/[#?].*$/, '')), `${href} is not a page of the site`).toBe(true);
        }
      });

      it('names its version in the other language, and that one names it back', () => {
        if (!g.counterpart) return;
        const other = getBlogPost(g.counterpart);
        expect(other?.standard, g.counterpart).toBe(2);
        expect((other as GuidePost).counterpart).toBe(g.slug);
        expect((other as GuidePost).language).not.toBe(g.language);
      });

      it('keeps the site’s words: no ERP for ourselves, no dash as punctuation, no promise we dropped', () => {
        const texts = all(g).map(plain);
        for (const sentence of texts.flatMap((t) => t.split(/(?<=[.?!।])\s+/)))
          expect(/\bERP\b/i.test(sentence) && /SchoolingRoot|\b(we|our|us)\b/i.test(sentence), sentence).toBe(false);
        for (const t of texts) {
          expect(t, 'use a comma, a colon or a full stop').not.toMatch(/—|\s[–-]\s/);
          expect(t).not.toMatch(/money.?back|save 10\+? hours/i);
        }
      });
    });
  }
});
