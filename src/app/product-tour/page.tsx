import Image from 'next/image';
import { FaqSection } from '@/components/content/FaqSection';
import { PRODUCT_TOUR_FAQS } from '@/content/faqs';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { SectionHeading } from '@/components/visual/Primitives';
import { FILM, MASTERCLASS } from '@/content/deck-slides';
import { AppsSection, ModuleIndex, PrincipalSection } from '@/components/showcase/Sections';
import { CTASection } from '@/components/home/CTASection';
import { heroGuarantee } from '@/content/pricing';
import { productName } from '@/lib/site-config';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.productTour);

// The same demo system as the homepage (principal dashboard, teacher
// app, parent WhatsApp) plus the honest status of every module. Demo
// fixtures only, never the API.
export default function ProductTourPage() {
  const guarantee = heroGuarantee();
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
      <section aria-labelledby="one-screen-title" className="bg-white">
        <Container className="flex flex-col gap-6 py-14">
          <SectionHeading
            id="one-screen-title"
            eyebrow="For the principal"
            tone="intelligence"
            title="Your whole school, on one screen"
            lead="Attendance, learning, exams, fees and staff, each number explaining itself, with today's decisions waiting for one click. Staff sign in and out from their phones, and payroll is one click at month end."
          />
          <Image
            src="/showcase/stills/intelligence-dashboard.jpg"
            alt="The principal's dashboard: attendance, who understood each lesson, exams, fees and staff on one screen"
            width={2560}
            height={1640}
            sizes="(min-width: 1280px) 1200px, 100vw"
            className="h-auto w-full rounded-3xl shadow-2xl ring-1 ring-slate/10"
          />
        </Container>
      </section>
      <section aria-labelledby="trial-title" className="bg-midnight text-white">
        <Container className="flex flex-col gap-6 py-14">
          <SectionHeading
            dark
            id="trial-title"
            eyebrow="The trial"
            tone="success"
            title="Give us your weakest students"
            lead={`Not your toppers. Pick the children who struggle most in every class and put them on ${productName} for the trial. We map their syllabus, they practise what was taught that day, and at the end you compare each child with where they started.`}
          />
          <p className="max-w-2xl text-xl font-bold">We only grow when your school grows.</p>
          {guarantee ? <p className="max-w-2xl rounded-2xl border border-emerald/40 bg-midnight p-4 font-semibold text-off-white">{guarantee}</p> : null}
          <div>
            <Button href="/book-demo" variant="secondary">Book a 30-minute call</Button>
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
