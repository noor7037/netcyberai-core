import { describe, expect, it } from 'vitest';
import { products, solutions, type CatalogPage } from './catalog';
import { moduleStatus } from './module-status';
import { pageLink } from './page-links';
import { moduleRows } from './pricing';

// Every product and role page: the SEO rules scripts/seo_audit.py checks on the built page, and the rules that keep the
// page true (the head of catalog.ts), so a copy edit fails here in seconds.
const words = (s: string) => s.trim().split(/\s+/).length;
const pages: CatalogPage[] = [...products, ...solutions];
const text = (p: CatalogPage) => [p.heroTitle, p.heroLead, p.menuBlurb, p.description, ...p.today, ...(p.whatsapp ?? []), ...(p.notYet ?? []), ...p.facts.flatMap((f) => [f.title, f.detail]), ...p.faqs.flatMap((f) => [f.question, f.answer])].join('\n');

it('has unique slugs in each list', () => {
  for (const list of [products, solutions]) expect(new Set(list.map((p) => p.slug)).size).toBe(list.length);
});

describe.each(pages.map((p) => [p.slug, p] as const))('%s', (_, p) => {
  it('meets the SEO rules', () => {
    expect(p.description.length).toBeGreaterThanOrEqual(150);
    expect(p.description.length).toBeLessThanOrEqual(160);
    expect(`${p.title} | SchoolingRoot`.length).toBeLessThanOrEqual(60);
    expect(words(p.heroLead)).toBeGreaterThanOrEqual(15);
    expect(words(p.heroLead)).toBeLessThanOrEqual(45);
    expect(p.faqs.length).toBeGreaterThanOrEqual(2);
    expect(p.faqs.length).toBeLessThanOrEqual(3);
  });

  it('is short, and every link is a page we have', () => {
    expect(p.facts.length).toBeGreaterThanOrEqual(3);
    expect(p.facts.length).toBeLessThanOrEqual(5);
    expect(p.today.length).toBeLessThanOrEqual(7);
    for (const href of p.related) expect(pageLink(href).href).toBe(href);
  });

  it('says what is missing when a module is not fully live, and stands on no module that is only planned', () => {
    for (const m of p.modules) expect(['live', 'partial'], m).toContain(moduleStatus[m].status);
    if (p.modules.some((m) => moduleStatus[m].status === 'partial')) expect([...(p.whatsapp ?? []), ...(p.notYet ?? [])].length).toBeGreaterThan(0);
  });

  it('makes no claim the site may not make', () => {
    const t = text(p);
    expect(t).not.toMatch(/\bERP\b|guarantee|D-3|D\+\d|one click|Impact Card|health score|tenant|append-only/i);
    // A figure of time saved or a result has not been measured in any school.
    expect(t).not.toMatch(/\d+ ?(hours|minutes) (saved|less)|save \d+/i);
  });
});

it('nothing marked "in development" on the pricing page is presented as working', () => {
  const building = moduleRows.filter((r) => r.status === 'building').flatMap((r) => r.module.split(/ and |, /));
  for (const p of pages) for (const b of building) expect(p.today.join(' '), `${p.slug}: ${b}`).not.toContain(b);
});

it('only the two pages that have a Hindi page link to one (C659)', () => {
  expect(Object.fromEntries(pages.filter((p) => p.hindiPage).map((p) => [p.slug, p.hindiPage]))).toEqual({
    'school-management': '/hi/school-management-software',
    'fees-billing': '/hi/school-fee-software',
  });
});
