import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GuideArticle } from '@/components/blog/GuideArticle';
import { blogPosts, getBlogPost } from '@/content/blog';
import { countWords } from '@/lib/blog/text';
import { postText, viewOf } from '@/lib/blog/view';
import { blogPostingJsonLd, breadcrumbListJsonLd, buildMetadata, howToJsonLd, serializeJsonLd } from '@/lib/seo';

interface PageProps {
  params: { slug: string };
}

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const post = getBlogPost(params.slug);
  if (!post) return {};
  const view = viewOf(post);

  // No " | SchoolingRoot" suffix: a headline may use the whole 60 characters a result shows.
  return buildMetadata({
    path: `/blog/${post.slug}`,
    title: post.title,
    description: post.description,
    absoluteTitle: true,
    type: 'article',
    publishedTime: post.publishedOn,
    modifiedTime: view.updatedOn,
    language: view.language === 'hi' ? 'hi' : undefined,
    counterpart: view.counterpart ? { path: `/blog/${view.counterpart.slug}`, language: view.language === 'hi' ? 'en' : 'hi' } : undefined,
  });
}

export default function BlogPostPage({ params }: PageProps) {
  const post = getBlogPost(params.slug);
  if (!post) notFound();
  const view = viewOf(post);
  const path = `/blog/${post.slug}`;
  const text = postText(post);

  const structured = [
    blogPostingJsonLd({
      path,
      title: post.title,
      description: post.description,
      publishedOn: post.publishedOn,
      modifiedOn: view.guide ? (view.updatedOn ?? post.publishedOn) : undefined,
      language: view.language,
      section: view.topic.title,
      keyword: view.guide?.keyword,
      author: view.author,
      sources: view.sources,
      translation: view.counterpart ? `/blog/${view.counterpart.slug}` : undefined,
      words: countWords(text),
      text,
    }),
    breadcrumbListJsonLd({ path, title: post.title }),
    // Only when a post of the first format has ordered steps in its own data, never inferred.
    ...(post.standard !== 2 && post.howTo ? [howToJsonLd(post.howTo)] : []),
  ];

  return (
    <>
      <GuideArticle view={view} />
      {structured.map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
      ))}
    </>
  );
}
