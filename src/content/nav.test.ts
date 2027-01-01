import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { products, solutions } from './catalog';
import { freeTools } from './free-tools';
import { FOOTER_GROUPS, NAV_APPS, NAV_JOBS, NAV_PLAIN, NAV_TOOLS } from './nav';

const inMenu = [...NAV_APPS, ...NAV_JOBS, ...NAV_TOOLS, ...NAV_PLAIN];
const all = [...inMenu, ...FOOTER_GROUPS.flatMap((g) => g.links)];

describe('the public menu and footer', () => {
  it('lead only to pages that exist', () => {
    for (const { href } of all) {
      const [, root, slug] = href.split('/');
      if (root === 'products') expect(products.some((p) => p.slug === slug), href).toBe(true);
      else if (root === 'solutions') expect(solutions.some((s) => s.slug === slug), href).toBe(true);
      else if (root === 'free-tools' && slug) expect(freeTools.some((t) => t.slug === slug), href).toBe(true);
      else expect(existsSync(`src/app${href}/page.tsx`), href).toBe(true);
    }
  });

  it('never lead to an address that redirects', async () => {
    // @ts-expect-error -- next.config.js is CommonJS
    const config = (await import('../../next.config.js')).default as { redirects: () => Promise<{ source: string; has?: unknown }[]> };
    const moved = new Set((await config.redirects()).filter((r) => !r.has).map((r) => r.source));
    for (const { href } of all) expect(moved.has(href), href).toBe(false);
  });

  it('stay short: six links to a group, five groups in the bar, about eighteen links in the footer', () => {
    for (const g of [NAV_APPS, NAV_JOBS, NAV_TOOLS]) expect(g.length).toBeLessThanOrEqual(6);
    expect(NAV_PLAIN.length + 2).toBeLessThanOrEqual(5);
    expect(FOOTER_GROUPS).toHaveLength(4);
    expect(FOOTER_GROUPS.flatMap((g) => g.links).length).toBeLessThanOrEqual(19);
  });
});
