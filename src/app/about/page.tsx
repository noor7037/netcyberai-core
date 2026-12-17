import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import { productName } from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.about);

export default function AboutPage() {
  return (
    <>
      <section className="bg-gradient-to-br from-sapphire via-violet to-sapphire">
        <Container reading className="flex flex-col gap-4 py-16 text-off-white">
          <h1 className="max-w-2xl text-3xl font-bold sm:text-4xl">Why {productName} exists</h1>
          <p className="max-w-2xl text-lg text-off-white/90">
            Most parents don&apos;t distrust their child&apos;s school — they simply stay disconnected
            from what happens in class each day, while school teams juggle fragmented software.{' '}
            {productName} closes that gap as an AI-first operating system for schools: connecting
            leadership, teachers, students, and consent-gated parent updates in one system.
          </p>
        </Container>
      </section>

      <section className="bg-off-white">
        <Container reading className="flex flex-col gap-6 py-16 text-slate">
          <p className="max-w-2xl text-lg">
            {productName} brings together school administration, TeacherRoot for daily classroom
            workflows, TopperRoot with Focus Lock for student learning, and an OAuth MCP privacy
            shield that lets authorized staff and parents connect {ASSISTANT_NAMES.claude} or{' '}
            {ASSISTANT_NAMES.openai} without leaking student identities.
          </p>
          <p className="max-w-2xl">
            Assistant lookups return pseudonymized codes instead of student names, writes run as
            reversible dry-run drafts approved by human staff, and every family update stays strictly
            consent-gated across one accountable channel.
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
