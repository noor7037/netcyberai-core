import { notFound } from 'next/navigation';
import { CatalogPageView } from '@/components/catalog/CatalogPageView';
import { findProduct, products } from '@/content/catalog';
import { appJsonLd, breadcrumbListJsonLd, buildMetadata, serializeJsonLd, type AppKey } from '@/lib/seo';

const APP_BY_SLUG: Readonly<Record<string, AppKey>> = {
  'family-app': 'family',
  'focus-lock': 'focus',
};

export function generateStaticParams() {
  // /products/family-app leads to /topperroot now (next.config.js), so no page is built for it.
  return products.filter((p) => p.slug !== 'family-app').map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export function generateMetadata({ params }: { params: { slug: string } }) {
  const p = findProduct(params.slug);
  if (!p) return {};
  return buildMetadata({ path: `/products/${p.slug}`, title: p.title, description: p.description });
}

export default function ProductPage({ params }: { params: { slug: string } }) {
  const page = findProduct(params.slug);
  if (!page) notFound();
  const related = page.related.map((slug) => ({ page: findProduct(slug)!, href: `/products/${slug}` }));
  const appKey = APP_BY_SLUG[page.slug];
  return (
    <>
      <CatalogPageView page={page} kind="Product" related={related} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd({ path: `/products/${page.slug}`, title: page.name })) }}
      />
      {appKey ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(appJsonLd(appKey)) }}
        />
      ) : null}
    </>
  );
}
