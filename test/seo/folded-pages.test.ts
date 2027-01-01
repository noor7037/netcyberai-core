import { describe, expect, it } from 'vitest';
import { products, solutions } from '@/content/catalog';
import { featureDetails } from '@/content/features';

// A page that was folded into another takes one hop, lands on a page that exists, and is gone from the lists.
describe('folded pages', async () => {
  // @ts-expect-error -- next.config.js is CommonJS
  const config = (await import('../../next.config.js')).default as { redirects: () => Promise<{ source: string; destination: string; permanent: boolean; has?: unknown }[]> };
  const own = (await config.redirects()).filter((r) => !r.has);
  const from = new Map(own.map((r) => [r.source, r]));
  const listed = new Set([...products.map((p) => `/products/${p.slug}`), ...solutions.map((s) => `/solutions/${s.slug}`), ...featureDetails.map((f) => `/features/${f.slug}`)]);

  it('each old address is a permanent redirect to a page that is not itself redirected', () => {
    for (const source of ['/products/communication', '/solutions/finance', '/features/teacher-impact-card-principal-only', '/features/parent-weekly-confidence-brief', '/features/haryana-form-6-fee-advisory', '/features/your-own-syllabus', '/features/draw-studio', '/features/family-app-getting-started', '/resources', '/resources/help-center', '/resources/faqs', '/resources/api-docs']) {
      const r = from.get(source);
      expect(r?.permanent, source).toBe(true);
      expect(from.has(r!.destination), `${source} takes two hops`).toBe(false);
      expect(listed.has(source), source).toBe(false);
      if (/^\/(products|solutions|features)\//.test(r!.destination)) expect(listed.has(r!.destination), r!.destination).toBe(true);
    }
  });
});
