import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CERT_DEFS, findCertDef } from '@/lib/certificates/definitions';
import { askIds } from '@/lib/certificates/studio-form';
import { findToolSpec } from '@/lib/free-tools/specs';
import { ASK, splitSpec } from '@/lib/free-tools/specs/ask';
import { TOOL_EXAMPLES } from '@/demo-fixture/free-tool-examples';
import { blogPosts } from './blog';
import { KIND_ORDER, POPULAR_TOOLS, REMOVED_TOOL_REDIRECTS, TOOL_GROUPS, TRIAL_CTA, findFreeTool, freeTools, listedTools, toolPicture, toolsOfGroup } from './free-tools';

const words = (s: string) => s.trim().split(/\s+/).length;

describe('free tools content meets SEO/AEO rules', () => {
  it('has unique slugs', () => {
    expect(new Set(freeTools.map((t) => t.slug)).size).toBe(freeTools.length);
  });
  for (const t of freeTools) {
    it(`${t.slug}`, () => {
      expect(t.description.length, `${t.slug} description`).toBeGreaterThanOrEqual(150);
      expect(t.description.length, `${t.slug} description`).toBeLessThanOrEqual(160);
      expect(words(t.heroLead), `${t.slug} lead words`).toBeGreaterThanOrEqual(40);
      expect(words(t.heroLead), `${t.slug} lead words`).toBeLessThanOrEqual(60);
      expect(`${t.title} | SchoolingRoot`.length, `${t.slug} title`).toBeLessThanOrEqual(60);
      expect(t.faqs.length, `${t.slug} faqs`).toBeGreaterThanOrEqual(4);
      expect(t.faqs.length, `${t.slug} faqs`).toBeLessThanOrEqual(6);
      expect(t.steps.length, `${t.slug} steps`).toBeGreaterThanOrEqual(3);
      expect(t.problem.length, `${t.slug} problem`).toBeGreaterThan(60);
      expect(t.keywords.length, `${t.slug} keywords`).toBeGreaterThanOrEqual(3);
      if (t.blogSlug) expect(blogPosts.some((p) => p.slug === t.blogSlug), `${t.slug} blog ${t.blogSlug}`).toBe(true);
    });
  }
});

describe('free tools are wired to working screens', () => {
  it('keeps every tool in one job, and a page inside another tool out of the lists', () => {
    expect(listedTools).toHaveLength(26);
    expect(TOOL_GROUPS.flatMap((g) => toolsOfGroup(g.id)).map((t) => t.slug).sort()).toEqual(listedTools.map((t) => t.slug).sort());
    for (const g of TOOL_GROUPS) expect(toolsOfGroup(g.id).length, g.id).toBeGreaterThanOrEqual(4);
    expect(freeTools.filter((t) => t.partOf).map((t) => t.slug)).toEqual(['study-certificate-generator']);
    expect(findFreeTool(findFreeTool('study-certificate-generator')!.partOf!)).toBeDefined();
  });
  it('gives every certificate a page', () => {
    for (const d of CERT_DEFS) expect(findFreeTool(d.slug), d.slug).toBeDefined();
  });
  it('lists every kind in the menu order exactly once', () => {
    expect([...KIND_ORDER].sort()).toEqual([...new Set(freeTools.map((t) => t.kind))].sort());
  });
  it('links each tool to two others that exist', () => {
    for (const t of freeTools) {
      expect(new Set([t.slug, ...t.related]).size, t.slug).toBe(3);
      for (const r of t.related) expect(listedTools.some((o) => o.slug === r), `${t.slug} to ${r}`).toBe(true);
    }
    expect(new Set(POPULAR_TOOLS).size).toBe(6);
    for (const s of POPULAR_TOOLS) expect(listedTools.some((t) => t.slug === s), s).toBe(true);
  });
  it('asks no question and tells no step twice across the tools', () => {
    const qs = freeTools.flatMap((t) => t.faqs.map((f) => f.question));
    expect(qs.filter((x, i) => qs.indexOf(x) !== i)).toEqual([]);
    const texts = freeTools.flatMap((t) => [...t.faqs.map((f) => f.answer), ...t.steps.map((x) => x.text)]);
    expect(texts.filter((x, i) => texts.indexOf(x) !== i)).toEqual([]);
  });
  it('says how many boxes there are, and is right', () => {
    for (const t of freeTools) {
      const n = Number(t.needs.match(/^(\d+) boxes/)?.[1]);
      const def = findCertDef(t.slug);
      if (def) expect(n, t.slug).toBe(askIds(def.type, '', {}).length);
      const ids = ASK[t.slug];
      const spec = findToolSpec(t.slug);
      if (ids && spec && n) expect(n, t.slug).toBe(splitSpec(spec).ask.filter((f) => f.kind !== 'rows').length);
    }
  });
  it('has a small picture of what each tool makes', () => {
    for (const t of freeTools) {
      const file = `public${toolPicture(t.slug)}`;
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size, file).toBeLessThan(25_000);
    }
  });
  it('gives every own-screen tool a component in the page dispatch', () => {
    const page = readFileSync('src/app/free-tools/[slug]/page.tsx', 'utf8');
    for (const t of freeTools.filter((x) => x.kind !== 'decision' && !findCertDef(x.slug))) expect(page, t.slug).toContain(`'${t.slug}':`);
  });
  it('gives every calculator a spec and example values', () => {
    for (const t of freeTools.filter((x) => x.kind === 'decision' && x.slug !== 'exam-marks-analyzer')) {
      expect(findToolSpec(t.slug), t.slug).toBeDefined();
      expect(TOOL_EXAMPLES[t.slug], t.slug).toBeDefined();
    }
  });
  it('keeps the founder’s call to action word for word, linked to the one enquiry page', () => {
    expect(TRIAL_CTA.text).toBe('SchoolingRoot can automate all these types of requests. Book your free 1-month trial session instantly to streamline your workflows.');
    expect(TRIAL_CTA.href).toBe('/book-demo');
  });
  it('redirects every removed tool address and never lists it', () => {
    const config = readFileSync('next.config.js', 'utf8');
    for (const r of REMOVED_TOOL_REDIRECTS) {
      expect(config).toContain(`source: '${r.source}', destination: '${r.destination}', permanent: true`);
      expect(freeTools.some((t) => `/free-tools/${t.slug}` === r.source)).toBe(false);
    }
  });
});
