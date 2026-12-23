export const EXCLUDED_ANALYTICS_PREFIXES = [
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

export const EXCLUDED_ANALYTICS_PATH_RE =
  /^\/(?:app|family|parent|control|design-system|tutor-graph|login|pay|results|id|verify|api)(?:\/|$)/i;

function normalizePath(pathname: string): string {
  const trimmed = (pathname || '/').trim();
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withSlash.length > 1 && withSlash.endsWith('/') ? withSlash.slice(0, -1) : withSlash;
}

export function isExcludedAnalyticsPath(pathname: string): boolean {
  return EXCLUDED_ANALYTICS_PATH_RE.test(normalizePath(pathname));
}

function extractPathname(rawUrl: string): string {
  const value = (rawUrl || '').trim();
  if (!value) return '/';
  try {
    if (/^https?:\/\//i.test(value)) {
      return new URL(value).pathname || '/';
    }
    return new URL(value, 'https://placeholder.invalid').pathname || '/';
  } catch {
    return value.split(/[?#]/, 1)[0] || '/';
  }
}

export function stripNonUtmParams(rawUrl: string): string {
  const value = (rawUrl || '').trim();
  if (!value) return value;

  const isAbsolute = /^https?:\/\//i.test(value);
  try {
    const parsed = new URL(value, 'https://placeholder.invalid');
    const kept = new URLSearchParams();
    for (const [key, paramVal] of parsed.searchParams.entries()) {
      if (key.toLowerCase().startsWith('utm_')) {
        kept.append(key, paramVal);
      }
    }
    const qs = kept.toString();
    const base = isAbsolute ? `${parsed.origin}${parsed.pathname}` : parsed.pathname;
    return qs ? `${base}?${qs}` : base;
  } catch {
    return value.split(/[?#]/, 1)[0] || value;
  }
}

export function filterAnalyticsEvent<T extends { url: string; route?: string | null }>(event: T): T | null {
  if (!event || typeof event.url !== 'string') return null;
  if (isExcludedAnalyticsPath(extractPathname(event.url))) return null;
  if (typeof event.route === 'string' && event.route && isExcludedAnalyticsPath(event.route)) {
    return null;
  }
  return {
    ...event,
    url: stripNonUtmParams(event.url),
  };
}
