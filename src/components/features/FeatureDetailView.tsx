import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { FaqBlock } from '@/components/content/FaqBlock';
import { FamilyClosing, GoesWith, PageTop, QuietLink, TodayAndLater } from '@/components/catalog/parts';
import { ProductPicture } from '@/components/catalog/pictures';
import { CTASection } from '@/components/home/CTASection';
import type { FeatureDetail } from '@/content/features/types';
import type { PageLink } from '@/content/page-links';
import { AVAILABILITY_LABEL } from '@/content/pricing';
import { studentAppName } from '@/lib/site-config';

// One template for every data-driven feature page, /features/<slug> (C533): what it does, the steps, what is there
// today, a few questions and one button. A family page leads to TopperRoot, never to the school's enquiry form.
export function FeatureDetailView({ feature, related }: { feature: FeatureDetail; related: PageLink[] }) {
  const family = feature.audience === 'family';
  return (
    <>
      <PageTop
        label={family ? studentAppName : 'For schools'}
        badge={feature.stage ? <span className="rounded-full bg-turquoise/15 px-3 py-1 text-xs font-bold text-emerald">{AVAILABILITY_LABEL[feature.stage]}</span> : null}
        title={feature.title}
        lead={feature.lead}
        picture={feature.picture ? <ProductPicture k={feature.picture} /> : undefined}
        actions={
          <>
            <Button href={family ? '/topperroot' : '/book-demo'} variant="secondary">
              {family ? `See ${studentAppName}` : 'Book a demo'}
            </Button>
            <QuietLink href={family ? '/features#home' : '/pricing'}>{family ? 'What else it does' : 'See pricing'}</QuietLink>
          </>
        }
      />
      <section aria-labelledby="how-title" className="bg-white">
        <Container className="py-16">
          <h2 id="how-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {feature.howItWorks.map((s, i) => (
              <li key={s.title} className="border-t border-slate/15 pt-5">
                <span aria-hidden="true" className="text-sm font-bold text-royal">
                  {i + 1}
                </span>
                <h3 className="mt-1 text-lg font-bold text-slate">{s.title}</h3>
                <p className="mt-2 text-slate">{s.detail}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
      <TodayAndLater title={family ? 'What your family gets' : 'What your school gets'} today={feature.whatYouGet} whatsapp={feature.whatsapp} />
      <section aria-labelledby="faq-title" className="bg-off-white">
        <Container reading className="py-16">
          <h2 id="faq-title" className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Questions
          </h2>
          <FaqBlock items={feature.faqs} />
        </Container>
      </section>
      <div className="bg-white pt-16">
        <GoesWith links={related} />
      </div>
      {family ? <FamilyClosing title="See it with your own child" line={`${studentAppName} works for any family, with or without a SchoolingRoot school.`} /> : <CTASection />}
    </>
  );
}
