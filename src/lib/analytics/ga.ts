export type SiteBrand = 'schoolingroot' | 'netcyberai';

export type GaTarget = {
  measurementId: string;
  siteBrand: SiteBrand;
};

export type GaEventParams = Record<string, string | number | boolean | undefined>;

export const CROSS_DOMAIN_HOSTS = ['schoolingroot.com', 'netcyberai.com'] as const;

// Authenticated app, student/parent, admin, dev, and private-token routes stay untracked.
const EXCLUDED_PATH_PREFIXES = [
  '/app',
  '/family',
  '/parent',
  '/control',
  '/design-system',
  '/tutor-graph',
  '/login',
  '/pay',
  '/results',
  '/id',
  '/verify',
  '/api',
] as const;

const SAFE_ATTRIBUTION_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'gclid',
  'fbclid',
  'msclkid',
  '_gl',
]);

const CONVERSION_CTA_PREFIXES = [
  '/book-demo',
  '/start-pilot',
  '/get-started',
  '/register-school',
  '/contact',
  '/enquire',
  '/product-tour',
  '/brochure',
  '/pricing',
  '/school-app',
  '/teacher-app',
  '/products/family-app',
  '/products/focus-lock',
] as const;

const GA_MEASUREMENT_ID_RE = /^G-[A-Z0-9]{4,20}$/i;

declare global {
  interface Window {
    dataLayer?: unknown[][];
    gtag?: (...args: unknown[]) => void;
  }
}

function normalizePath(pathname: string): string {
  const trimmed = (pathname || '/').trim();
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (withSlash.length > 1 && withSlash.endsWith('/')) {
    return withSlash.slice(0, -1);
  }
  return withSlash;
}

export function isExcludedAnalyticsPath(pathname: string): boolean {
  const normalized = normalizePath(pathname).toLowerCase();
  return EXCLUDED_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

export function isNetCyberAiHost(hostname: string): boolean {
  const host = (hostname || '').split(':')[0].trim().toLowerCase();
  return host === 'netcyberai.com' || host.endsWith('.netcyberai.com');
}

export function isSchoolingRootHost(hostname: string): boolean {
  const host = (hostname || '').split(':')[0].trim().toLowerCase();
  return host === 'schoolingroot.com' || host.endsWith('.schoolingroot.com');
}

export function isValidGaMeasurementId(value: string | undefined): value is string {
  return Boolean(value && GA_MEASUREMENT_ID_RE.test(value.trim()));
}

export function resolveGaTarget(
  hostname: string,
  pathname: string,
  envIds?: { schoolingrootId?: string; netcyberaiId?: string }
): GaTarget | null {
  if (isExcludedAnalyticsPath(pathname)) return null;

  const normalizedPath = normalizePath(pathname).toLowerCase();
  const onNetCyberAi = isNetCyberAiHost(hostname);
  const schoolingrootId = (envIds?.schoolingrootId ?? '').trim();
  const netcyberaiId = (envIds?.netcyberaiId ?? '').trim();
  const rawId = onNetCyberAi ? netcyberaiId : schoolingrootId;

  if (!isValidGaMeasurementId(rawId)) return null;

  const siteBrand: SiteBrand =
    onNetCyberAi || normalizedPath === '/company' || normalizedPath.startsWith('/company/')
      ? 'netcyberai'
      : 'schoolingroot';

  return { measurementId: rawId.toUpperCase(), siteBrand };
}

export function classifyPageSection(pathname: string): string {
  const p = normalizePath(pathname).toLowerCase();
  if (p === '/') return 'home';
  if (p === '/company') return 'company';
  if (p === '/pricing') return 'pricing';
  if (p === '/school-app' || p === '/teacher-app' || p === '/products' || p.startsWith('/products/')) {
    return 'products';
  }
  if (p === '/features' || p.startsWith('/features/')) return 'features';
  if (p === '/solutions' || p.startsWith('/solutions/')) return 'solutions';
  if (p === '/free-tools' || p.startsWith('/free-tools/')) return 'free-tools';
  if (p === '/blog' || p.startsWith('/blog/')) return 'blog';
  if (p === '/resources' || p.startsWith('/resources/')) return 'resources';
  if (p === '/compare' || p.startsWith('/compare/')) return 'compare';
  if (p === '/product-tour') return 'product-tour';
  if (p === '/brochure') return 'brochure';
  if (
    p === '/book-demo' ||
    p === '/start-pilot' ||
    p === '/get-started' ||
    p === '/register-school' ||
    p === '/contact' ||
    p === '/enquire' ||
    p.startsWith('/enquire/')
  ) {
    return 'lead-intake';
  }
  if (p === '/security' || p.startsWith('/security/')) return 'security';
  const topSegment = p.slice(1).split('/')[0];
  return topSegment || 'other';
}

export function sanitizePageUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    const kept = new URLSearchParams();
    for (const [k, v] of url.searchParams.entries()) {
      if (SAFE_ATTRIBUTION_PARAMS.has(k.toLowerCase())) {
        kept.append(k, v);
      }
    }
    const qs = kept.toString();
    return `${url.origin}${url.pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return rawUrl;
  }
}

export type ClassifiedLinkEvent = {
  eventName: 'whatsapp_click' | 'cta_click' | 'ecosystem_handoff' | 'product_tour_start';
  params: Record<string, string>;
};

export function classifyPublicLinkClick(
  href: string,
  currentHostname: string,
  currentPathname: string
): ClassifiedLinkEvent | null {
  const trimmed = (href || '').trim();
  if (!trimmed || trimmed.startsWith('#')) return null;

  const siteBrand: SiteBrand =
    isNetCyberAiHost(currentHostname) || normalizePath(currentPathname).toLowerCase() === '/company'
      ? 'netcyberai'
      : 'schoolingroot';
  const pageSection = classifyPageSection(currentPathname);

  if (trimmed.toLowerCase().startsWith('mailto:')) {
    return {
      eventName: 'cta_click',
      params: { site_brand: siteBrand, page_section: pageSection, cta_target: 'email' },
    };
  }

  if (trimmed.toLowerCase().startsWith('tel:')) {
    return {
      eventName: 'cta_click',
      params: { site_brand: siteBrand, page_section: pageSection, cta_target: 'phone' },
    };
  }

  let target: URL;
  try {
    target = new URL(trimmed, `https://${currentHostname || 'www.schoolingroot.com'}`);
  } catch {
    return null;
  }

  const targetHost = target.hostname.toLowerCase();
  if (targetHost === 'wa.me' || targetHost.endsWith('.whatsapp.com')) {
    return {
      eventName: 'whatsapp_click',
      params: { site_brand: siteBrand, page_section: pageSection, cta_target: 'whatsapp' },
    };
  }

  const fromNetCyber = isNetCyberAiHost(currentHostname);
  const fromSchoolingRoot = isSchoolingRootHost(currentHostname);
  const toSchoolingRoot = isSchoolingRootHost(targetHost);
  const toNetCyber = isNetCyberAiHost(targetHost);

  if ((fromNetCyber && toSchoolingRoot) || (fromSchoolingRoot && toNetCyber)) {
    return {
      eventName: 'ecosystem_handoff',
      params: {
        site_brand: siteBrand,
        page_section: pageSection,
        cta_target: `${targetHost}${normalizePath(target.pathname)}`,
      },
    };
  }

  const normalizedTarget = normalizePath(target.pathname).toLowerCase();
  if (normalizedTarget === '/product-tour') {
    return {
      eventName: 'product_tour_start',
      params: {
        site_brand: siteBrand,
        page_section: pageSection,
        cta_target: '/product-tour',
      },
    };
  }

  if (CONVERSION_CTA_PREFIXES.some((prefix) => normalizedTarget === prefix || normalizedTarget.startsWith(`${prefix}/`))) {
    return {
      eventName: 'cta_click',
      params: {
        site_brand: siteBrand,
        page_section: pageSection,
        cta_target: normalizePath(target.pathname),
      },
    };
  }

  return null;
}

export function trackEvent(eventName: string, params: GaEventParams = {}): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) clean[k] = v;
  }
  window.gtag('event', eventName, clean);
}

export function trackLeadConversion(source: string, isDuplicate: boolean): void {
  if (typeof window === 'undefined') return;
  const pathname = window.location.pathname || '/';
  if (isExcludedAnalyticsPath(pathname)) return;
  const hostname = window.location.hostname || '';
  const siteBrand: SiteBrand =
    isNetCyberAiHost(hostname) || normalizePath(pathname).toLowerCase() === '/company'
      ? 'netcyberai'
      : 'schoolingroot';

  trackEvent('generate_lead', {
    lead_source: source || 'unknown',
    is_duplicate: isDuplicate,
    site_brand: siteBrand,
    page_section: classifyPageSection(pathname),
    value: 1,
    currency: 'INR',
  });
}
