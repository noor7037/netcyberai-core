import { Hero } from '@/components/home/Hero';
import { ThreeTools } from '@/components/home/ThreeTools';
import { ThreeJobs } from '@/components/home/ThreeJobs';
import { SchoolLink } from '@/components/home/SchoolLink';
import { TopperRootBand } from '@/components/home/TopperRootBand';
import { PriceLine } from '@/components/home/PriceLine';
import { TrustSecurity } from '@/components/home/TrustSecurity';
import { HowItWorks } from '@/components/home/HowItWorks';
import { CTASection } from '@/components/home/CTASection';
import { Container } from '@/components/ui/Container';
import { FaqBlock } from '@/components/content/FaqBlock';
import { SectionHeading } from '@/components/visual/Primitives';
import { HOME_FAQS } from '@/content/faqs';
import { buildMetadata, pageMeta, serializeJsonLd, softwareApplicationJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.home);

// The home page (Noor, 1 Jan 2027, website audit): two doors, tools a school can use today, three jobs, how school and
// home join, TopperRoot, the price, trust, how to start, five questions.
export default function HomePage() {
  return (
    <>
      <Hero />
      <ThreeTools />
      <ThreeJobs />
      <SchoolLink />
      <TopperRootBand />
      <PriceLine />
      <TrustSecurity />
      <HowItWorks />

      <section aria-labelledby="faq-title" className="bg-off-white">
        <Container reading className="flex flex-col gap-8 py-10 sm:py-16 lg:py-24">
          <SectionHeading id="faq-title" eyebrow="Questions" tone="product" title="Questions schools ask first" />
          <FaqBlock items={HOME_FAQS} />
        </Container>
      </section>

      <CTASection />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(softwareApplicationJsonLd()) }} />
    </>
  );
}
