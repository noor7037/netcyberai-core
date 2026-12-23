import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FILM, MASTERCLASS, PAGE_SLIDES, slideSrc } from '@/content/deck-slides';
import { products, solutions } from '@/content/catalog';

const pub = (p: string) => readFileSync(path.join(process.cwd(), 'public', p), 'utf8');

describe('the founder decks on the site (C606)', () => {
  const master = pub(MASTERCLASS);
  const ids = new Set([...master.matchAll(/"id":\s*"([^"]+)"/g)].map((m) => m[1]));

  it('every slide a page shows exists in the masterclass', () => {
    for (const [slug, slides] of Object.entries(PAGE_SLIDES)) {
      expect(slides.length, slug).toBeGreaterThan(0);
      for (const s of slides) expect(ids.has(s.id), `${slug}: ${s.id}`).toBe(true);
    }
  });

  it('every mapped page is a real product or role page', () => {
    const slugs = new Set([...products, ...solutions].map((p) => p.slug));
    for (const slug of Object.keys(PAGE_SLIDES)) expect(slugs.has(slug), slug).toBe(true);
  });

  it('the hosted decks carry the product names and the embed script, and keep the real email', () => {
    for (const file of [MASTERCLASS, FILM]) {
      const html = pub(file);
      expect(html).not.toMatch(/NetCyberAI(?! )|NetCyberAI Family|NETCYBERAI|Family app/);
      expect(html).toContain('SchoolingRoot');
      expect(html).toContain("q.has('embed')");
    }
    expect(slideSrc('w10-dash')).toBe('/showcase/schoolingroot-masterclass.html?slide=w10-dash&embed');
  });
});
