import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import BlogIndexPage from '@/app/blog/page';
import BlogPostPage, { generateMetadata } from '@/app/blog/[slug]/page';
import { GuideBlocks } from '@/components/blog/GuideBlocks';
import { blogPosts } from '@/content/blog';
import type { GuideBlock } from '@/content/contract';
import { blogLabels } from '@/lib/blog/labels';
import { blockTexts, parseInline, plain } from '@/lib/blog/text';

const decode = (s: string) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// The page's words, without tags or structured data, and with the source numbers taken out.
const words = (html: string) => decode(html.replace(/<script\b[^]*?<\/script>/g, '').replace(/<sup\b[^]*?<\/sup>/g, '').replace(/<[^>]+>/g, ''));
const ld = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)].map((m) => JSON.parse(m[1]) as Record<string, unknown>);

describe('every post is drawn by the one template', () => {
  it.each(blogPosts.map((p) => [p.slug, p] as const))('%s loses no words, link, question or source', (_slug, post) => {
    const html = renderToStaticMarkup(h(BlogPostPage, { params: { slug: post.slug } }));
    const text = words(html);
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    // A source mark is a link to its source; a reader never sees the raw mark.
    expect(text).not.toContain('[^');
    for (const t of [post.title, post.answerFirst, ...post.faqs.flatMap((f) => [f.question, f.answer]), ...post.sources.map((s) => s.label), ...post.body.flatMap((b) => blockTexts(b))]) expect(text).toContain(plain(t));
    for (const href of post.body.flatMap((b) => blockTexts(b)).flatMap(parseInline).flatMap((p) => (p.kind === 'link' ? [p.href] : []))) expect(decode(html)).toContain(`href="${href}"`);
    for (const s of post.sources) expect(decode(html)).toContain(`href="${s.url}"`);

    const data = ld(html);
    const article = data.find((d) => d['@type'] === 'BlogPosting')!;
    expect(article.datePublished).toBe(post.publishedOn);
    expect((article.citation as unknown[] | undefined)?.length ?? 0).toBe(post.sources.length);
    expect(data.some((d) => d['@type'] === 'BreadcrumbList')).toBe(true);
    expect(data.some((d) => d['@type'] === 'FAQPage')).toBe(post.faqs.length > 0);
    expect(data.some((d) => d['@type'] === 'HowTo')).toBe(post.standard !== 2 && Boolean(post.howTo));
  });

  it('the list links every post, grouped by topic', () => {
    const html = renderToStaticMarkup(h(BlogIndexPage));
    for (const p of blogPosts) expect(html, p.slug).toContain(`href="/blog/${p.slug}"`);
    expect(html).toContain('id="topic-rules"');
    expect(html).toContain('type="search"');
  });

  it('a guide’s own address is its canonical and first language address', () => {
    const meta = generateMetadata({ params: { slug: 'cbse-class-9-11-registration-what-to-check' } });
    expect(meta.alternates?.canonical).toBe('https://www.schoolingroot.com/blog/cbse-class-9-11-registration-what-to-check');
    expect(Object.keys(meta.alternates?.languages ?? {})).toEqual(['en-IN']);
  });
});

describe('every block a writer may use is drawn', () => {
  const blocks: GuideBlock[] = [
    { type: 'heading', text: 'What is it?' },
    { type: 'subheading', text: 'A smaller part' },
    { type: 'paragraph', text: 'Plain, **bold**, *italic*, [a link](/blog) and a fact.[^1]' },
    { type: 'list', items: ['One', 'Two'] },
    { type: 'table', caption: 'A table', columns: ['Name', 'Value'], rows: [['A', '1']], note: 'A note' },
    { type: 'table', caption: 'A wide table', columns: ['Name', 'Value'], rows: [['A', '1']], wide: true },
    { type: 'steps', title: 'Steps', items: [{ title: 'First', text: 'Do this' }] },
    { type: 'example', title: 'Example', given: [{ label: 'Students', value: '40' }], lines: [{ text: 'Times two', sum: '40 × 2 = 80' }], result: 'It is 80.' },
    { type: 'message', title: 'A message', when: 'On Monday', en: 'Dear [name]', hi: 'प्रिय [नाम]' },
    { type: 'notice', title: 'A notice', to: 'To all parents', subject: 'Holiday', body: ['School is closed.'], signoff: ['Principal'] },
    { type: 'checklist', title: 'A list', items: ['Tick me'] },
    { type: 'comparison', title: 'Two ways', options: [{ name: 'Paper', bestFor: 'small schools', good: ['cheap'], watch: ['slow'] }, { name: 'App', bestFor: 'large schools', good: ['quick'], watch: ['needs a phone'] }] },
    { type: 'callout', kind: 'legal', title: 'Not legal advice', text: 'Ask a lawyer.' },
    { type: 'bars', title: 'Bars', points: [{ label: 'On time', value: 1, display: '₹1' }, { label: 'Late', value: 4, display: '₹4', highlight: true }] },
    { type: 'timeline', title: 'Dates', points: [{ date: '1 April', label: 'Session starts', detail: 'Doors open.' }] },
    { type: 'flow', title: 'Flow', steps: [{ title: 'Ask' }, { title: 'Answer', text: 'In a day' }] },
    { type: 'tool', slug: 'student-data-check', text: 'Finds mismatches.' },
    { type: 'product', status: 'planned', text: 'We are building this.', href: '/products', label: 'See products' },
  ];
  it.each(['en', 'hi'] as const)('in %s, with all its words', (language) => {
    const html = renderToStaticMarkup(h(GuideBlocks, { blocks, language, labels: blogLabels(language) }));
    for (const t of blocks.flatMap(blockTexts)) expect(words(html)).toContain(plain(t));
    expect(html).toContain('href="#source-1"');
    expect(html).toContain('<strong');
    expect(html).toContain('lang="hi"');
    expect(html).toContain('width="25%"');
  });
  it('an unknown tool stops the build instead of drawing an empty card', () => {
    expect(() => renderToStaticMarkup(h(GuideBlocks, { blocks: [{ type: 'tool', slug: 'no-such-tool', text: 'x' }], language: 'en', labels: blogLabels('en') }))).toThrow(/No free tool/);
  });
});
