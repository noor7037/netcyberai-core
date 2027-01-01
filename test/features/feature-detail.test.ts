import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { FeatureDetail } from '@/content/features/types';

const base = {
  blurb: 'A short line.',
  icon: 'check',
  tone: 'product',
  lead: 'The lead line.',
  metaDescription: 'Meta.',
  howItWorks: [
    { title: 'First step', detail: 'Do the first thing.' },
    { title: 'Second step', detail: 'Do the second thing.' },
  ],
  whatYouGet: ['A thing you get'],
  job: 'examine',
  faqs: [{ question: 'Is it a question?', answer: 'Yes.' }],
  related: [],
} as const;

const school = { ...base, slug: 'school-sample', audience: 'school', module: 'exams', stage: 'now', name: 'School sample', title: 'School sample title' } as unknown as FeatureDetail;
const family = { ...base, slug: 'family-sample', audience: 'family', name: 'Family sample', title: 'Family sample title' } as unknown as FeatureDetail;

vi.mock('@/content/features', () => ({
  featureDetails: [school, family],
  schoolFeatureDetails: [school],
  familyFeatureDetails: [family],
  featureDetail: (s: string) => [school, family].find((f) => f.slug === s),
}));

describe('FeatureDetailView', () => {
  const link = { href: '/features/family-sample', name: 'Family sample', blurb: 'A short line.', icon: 'check' as const };

  it('renders a school feature with its steps, whether it can be used now, and the school’s next step', async () => {
    const { FeatureDetailView } = await import('@/components/features/FeatureDetailView');
    const { AVAILABILITY_LABEL } = await import('@/content/pricing');
    const html = renderToStaticMarkup(createElement(FeatureDetailView, { feature: school, related: [link] }));
    for (const t of ['School sample title', 'For schools', 'First step', 'Second step', AVAILABILITY_LABEL.now, '/features/family-sample', 'href="/book-demo"']) expect(html).toContain(t);
  });

  it('a family feature leads to TopperRoot and never to a school form', async () => {
    const { FeatureDetailView } = await import('@/components/features/FeatureDetailView');
    const html = renderToStaticMarkup(createElement(FeatureDetailView, { feature: family, related: [] }));
    expect(html).toContain('href="/topperroot"');
    expect(html).not.toMatch(/href="\/(contact|book-demo|get-started|start-pilot)/);
    expect(html).not.toContain('Family app');
  });
});

describe('sitemap', () => {
  it('lists /features/<slug> for every feature detail', async () => {
    const sitemap = (await import('@/app/sitemap')).default;
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.endsWith('/features/school-sample'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/features/family-sample'))).toBe(true);
  });
});
