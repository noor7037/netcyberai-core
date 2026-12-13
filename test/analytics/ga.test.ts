import { describe, expect, it } from 'vitest';
import {
  classifyPageSection,
  classifyPublicLinkClick,
  isExcludedAnalyticsPath,
  resolveGaTarget,
  sanitizePageUrl,
} from '@/lib/analytics/ga';

const ENV_IDS = {
  schoolingrootId: 'G-ROOT123456',
  netcyberaiId: 'G-V4RYHZ5CBM',
};

describe('Public Google Analytics 4 config and routing', () => {
  it('never enables analytics on student, family, parent, school, admin, dev, login, or token routes', () => {
    const blocked = [
      '/app',
      '/app/fees',
      '/app/exams/papers/123',
      '/family',
      '/family/learn/10/science',
      '/family/parent',
      '/parent',
      '/control',
      '/control/leads',
      '/design-system',
      '/tutor-graph',
      '/login',
      '/pay/tok_1',
      '/results/res_1',
      '/id/stu_1',
      '/verify/cert_1',
      '/api/health',
    ];

    for (const p of blocked) {
      expect(isExcludedAnalyticsPath(p)).toBe(true);
      expect(resolveGaTarget('www.schoolingroot.com', p, ENV_IDS)).toBeNull();
      expect(resolveGaTarget('www.netcyberai.com', p, ENV_IDS)).toBeNull();
    }
  });

  it('tracks all public routes on both SchoolingRoot and NetCyberAI hosts', () => {
    expect(resolveGaTarget('www.schoolingroot.com', '/', ENV_IDS)).toEqual({
      measurementId: 'G-ROOT123456',
      siteBrand: 'schoolingroot',
    });
    expect(resolveGaTarget('schoolingroot.com', '/pricing', ENV_IDS)).toEqual({
      measurementId: 'G-ROOT123456',
      siteBrand: 'schoolingroot',
    });
    expect(resolveGaTarget('www.netcyberai.com', '/company', ENV_IDS)).toEqual({
      measurementId: 'G-V4RYHZ5CBM',
      siteBrand: 'netcyberai',
    });
    expect(resolveGaTarget('netcyberai.com', '/', ENV_IDS)).toEqual({
      measurementId: 'G-V4RYHZ5CBM',
      siteBrand: 'netcyberai',
    });
    expect(resolveGaTarget('www.schoolingroot.com', '/company', ENV_IDS)).toEqual({
      measurementId: 'G-ROOT123456',
      siteBrand: 'netcyberai',
    });
  });

  it('returns null when measurement IDs are absent or malformed', () => {
    expect(resolveGaTarget('www.schoolingroot.com', '/', { schoolingrootId: '', netcyberaiId: '' })).toBeNull();
    expect(resolveGaTarget('www.netcyberai.com', '/company', { schoolingrootId: 'G-ROOT123456', netcyberaiId: '' })).toBeNull();
    expect(resolveGaTarget('www.schoolingroot.com', '/', { schoolingrootId: 'invalid-id' })).toBeNull();
  });

  it('classifies public sections cleanly', () => {
    expect(classifyPageSection('/')).toBe('home');
    expect(classifyPageSection('/company')).toBe('company');
    expect(classifyPageSection('/products/family-app')).toBe('products');
    expect(classifyPageSection('/free-tools/fee-leakage-calculator')).toBe('free-tools');
    expect(classifyPageSection('/book-demo')).toBe('lead-intake');
    expect(classifyPageSection('/compare/school-day')).toBe('compare');
  });

  it('strips non-attribution query parameters from page_location to prevent PII leakage', () => {
    const cleaned = sanitizePageUrl(
      'https://www.schoolingroot.com/pricing?utm_source=google&utm_campaign=launch&email=test@example.com&token=secret#quote'
    );
    expect(cleaned).toBe('https://www.schoolingroot.com/pricing?utm_source=google&utm_campaign=launch');
  });

  it('classifies WhatsApp, contact links, conversion CTAs, and cross-domain ecosystem handoffs without PII', () => {
    expect(
      classifyPublicLinkClick('https://wa.me/919817707037?text=Hi', 'www.schoolingroot.com', '/pricing')
    ).toEqual({
      eventName: 'whatsapp_click',
      params: { site_brand: 'schoolingroot', page_section: 'pricing', cta_target: 'whatsapp' },
    });

    expect(
      classifyPublicLinkClick('mailto:contact@schoolingroot.com', 'www.schoolingroot.com', '/contact')
    ).toEqual({
      eventName: 'cta_click',
      params: { site_brand: 'schoolingroot', page_section: 'lead-intake', cta_target: 'email' },
    });

    expect(
      classifyPublicLinkClick('https://www.schoolingroot.com/book-demo', 'www.netcyberai.com', '/company')
    ).toEqual({
      eventName: 'ecosystem_handoff',
      params: {
        site_brand: 'netcyberai',
        page_section: 'company',
        cta_target: 'www.schoolingroot.com/book-demo',
      },
    });

    expect(
      classifyPublicLinkClick('/product-tour', 'www.schoolingroot.com', '/')
    ).toEqual({
      eventName: 'product_tour_start',
      params: { site_brand: 'schoolingroot', page_section: 'home', cta_target: '/product-tour' },
    });

    expect(
      classifyPublicLinkClick('/start-pilot', 'www.schoolingroot.com', '/school-app')
    ).toEqual({
      eventName: 'cta_click',
      params: { site_brand: 'schoolingroot', page_section: 'products', cta_target: '/start-pilot' },
    });
  });
});
