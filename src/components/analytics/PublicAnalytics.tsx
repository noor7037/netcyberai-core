'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  CROSS_DOMAIN_HOSTS,
  classifyPageSection,
  classifyPublicLinkClick,
  isExcludedAnalyticsPath,
  resolveGaTarget,
  sanitizePageUrl,
  trackEvent,
} from '@/lib/analytics/ga';

const SCRIPT_ID_PREFIX = 'ga4-gtag-script-';

function ensureGtagScript(measurementId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(args);
    };
    window.gtag('js', new Date());
  }

  const domId = `${SCRIPT_ID_PREFIX}${measurementId}`;
  if (!document.getElementById(domId)) {
    const script = document.createElement('script');
    script.id = domId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }
}

export function PublicAnalytics() {
  const pathname = usePathname() ?? '/';
  const configuredIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (isExcludedAnalyticsPath(pathname)) return;

    const target = resolveGaTarget(window.location.hostname, pathname, {
      schoolingrootId: process.env.NEXT_PUBLIC_GA_SCHOOLINGROOT_ID,
      netcyberaiId: process.env.NEXT_PUBLIC_GA_NETCYBERAI_ID,
    });
    if (!target) return;

    ensureGtagScript(target.measurementId);

    if (!configuredIdsRef.current.has(target.measurementId) && typeof window.gtag === 'function') {
      window.gtag('config', target.measurementId, {
        send_page_view: false,
        anonymize_ip: true,
        linker: {
          domains: [...CROSS_DOMAIN_HOSTS],
          accept_incoming: true,
        },
      });
      configuredIdsRef.current.add(target.measurementId);
    }

    const pageSection = classifyPageSection(pathname);
    trackEvent('page_view', {
      page_title: document.title,
      page_location: sanitizePageUrl(window.location.href),
      page_path: pathname,
      site_brand: target.siteBrand,
      page_section: pageSection,
    });

    if (pathname === '/product-tour') {
      trackEvent('product_tour_start', {
        site_brand: target.siteBrand,
        page_section: pageSection,
        cta_target: '/product-tour',
      });
    }
  }, [pathname]);

  useEffect(() => {
    if (isExcludedAnalyticsPath(pathname)) return;

    const target = resolveGaTarget(window.location.hostname, pathname, {
      schoolingrootId: process.env.NEXT_PUBLIC_GA_SCHOOLINGROOT_ID,
      netcyberaiId: process.env.NEXT_PUBLIC_GA_NETCYBERAI_ID,
    });
    if (!target) return;

    const onClick = (event: MouseEvent) => {
      const origin = event.target;
      if (!(origin instanceof Element)) return;

      const anchor = origin.closest('a[href]');
      if (anchor instanceof HTMLAnchorElement) {
        const rawHref = anchor.getAttribute('href') ?? '';
        const classified = classifyPublicLinkClick(rawHref, window.location.hostname, pathname);
        if (classified) {
          trackEvent(classified.eventName, classified.params);
        }
        return;
      }

      if (pathname.startsWith('/free-tools/')) {
        const button = origin.closest('button');
        if (button) {
          const slug = pathname.replace('/free-tools/', '').split('/')[0] || 'unknown';
          trackEvent('free_tool_use', {
            site_brand: target.siteBrand,
            page_section: 'free-tools',
            tool_slug: slug,
          });
        }
      }
    };

    const onBeforePrint = () => {
      const pageSection = classifyPageSection(pathname);
      if (pathname === '/brochure' || pathname.startsWith('/brochure/')) {
        trackEvent('brochure_print', {
          site_brand: target.siteBrand,
          page_section: pageSection,
          cta_target: 'print',
        });
      } else if (pathname.startsWith('/free-tools/')) {
        const slug = pathname.replace('/free-tools/', '').split('/')[0] || 'unknown';
        trackEvent('free_tool_use', {
          site_brand: target.siteBrand,
          page_section: pageSection,
          tool_slug: slug,
          cta_target: 'print',
        });
      }
    };

    document.addEventListener('click', onClick, { capture: true });
    window.addEventListener('beforeprint', onBeforePrint);
    return () => {
      document.removeEventListener('click', onClick, { capture: true });
      window.removeEventListener('beforeprint', onBeforePrint);
    };
  }, [pathname]);

  return null;
}
