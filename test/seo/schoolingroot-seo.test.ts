import { describe, expect, it } from 'vitest';
import { organizationJsonLd, softwareApplicationJsonLd } from '@/lib/seo';
import { GET as getLlmsTxt } from '@/app/llms.txt/route';
import { GET as getLlmsFullTxt } from '@/app/llms-full.txt/route';
import { GET as getCompanySitemap } from '@/app/company-sitemap.xml/route';
import robots from '@/app/robots';

describe('SchoolingRoot SEO and AI SEO', () => {
  it('Organization JSON-LD identifies SchoolingRoot with NetCyberAI as parentOrganization and empty sameAs', () => {
    const org = organizationJsonLd() as Record<string, unknown>;
    expect(org.name).toBe('SchoolingRoot');
    expect(org.url).toBe('https://www.schoolingroot.com');
    expect(org.sameAs).toEqual([]);
    expect((org.parentOrganization as Record<string, unknown>)?.name).toBe('NetCyberAI');
    expect((org.parentOrganization as Record<string, unknown>)?.url).toBe('https://www.netcyberai.com/company');
  });

  it('SoftwareApplication JSON-LD covers EducationalApplication on Web and Android with INR offers', () => {
    const app = softwareApplicationJsonLd() as Record<string, unknown>;
    expect(app.name).toBe('SchoolingRoot');
    expect(app.applicationCategory).toBe('EducationalApplication');
    expect(app.operatingSystem).toBe('Web, Android');
    expect(Array.isArray(app.offers)).toBe(true);
    expect((app.offers as unknown[]).length).toBeGreaterThanOrEqual(4);
  });

  it('llms.txt covers all ecosystem apps, INR pricing and links to llms-full.txt', async () => {
    const res = getLlmsTxt();
    expect(res.status).toBe(200);
    const body = await res.text();
    for (const term of ['SchoolingRoot', 'TeacherRoot', 'TopperRoot', 'Focus Lock', 'NetCyberAI', 'llms-full.txt', '₹15', '₹30', '₹50']) {
      expect(body).toContain(term);
    }
  });

  it('llms-full.txt returns complete structured reference', async () => {
    const res = getLlmsFullTxt();
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('# SchoolingRoot — Complete AI Reference');
    expect(body).toContain('## Ecosystem Apps');
    expect(body).toContain('## Pricing (INR per enrolled student)');
  });

  it('company-sitemap.xml serves only the canonical NetCyberAI company URL', async () => {
    const res = getCompanySitemap();
    expect(res.status).toBe(200);
    const xml = await res.text();
    expect(xml).toContain('<loc>https://www.netcyberai.com/company</loc>');
    expect(xml).not.toContain('schoolingroot.com');
  });

  it('robots.txt includes required search and AI crawlers', () => {
    const out = robots();
    const rules = Array.isArray(out.rules) ? out.rules : [out.rules];
    const agents = new Set(rules.map((r) => r.userAgent));
    for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended']) {
      expect(agents.has(bot)).toBe(true);
    }
  });
});
