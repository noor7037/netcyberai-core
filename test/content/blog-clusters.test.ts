import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blogPosts } from '@/content/blog';
import { legacyCards } from '@/content/blog-legacy';
import { blogTopics, topicOf } from '@/content/blog/topics';
import { findProduct } from '@/content/catalog';

// C471: every blog post sits in one topic, which links it to its product page and its neighbours. A post whose file is
// in no topic list would have no link pointing at it, and no address at all.
describe('blog topics', () => {
  it('every post file is listed in exactly one topic, under its own file name', () => {
    const files = readdirSync('src/content/blog').filter((f) => f.endsWith('.ts') && f !== 'index.ts').map((f) => f.replace(/\.ts$/, ''));
    const listed = blogTopics.flatMap((t) => t.posts.map((p) => p.slug));
    expect([...listed].sort()).toEqual([...files].sort());
    expect(new Set(listed).size).toBe(listed.length);
  });

  it('a guide names the topic it is listed under', () => {
    for (const t of blogTopics) for (const p of t.posts) if (p.standard === 2) expect(p.topic, p.slug).toBe(t.id);
  });

  it('every topic has a product page as its pillar and at least one post', () => {
    for (const t of blogTopics) {
      expect(findProduct(t.pillar.replace('/products/', '')), t.id).toBeDefined();
      expect(t.posts.length, t.id).toBeGreaterThanOrEqual(1);
    }
    expect(topicOf('haryana-form-6-fee-hike-compliance-guide')?.id).toBe('fees');
  });

  it('the blog runs newest first', () => {
    const days = blogPosts.map((p) => p.publishedOn);
    expect(days).toEqual([...days].sort().reverse());
  });

  it('the first format’s card words cover those posts and no others', () => {
    expect(Object.keys(legacyCards).sort()).toEqual(blogPosts.filter((p) => p.standard !== 2).map((p) => p.slug).sort());
  });
});
