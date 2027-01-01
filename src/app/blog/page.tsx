import { BlogBrowser } from '@/components/blog/BlogBrowser';
import { Container } from '@/components/ui/Container';
import { blogTopics } from '@/content/blog/topics';
import { cardOf } from '@/lib/blog/card';
import { viewOf } from '@/lib/blog/view';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.blog);

const newest = (topic: string): string => blogTopics.find((t) => t.id === topic)?.posts.map((p) => p.publishedOn).sort().pop() ?? '';

export default function BlogIndexPage() {
  const topics = blogTopics
    .filter((t) => t.posts.length > 0)
    .map((t) => ({
      id: t.id,
      title: t.title,
      lead: t.lead,
      cards: [...t.posts].sort((a, b) => (a.publishedOn < b.publishedOn ? 1 : a.publishedOn > b.publishedOn ? -1 : 0)).map((p) => cardOf(viewOf(p))),
    }))
    // The topic with the newest guide leads, so the page changes when something new is out.
    .sort((a, b) => (newest(a.id) < newest(b.id) ? 1 : newest(a.id) > newest(b.id) ? -1 : 0));

  return (
    <Container className="flex flex-col gap-10 pb-20 pt-10 lg:pt-14">
      <div className="flex max-w-3xl flex-col gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-sapphire sm:text-4xl">Guides for Indian schools</h1>
        <p className="text-lg leading-relaxed text-slate">
          Practical guides for principals, teachers, school offices and parents, grouped by the job in hand. Each one
          opens with a short answer, then shows the steps, the dates or the message to send. Rules and figures from a
          board or a government link to the page we read, with the day we read it.
        </p>
      </div>
      <BlogBrowser topics={topics} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.blog)) }} />
    </Container>
  );
}
