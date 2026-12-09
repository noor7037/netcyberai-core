import { FaqSection } from '@/components/content/FaqSection';
import { PRODUCT_TOUR_FAQS } from '@/content/faqs';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { SectionHeading } from '@/components/visual/Primitives';
import { FILM, MASTERCLASS } from '@/content/deck-slides';
import { AppsSection, ModuleIndex, PrincipalSection } from '@/components/showcase/Sections';
import { CTASection } from '@/components/home/CTASection';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.productTour);

// The same demo system as the homepage (principal dashboard, teacher
// app, parent WhatsApp) plus the honest status of every module. Demo
// fixtures only, never the API.
export default function ProductTourPage() {
  return (
    <>
      <section aria-labelledby="tour-title" className="bg-off-white">
        <Container className="flex flex-col gap-4 py-10">
          <h1 id="tour-title" className="max-w-3xl text-4xl font-extrabold tracking-tight text-slate sm:text-5xl">
            Explore SchoolingRoot yourself
          </h1>
          <p className="max-w-3xl text-lg text-slate">
            This is a hands-on tour of SchoolingRoot with example data. Open any of the principal’s modules, try the
            teacher’s staff app and the parent’s WhatsApp menu, then check the list below to see which modules a school can
            use today and which are still being built.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href="#masterclass" variant="secondary">
              Watch the whole school day
            </Button>
            <Button href="#principal-dashboard" variant="accent">
              Start with the dashboard
            </Button>
            <Button href="#modules" variant="outline">
              See every module’s status
            </Button>
          </div>
        </Container>
      </section>
      <section id="masterclass" aria-labelledby="masterclass-title" className="scroll-mt-20 bg-midnight text-white">
        <Container className="flex flex-col gap-6 py-14">
          <SectionHeading
            dark
            id="masterclass-title"
            eyebrow="Masterclass"
            tone="intelligence"
            title="One school day, from the dinner table to the result"
            lead="The whole story in the product itself: the principal's morning, the teacher's day, exam days, TopperRoot at home and Focus Lock. Click or use the arrow keys to move through it."
          />
          {/* The founder's masterclass deck (C606), live: its own controls, notes (N) and full screen (F). */}
          <div className="relative aspect-video w-full overflow-hidden rounded-3xl bg-black shadow-2xl ring-1 ring-white/10">
            <iframe src={MASTERCLASS} title="The SchoolingRoot masterclass" loading="lazy" allow="fullscreen" className="absolute inset-0 h-full w-full border-0" />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href={MASTERCLASS} variant="secondary">
              Open it full screen
            </Button>
            <Button href={FILM} variant="outlineLight">
              The short film
            </Button>
          </div>
        </Container>
      </section>
      <PrincipalSection />
      <AppsSection />
      <ModuleIndex />
      <CTASection />
      <FaqSection id="tour-faq" items={PRODUCT_TOUR_FAQS} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.productTour)) }} />
    </>
  );
}
