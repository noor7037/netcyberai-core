import pageDates from '@/content/page-dates.json';
import { companyUrl } from '@/lib/site-config';

export const dynamic = 'force-static';

const DATES: Readonly<Record<string, string>> = pageDates;

// Sitemap served exclusively when netcyberai.com/sitemap.xml is requested
// (via next.config.js beforeFiles rewrite), so Google Search Console on
// sc-domain:netcyberai.com never sees cross-domain schoolingroot.com URLs.
export function GET() {
  const lastmod = DATES['/company'] ?? DATES['/'];
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '<url>',
    `<loc>${companyUrl}</loc>`,
    ...(lastmod ? [`<lastmod>${lastmod}</lastmod>`] : []),
    '</url>',
    '</urlset>',
  ].join('\n');

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
