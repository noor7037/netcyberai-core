'use client';

import { usePathname } from 'next/navigation';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { filterAnalyticsEvent, isExcludedAnalyticsPath } from '@/lib/analytics/filter';

export function CookieFreeAnalytics() {
  const pathname = usePathname() ?? '/';
  if (isExcludedAnalyticsPath(pathname)) return null;

  return (
    <>
      <Analytics beforeSend={filterAnalyticsEvent} />
      <SpeedInsights beforeSend={filterAnalyticsEvent} />
    </>
  );
}
