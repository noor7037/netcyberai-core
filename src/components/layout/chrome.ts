// Where the public header and footer do not belong: the signed-in areas (/control, /app, /family, /parent), the
// development-only shell preview (C121), a family's private result link (C351, C230-D), a school's own enquiry form and
// NetCyberAI's company page.
const ROOTS = ['/control', '/app', '/design-system/shell', '/results/', '/enquire/'];
const AREAS = ['/family', '/parent'];

export const hidesSiteChrome = (pathname: string): boolean =>
  ROOTS.some((r) => pathname.startsWith(r)) || AREAS.some((a) => pathname === a || pathname.startsWith(`${a}/`)) || pathname === '/company';
