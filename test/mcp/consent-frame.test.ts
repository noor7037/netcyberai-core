import { describe, expect, it } from 'vitest';

// C628: Allow on the assistant sign-in page is one tap, so no other site may frame the page and steer that tap.
describe('the assistant sign-in page cannot be framed', () => {
  it('sends X-Frame-Options DENY and frame-ancestors none, and is never cached', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const config = require('../../next.config.js') as { headers: () => Promise<{ source: string; headers: { key: string; value: string }[] }[]> };
    const rule = (await config.headers()).find((r) => r.source === '/oauth/authorize');
    const h = Object.fromEntries((rule?.headers ?? []).map((x) => [x.key, x.value]));
    expect(h['X-Frame-Options']).toBe('DENY');
    expect(h['Content-Security-Policy']).toBe("frame-ancestors 'none'");
    expect(h['Cache-Control']).toContain('no-store');
  });
});
