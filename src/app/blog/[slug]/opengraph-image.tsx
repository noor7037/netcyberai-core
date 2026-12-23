import { blogPosts, getBlogPost } from '@/content/blog';
import { renderOgCard } from '@/lib/og-card';
import { ogImageSize } from '@/lib/seo';
import { productName } from '@/lib/site-config';

export const size = ogImageSize;
export const contentType = 'image/png';
export const alt = `${productName} guide`;

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export default function Image({ params }: { params: { slug: string } }) {
  const post = getBlogPost(params.slug);
  return renderOgCard({ eyebrow: `${productName} guide`, title: post?.title ?? `${productName} blog` });
}
