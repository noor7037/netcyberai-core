import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { PublicHelpIndex } from '@/components/marketing/PublicHelpIndex';
import { publicHelpGroups } from '@/content/help/public';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.help);

export default function HelpPage() {
  const groups = publicHelpGroups.map((g) => ({
    id: g.id,
    title: g.title,
    items: g.articles.map((a) => ({ slug: a.slug, title: a.title.en, summary: a.summary.en, words: `${a.title.hi} ${a.keywords.join(' ')}` })),
  }));
  return (
    <>
      <PageTop
        label="Help"
        title="How to do it, step by step"
        lead="The same guides your staff open inside the school app. Each one is a single job in a few steps, in English and Hindi. Read them before you buy, or while you work."
        actions={
          <>
            <Button href="/support" variant="secondary">
              Ask a person
            </Button>
            <QuietLink href="/login">Sign in to the app</QuietLink>
          </>
        }
      />
      <section aria-label="Guides" className="bg-white">
        <Container className="py-10 sm:py-14">
          <PublicHelpIndex groups={groups} />
        </Container>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.help)) }} />
    </>
  );
}
