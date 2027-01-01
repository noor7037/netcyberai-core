import type { IconName } from '@/components/visual/Icons';
import { studentAppName } from '@/lib/site-config';
import { featurePages, products, solutions } from './catalog';
import { featureDetails } from './features';

// The name and one line of a page on this site, by its path, so a "goes with this" link is written once as an address.
// A path that is not known throws: a renamed or removed page is caught by the build and by catalog.test.ts.
export interface PageLink {
  href: string;
  name: string;
  blurb: string;
  icon: IconName;
}

const OTHERS: PageLink[] = [
  { href: '/topperroot', name: studentAppName, blurb: 'The tutor, the chapters and the parent area for your family.', icon: 'student' },
  { href: '/security/data-ownership', name: 'Who owns your data', blurb: 'What is kept, where, and how you take it out.', icon: 'lock' },
  { href: '/blog/haryana-form-6-fee-hike-compliance-guide', name: 'Haryana Form 6 guide', blurb: 'The fee-hike rule, with its sources.', icon: 'reports' },
];

const ALL = new Map<string, PageLink>(
  [
    ...products.map((p) => ({ href: `/products/${p.slug}`, name: p.name, blurb: p.menuBlurb, icon: p.icon })),
    ...solutions.map((s) => ({ href: `/solutions/${s.slug}`, name: s.name, blurb: s.menuBlurb, icon: s.icon })),
    ...featurePages.map(({ href, name, blurb, icon }) => ({ href, name, blurb, icon })),
    ...featureDetails.map((f) => ({ href: `/features/${f.slug}`, name: f.name, blurb: f.blurb, icon: f.icon })),
    ...OTHERS,
  ].map((l) => [l.href, l])
);

export function pageLink(href: string): PageLink {
  const found = ALL.get(href);
  if (!found) throw new Error(`No page is known at ${href} (src/content/page-links.ts)`);
  return found;
}
