import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { plans } from '@/content/pricing';
import { resourceSections } from '@/content/resources';

// The site's own answers agree with the product and with each other (C664).
const faqs = resourceSections.find((s) => s.slug === 'faqs')!.faqs!;
const answer = (q: RegExp) => faqs.find((f) => q.test(f.question))!.answer;

describe('public answers', () => {
  it('the cost answer names every paid plan and never says prices are undecided', () => {
    for (const p of plans.filter((x) => x.price)) expect(answer(/cost/)).toContain(p.name);
    expect(answer(/cost/)).not.toMatch(/not fixed/i);
  });
  it('the data answer says what downloads today and what does not', () => {
    expect(answer(/owns the data/)).toContain('CSV files today');
    expect(answer(/owns the data/)).toContain('not live yet');
  });
  // The footer reads this file on every page, the Family app's root layout included: pricing would add about 2 kB to each.
  it('resources.ts stays light: it does not pull in the pricing data', () => {
    expect(readFileSync('src/content/resources.ts', 'utf8')).not.toMatch(/from '\.\/pricing'/);
  });
});
