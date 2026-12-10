import robots from '@/app/robots';
import { companyUrl } from '@/lib/site-config';

export const dynamic = 'force-static';

function formatRules(): string[] {
  const { rules } = robots();
  const list = Array.isArray(rules) ? rules : [rules];
  const lines: string[] = [];
  for (const entry of list) {
    const agents = Array.isArray(entry.userAgent) ? entry.userAgent : [entry.userAgent ?? '*'];
    for (const ua of agents) {
      lines.push(`User-Agent: ${ua}`);
      const allows = Array.isArray(entry.allow) ? entry.allow : entry.allow ? [entry.allow] : [];
      const disallows = Array.isArray(entry.disallow) ? entry.disallow : entry.disallow ? [entry.disallow] : [];
      for (const a of allows) lines.push(`Allow: ${a}`);
      for (const d of disallows) lines.push(`Disallow: ${d}`);
      lines.push('');
    }
  }
  return lines;
}

// Served when netcyberai.com/robots.txt is requested (beforeFiles rewrite in next.config.js),
// keeping the same crawler policy while pointing Sitemap to NetCyberAI's own host sitemap.
export function GET() {
  const companySitemap = new URL('/sitemap.xml', companyUrl).toString();
  const body = [...formatRules(), `Sitemap: ${companySitemap}`, ''].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
