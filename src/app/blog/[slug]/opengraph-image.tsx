import { notFound } from 'next/navigation';
import { blogPosts, getBlogPost } from '@/content/blog';
import { renderBlogCover } from '@/lib/blog/og-cover';
import { viewOf } from '@/lib/blog/view';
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
  if (!post) notFound();
  return renderBlogCover(viewOf(post));
}
