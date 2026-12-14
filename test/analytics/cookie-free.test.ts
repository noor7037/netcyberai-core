import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EXCLUDED_ANALYTICS_PREFIXES,
  filterAnalyticsEvent,
  isExcludedAnalyticsPath,
  stripNonUtmParams,
} from '@/lib/analytics/filter';

const mocks = vi.hoisted(() => ({
  pathname: '/',
  analyticsCalls: 0,
  speedInsightsCalls: 0,
}));

vi.mock('next/navigation', () => ({
  usePathname: () => mocks.pathname,
}));

vi.mock('@vercel/analytics/next', () => ({
  Analytics: (props: { beforeSend?: unknown }) => {
    mocks.analyticsCalls += 1;
    expect(props.beforeSend).toBe(filterAnalyticsEvent);
    return createElement('div', { 'data-testid': 'vercel-analytics' });
  },
}));

vi.mock('@vercel/speed-insights/next', () => ({
  SpeedInsights: (props: { beforeSend?: unknown }) => {
    mocks.speedInsightsCalls += 1;
    expect(props.beforeSend).toBe(filterAnalyticsEvent);
    return createElement('div', { 'data-testid': 'vercel-speed-insights' });
  },
}));

import { CookieFreeAnalytics } from '@/components/analytics/CookieFreeAnalytics';

describe('Cookie-free Vercel Analytics & Speed Insights', () => {
  beforeEach(() => {
    mocks.analyticsCalls = 0;
    mocks.speedInsightsCalls = 0;
    mocks.pathname = '/';
  });

  it('renders nothing on every excluded app, family, parent, admin, dev, auth, or token path', () => {
    const excludedCases = [
      ...EXCLUDED_ANALYTICS_PREFIXES,
      '/app/fees',
      '/family/learn/10/science',
      '/family/parent',
      '/parent/child',
      '/control/leads',
      '/design-system/shell',
      '/tutor-graph/1',
      '/login/otp',
      '/pay/tok_123',
      '/results/abc',
      '/id/stu_1',
      '/verify/cert_1',
      '/api/health',
    ];

    for (const path of excludedCases) {
      expect(isExcludedAnalyticsPath(path)).toBe(true);
      mocks.pathname = path;
      const html = renderToStaticMarkup(createElement(CookieFreeAnalytics));
      expect(html).toBe('');
      expect(mocks.analyticsCalls).toBe(0);
      expect(mocks.speedInsightsCalls).toBe(0);
    }
  });

  it('renders Vercel Analytics and Speed Insights on public website pages', () => {
    for (const publicPath of ['/', '/company', '/pricing', '/privacy', '/school-app', '/compare/school-day']) {
      mocks.pathname = publicPath;
      mocks.analyticsCalls = 0;
      mocks.speedInsightsCalls = 0;
      const html = renderToStaticMarkup(createElement(CookieFreeAnalytics));
      expect(html).toContain('vercel-analytics');
      expect(html).toContain('vercel-speed-insights');
      expect(mocks.analyticsCalls).toBe(1);
      expect(mocks.speedInsightsCalls).toBe(1);
    }
  });

  it('beforeSend drops every excluded path and any excluded Speed Insights route', () => {
    for (const prefix of EXCLUDED_ANALYTICS_PREFIXES) {
      expect(filterAnalyticsEvent({ type: 'pageview', url: `https://www.schoolingroot.com${prefix}?utm_source=x` })).toBeNull();
      expect(filterAnalyticsEvent({ type: 'pageview', url: `https://www.schoolingroot.com${prefix}/nested` })).toBeNull();
      expect(
        filterAnalyticsEvent({
          type: 'vital',
          url: 'https://www.schoolingroot.com/',
          route: `${prefix}/nested`,
        })
      ).toBeNull();
    }
  });

  it('strips all query parameters except utm_* and removes hashes on public events', () => {
    expect(
      stripNonUtmParams('https://www.schoolingroot.com/pricing?utm_source=bing&token=secret&email=a@b.com&utm_campaign=launch#quote')
    ).toBe('https://www.schoolingroot.com/pricing?utm_source=bing&utm_campaign=launch');

    expect(stripNonUtmParams('https://www.netcyberai.com/company?gclid=123&ref=x')).toBe(
      'https://www.netcyberai.com/company'
    );

    expect(stripNonUtmParams('/book-demo?UTM_Medium=search&phone=999')).toBe('/book-demo?UTM_Medium=search');

    expect(
      filterAnalyticsEvent({
        type: 'pageview',
        url: 'https://www.schoolingroot.com/book-demo?utm_source=google&session=abc&utm_term=erp#top',
      })
    ).toEqual({
      type: 'pageview',
      url: 'https://www.schoolingroot.com/book-demo?utm_source=google&utm_term=erp',
    });
  });
});
