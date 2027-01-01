import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// The founder's two presentation decks (C606) are still served for his own talks. No page links to them: they are in
// Hinglish, hold 102 slides, and show things that are not built.
const DECKS = ['/showcase/schoolingroot-masterclass.html', '/showcase/schoolingroot-film.html'];
const pub = (p: string) => readFileSync(path.join(process.cwd(), 'public', p), 'utf8');

describe('the founder decks', () => {
  it('carry the product names', () => {
    for (const file of DECKS) {
      const html = pub(file);
      expect(html).not.toMatch(/NetCyberAI(?! )|NetCyberAI Family|NETCYBERAI|Family app/);
      expect(html).toContain('SchoolingRoot');
    }
  });

  it('are kept out of search', async () => {
    // @ts-expect-error -- next.config.js is CommonJS
    const config = (await import('../../next.config.js')).default as { headers: () => Promise<{ source: string; headers: { key: string; value: string }[] }[]> };
    const rule = (await config.headers()).find((h) => h.source.startsWith('/showcase/'));
    expect(rule?.headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex' });
  });
});
