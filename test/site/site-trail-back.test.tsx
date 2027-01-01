// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

let path = '/book-demo';
vi.mock('next/navigation', () => ({ usePathname: () => path, useRouter: () => ({ back() {}, push() {} }) }));

describe('the Back button above a public page', () => {
  it('never reads “Back to” with no name after it', async () => {
    const { SiteTrail } = await import('@/components/layout/SiteTrail');
    path = '/book-demo';
    expect(renderToStaticMarkup(<SiteTrail />)).toContain('aria-label="Back"');
    path = '/blog';
    expect(renderToStaticMarkup(<SiteTrail />)).toContain('aria-label="Back to Resources"');
  });
});
