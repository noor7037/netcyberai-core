import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import {
  companyName,
  focusAppName,
  productName,
  studentAppName,
  teacherAppName,
} from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.about);

export default function AboutPage() {
  return (
    <>
      <section className="bg-gradient-to-br from-sapphire via-violet to-sapphire">
        <Container reading className="flex flex-col gap-4 py-16 text-off-white">
          <h1 className="max-w-2xl text-3xl font-bold sm:text-4xl">Why {productName} exists</h1>
          <p className="max-w-2xl text-lg text-off-white/90">
            Most parents stay disconnected from what happens in class each day while school teams
            juggle separate tools. {productName} is a truly AI-powered schooling ecosystem bringing
            school management software (ERP), {teacherAppName} for teachers, and {studentAppName}{' '}
            with {focusAppName} for students and parents together with updates for parents on
            WhatsApp.
          </p>
        </Container>
      </section>

      <section className="bg-off-white">
        <Container reading className="flex flex-col gap-6 py-16 text-slate">
          <p className="max-w-2xl text-lg">
            Built by {companyName}, the school ERP keeps admissions, attendance, fees with direct UPI
            payment links, exams, report cards, and digital certificates on one validated record.{' '}
            {teacherAppName} gives teachers a mobile-first daily classroom workspace, and{' '}
            {studentAppName} with {focusAppName} helps children study calmly at home.
          </p>
          <p className="max-w-2xl">
            Every update for parents on WhatsApp is sent one-to-one, gated by real consent, and
            routed through one accountable channel — never an open group chat exposing phone
            numbers. Schools start free with browser tools or a live pilot before deciding.
          </p>
        </Container>
      </section>

      <section className="bg-sapphire">
        <Container reading className="flex flex-col items-start gap-4 py-16 text-off-white">
          <h2 className="text-2xl font-bold">See it for your school</h2>
          <Button href="/book-demo" variant="secondary">
            Book a demo
          </Button>
        </Container>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.about)) }}
      />
    </>
  );
}
