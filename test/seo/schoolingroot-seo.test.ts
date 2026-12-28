import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { netcyberaiOrganizationJsonLd, organizationJsonLd, softwareApplicationJsonLd } from '@/lib/seo';
import { solutions } from '@/content/catalog';
import { GET as getLlmsTxt } from '@/app/llms.txt/route';
import { GET as getLlmsFullTxt } from '@/app/llms-full.txt/route';
import { GET as getCompanySitemap } from '@/app/company-sitemap.xml/route';
import { GET as getCompanyRobots } from '@/app/company-robots.txt/route';
import robots from '@/app/robots';

const APP_DIR = path.resolve(__dirname, '../../src/app');

const KEEP_LIST = new Set([
  // App and signed-in routes
  '(admin)',
  '(school)',
  '(family)',
  '(parent)',
  '(dev)',
  '(company)',
  'login',
  'api',
  // Assistant sign-in (docs/45): OAuth metadata and the consent page, which the assistant opens on this host
  '.well-known',
  'oauth',
  // Links already sent to parents
  'pay',
  'results',
  'id',
  'verify',
  // Legal pages
  'privacy',
  'terms',
  // Files and machine endpoints
  'og',
  'icons',
  'llms.txt',
  'llms-full.txt',
  'company-sitemap.xml',
  'company-robots.txt',
]);

describe('SchoolingRoot SEO and AI SEO', () => {
  it('Organization JSON-LD identifies SchoolingRoot with NetCyberAI as parentOrganization and verified sameAs profiles', () => {
    const org = organizationJsonLd() as Record<string, unknown>;
    expect(org.name).toBe('SchoolingRoot');
    expect(org.url).toBe('https://www.schoolingroot.com');
    expect(org.email).toBe('contact@schoolingroot.com');
    expect(org.sameAs).toEqual([
      'https://www.youtube.com/@schoolingroot',
      'https://www.linkedin.com/company/schoolingroot/',
      'https://www.facebook.com/profile.php?id=61597426782662',
      'https://www.reddit.com/r/SchoolingRoot/',
    ]);
    expect((org.parentOrganization as Record<string, unknown>)?.name).toBe('NetCyberAI');
    expect((org.parentOrganization as Record<string, unknown>)?.url).toBe('https://www.netcyberai.com/company');
  });

  it('NetCyberAI Organization JSON-LD identifies NetCyberAI with verified sameAs profiles and SchoolingRoot child', () => {
    const org = netcyberaiOrganizationJsonLd() as Record<string, unknown>;
    expect(org.name).toBe('NetCyberAI');
    expect(org.url).toBe('https://www.netcyberai.com/company');
    expect(org.email).toBe('contact@netcyberai.com');
    expect(org.sameAs).toEqual([
      'https://www.youtube.com/@netcyberai',
      'https://x.com/NetCyberAI',
      'https://www.linkedin.com/company/netcyberai/',
      'https://www.facebook.com/profile.php?id=61597917831254',
      'https://www.reddit.com/r/NetCyberAI/',
    ]);
    expect((org.brand as Record<string, unknown>)?.name).toBe('SchoolingRoot');
    expect((org.subOrganization as Record<string, unknown>)?.name).toBe('SchoolingRoot');
  });

  it('SoftwareApplication JSON-LD covers EducationalApplication on Web with INR offers', () => {
    const app = softwareApplicationJsonLd() as Record<string, unknown>;
    expect(app.name).toBe('SchoolingRoot');
    expect(app.applicationCategory).toBe('EducationalApplication');
    expect(app.operatingSystem).toBe('Web');
    expect(Array.isArray(app.offers)).toBe(true);
    expect((app.offers as unknown[]).length).toBeGreaterThanOrEqual(4);
  });

  it('solutions/families meta description avoids promising daily updates and stays 150-160 chars', () => {
    const families = solutions.find((s) => s.slug === 'families');
    expect(families).toBeDefined();
    expect(families!.description).not.toMatch(/daily/i);
    expect(families!.description.length).toBeGreaterThanOrEqual(150);
    expect(families!.description.length).toBeLessThanOrEqual(160);
  });

  it('llms.txt covers all ecosystem apps, INR pricing and links to llms-full.txt', async () => {
    const res = getLlmsTxt();
    expect(res.status).toBe(200);
    const body = await res.text();
    for (const term of ['SchoolingRoot', 'TeacherRoot', 'TopperRoot', 'Focus Lock', 'NetCyberAI', 'https://www.youtube.com/@netcyberai', 'llms-full.txt', '₹15', '₹30', '₹50']) {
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

  it('company-robots.txt serves the same crawler rules with NetCyberAI sitemap', async () => {
    const res = getCompanyRobots();
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('Sitemap: https://www.netcyberai.com/sitemap.xml');
    expect(body).not.toContain('schoolingroot.com');
    for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended']) {
      expect(body).toContain(`User-Agent: ${bot}`);
    }
  });

  it('robots.txt includes required search and AI crawlers', () => {
    const out = robots();
    const rules = Array.isArray(out.rules) ? out.rules : [out.rules];
    const agents = new Set(rules.map((r) => r.userAgent));
    for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended']) {
      expect(agents.has(bot)).toBe(true);
    }
  });

  it('every top-level folder in src/app is either redirected from netcyberai.com or explicitly kept', async () => {
    // @ts-expect-error -- next.config.js is CommonJS
    const nextConfig = (await import('../../next.config.js')).default as {
      redirects: () => Promise<{ source: string; has?: { type: string; value: string }[]; destination: string }[]>;
    };
    const allRedirects = await nextConfig.redirects();
    const redirectedFolders = new Set(
      allRedirects
        .filter((r) => r.has?.some((h) => h.type === 'host' && h.value.includes('netcyberai')) && r.destination.startsWith('https://www.schoolingroot.com'))
        .map((r) => r.source.replace(/^\//, '').split('/')[0])
        .filter(Boolean)
    );

    const appFolders = readdirSync(APP_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);

    const uncovered = appFolders.filter((folder) => !redirectedFolders.has(folder) && !KEEP_LIST.has(folder));
    expect(uncovered, `Uncovered src/app folders must be added to netcyberai.com redirects or KEEP_LIST: ${uncovered.join(', ')}`).toEqual([]);
  });
});
