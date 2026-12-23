import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import HindiSchoolManagementPage, { metadata as smMeta } from '@/app/hi/school-management-software/page';
import HindiSchoolFeesPage, { metadata as feeMeta } from '@/app/hi/school-fee-software/page';
import sitemap from '@/app/sitemap';
import { GET as getLlmsTxt } from '@/app/llms.txt/route';
import { plans } from '@/content/pricing';

// The Hindi landing pages (C659): Hindi-marked, priced from src/content/pricing.ts, honest about WhatsApp, and found.
const PAGES = [
  { Page: HindiSchoolManagementPage, meta: smMeta, path: '/hi/school-management-software', english: '/products/school-management' },
  { Page: HindiSchoolFeesPage, meta: feeMeta, path: '/hi/school-fee-software', english: '/products/fees-billing' },
];

describe('Hindi landing pages (C659)', () => {
  it.each(PAGES)('$path is marked Hindi, links its English page and states WhatsApp honestly', ({ Page, meta, path, english }) => {
    const html = renderToStaticMarkup(h(Page));
    expect(html.startsWith('<div lang="hi">')).toBe(true);
    expect(html).toContain(`href="${english}"`);
    expect(html).toContain('Meta से मंज़ूर होते ही');
    expect(html).toContain('href="/start-pilot"');
    const url = `https://www.schoolingroot.com${path}`;
    expect(meta.alternates?.canonical).toBe(url);
    expect(meta.alternates?.languages).toEqual({ 'hi-IN': url });
    expect((meta.openGraph as { locale?: string })?.locale).toBe('hi_IN');
  });

  it('shows each paid plan at the price src/content/pricing.ts publishes, never a typed number', () => {
    const html = renderToStaticMarkup(h(HindiSchoolFeesPage));
    for (const p of plans.filter((x) => x.price)) {
      expect(html).toContain(`₹${p.price?.monthly} <span`);
    }
  });

  it('both pages are in the sitemap and llms.txt', async () => {
    const urls = sitemap().map((e) => e.url);
    const llms = await getLlmsTxt().text();
    for (const { path } of PAGES) {
      expect(urls).toContain(`https://www.schoolingroot.com${path}`);
      expect(llms).toContain(`https://www.schoolingroot.com${path}`);
    }
  });
});
