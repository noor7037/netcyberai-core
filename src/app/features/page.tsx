import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { CatalogGrid } from '@/components/catalog/CatalogGrid';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { CTASection } from '@/components/home/CTASection';
import { featureDetails } from '@/content/features';
import type { FeatureJob } from '@/content/features/types';
import { pageLink } from '@/content/page-links';
import { AVAILABILITY_LABEL } from '@/content/pricing';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.features);

const byJob = (job: FeatureJob) => featureDetails.filter((f) => f.job === job).map((f) => ({ ...pageLink(`/features/${f.slug}`), status: f.stage ? AVAILABILITY_LABEL[f.stage] : undefined }));

// Grouped by the job a person came to do. Each school card says whether it can be used now.
const JOBS = [
  { id: 'examine', title: 'Set and check exams', links: byJob('examine') },
  { id: 'parents', title: 'Keep parents informed', links: [...byJob('parents'), pageLink('/features/school-link')] },
  { id: 'office', title: 'Collect fees and issue papers', links: [...byJob('fees'), ...byJob('office')] },
  { id: 'ask', title: 'Ask about your school', links: [{ ...pageLink('/features/connect-ai-assistant'), status: 'Runs on test schools' }] },
  { id: 'home', title: 'Learn at home with TopperRoot', links: byJob('home').filter((l) => l.href !== '/features/school-link') },
];

export default function FeaturesPage() {
  return (
    <>
      <PageTop
        label="Features"
        title="What do you need to get done?"
        lead="Pick the job and read how it is done, step by step. Each school card says whether you can use it now or whether it waits for your WhatsApp number."
        actions={
          <>
            <Button href="/book-demo" variant="secondary">
              Book a demo
            </Button>
            <QuietLink href="/products">See the products</QuietLink>
          </>
        }
      />
      {JOBS.map((g, i) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className={`scroll-mt-20 ${i % 2 === 0 ? 'bg-white' : 'bg-off-white'}`}>
          <Container className="py-10 sm:py-14">
            <h2 id={`${g.id}-title`} className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
              {g.title}
            </h2>
            <CatalogGrid links={g.links} />
          </Container>
        </section>
      ))}
      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.features)) }} />
    </>
  );
}
