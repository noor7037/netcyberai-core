import { describe, expect, it } from 'vitest';
import { HELP_ARTICLES } from '@/content/help/articles';
import { helpDescription, helpLead, notPublicSlugs, publicHelp, publicHelpGroups } from '@/content/help/public';

// The guides at /help are the staff's own, without the ones named as not public, and give nothing away.
describe('public help', () => {
  it('leaves out real guides only, and puts every public one in a group', () => {
    const all = new Set(HELP_ARTICLES.map((a) => a.slug));
    for (const s of notPublicSlugs) expect(all.has(s), s).toBe(true);
    expect(publicHelpGroups.flatMap((g) => g.articles)).toHaveLength(publicHelp.length);
    // A guide on neither list is new: it stays inside the app until someone reads it for the public one.
    expect(publicHelp.filter((a) => notPublicSlugs.includes(a.slug))).toEqual([]);
    expect(publicHelp.length).toBeGreaterThan(50);
  });
  it.each(publicHelp.map((a) => [a.slug, a] as const))('%s is safe to publish and fits the SEO rules', (_, a) => {
    const text = JSON.stringify([a.title, a.summary, a.steps, a.tips]);
    expect(text).not.toMatch(/api\/mcp|access token|webhook|\bWABA\b|setup key|Control\b.*NetCyberAI|super_admin|supabase/i);
    const words = helpLead(a).trim().split(/\s+/).length;
    expect(words, helpLead(a)).toBeGreaterThanOrEqual(15);
    expect(words).toBeLessThanOrEqual(60);
    const d = helpDescription(a);
    expect(d.length, d).toBeGreaterThanOrEqual(150);
    expect(d.length).toBeLessThanOrEqual(160);
  });
});
