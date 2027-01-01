import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/visual/Icons';
import { FaqBlock } from '@/components/content/FaqBlock';
import { CertificateStudio } from '@/components/free-tools/CertificateStudio';
import { AdmissionFormTool } from '@/components/free-tools/AdmissionFormTool';
import { FeeReminderTool } from '@/components/free-tools/FeeReminderTool';
import { FeeStructureTool } from '@/components/free-tools/FeeStructureTool';
import { IdCardTool } from '@/components/free-tools/IdCardTool';
import { MarksAnalyzerTool } from '@/components/free-tools/MarksAnalyzerTool';
import { StudentDataCheckTool } from '@/components/free-tools/StudentDataCheckTool';
import { RteClaimTool } from '@/components/free-tools/RteClaimTool';
import { TeacherRegisterTool } from '@/components/free-tools/TeacherRegisterTool';
import { PercentageTool } from '@/components/free-tools/PercentageTool';
import { FeePromiseTool } from '@/components/free-tools/FeePromiseTool';
import { RemarksBuilderTool } from '@/components/free-tools/RemarksBuilderTool';
import { LessonPlanTool } from '@/components/free-tools/LessonPlanTool';
import { ToolCard } from '@/components/free-tools/ToolCard';
import { ToolShell } from '@/components/free-tools/ToolShell';
import { ToolNext } from '@/components/free-tools/ToolFrame';
import { FREE_TOOLS_UPDATED, FREE_TOOLS_UPDATED_ISO, TOOL_GROUPS, findFreeTool, freeTools, type FreeTool } from '@/content/free-tools';
import { getBlogPost } from '@/content/blog';
import { findCertDef } from '@/lib/certificates/definitions';
import { MARKS_EXAMPLE, TOOL_EXAMPLES } from '@/demo-fixture/free-tool-examples';
import { absoluteUrl, breadcrumbListJsonLd, buildMetadata, howToJsonLd, serializeJsonLd } from '@/lib/seo';
import { companyName } from '@/lib/site-config';

export function generateStaticParams() {
  return freeTools.map((t) => ({ slug: t.slug }));
}

export const dynamicParams = false;

export function generateMetadata({ params }: { params: { slug: string } }) {
  const t = findFreeTool(params.slug);
  if (!t) return {};
  return buildMetadata({ path: `/free-tools/${t.slug}`, title: t.title, description: t.description });
}

// Tools with their own screen; every other calculator runs in ToolShell.
const OWN_SCREEN: Record<string, () => JSX.Element> = {
  'student-data-check': StudentDataCheckTool,
  'rte-claim-sheet-builder': RteClaimTool,
  'teacher-qualification-register': TeacherRegisterTool,
  'student-id-card-maker': IdCardTool,
  'percentage-cgpa-calculator': PercentageTool,
  'fee-reminder-message': FeeReminderTool,
  'school-fee-structure-maker': FeeStructureTool,
  'school-admission-form-maker': AdmissionFormTool,
  'fee-promise-tracker': FeePromiseTool,
  'report-card-remarks-builder': RemarksBuilderTool,
  'lesson-plan-worksheet-maker': LessonPlanTool,
};

function Tool({ t }: { t: FreeTool }) {
  const path = `/free-tools/${t.slug}`;
  const def = findCertDef(t.slug);
  if (def) return <CertificateStudio initialType={def.type} />;
  if (t.slug === 'exam-marks-analyzer') return <MarksAnalyzerTool example={MARKS_EXAMPLE} />;
  const Own = OWN_SCREEN[t.slug];
  if (Own) return <Own />;
  return <ToolShell slug={t.slug} example={TOOL_EXAMPLES[t.slug]} name={t.name} path={path} />;
}

// A free web application with a zero-price offer: what the page is, for
// answer engines. No ratings or reviews are ever added (C31).
function appJsonLd(t: FreeTool) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: t.name,
    url: absoluteUrl(`/free-tools/${t.slug}`),
    description: t.description,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any (runs in a web browser)',
    isAccessibleForFree: true,
    inLanguage: ['en-IN', 'hi-IN'],
    dateModified: FREE_TOOLS_UPDATED_ISO,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    publisher: { '@type': 'Organization', name: companyName },
  };
}

export default function FreeToolPage({ params }: { params: { slug: string } }) {
  const t = findFreeTool(params.slug);
  if (!t) notFound();
  const post = t.blogSlug ? getBlogPost(t.blogSlug) : undefined;
  const related = t.related.map(findFreeTool).filter((o): o is FreeTool => Boolean(o));

  return (
    <>
      {/* The tool is the first thing on the screen. The introduction comes first in the page's order, for a reader or a
          search engine that takes it from the top, and sits below the tool on screen; nothing in it takes focus. */}
      <div className="flex flex-col">
        <section aria-labelledby="tool-title" className="order-1 border-b border-slate/10 bg-white print:hidden">
          <Container className="flex flex-col gap-1 py-3 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-x-6 text-sm text-slate/80">
              <nav aria-label="Breadcrumb">
                <Link href="/free-tools" className="inline-flex min-h-[44px] items-center font-semibold text-royal-deep underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal sm:min-h-[32px]">
                  Free tools
                </Link>{' '}
                <span className="hidden sm:inline">
                  <span aria-hidden="true">/</span> {TOOL_GROUPS.find((g) => g.id === t.group)?.title}
                </span>
              </nav>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="lock" className="h-4 w-4 text-emerald-text" /> <span>Free, no login<span className="hidden sm:inline">. What you type stays on this device</span></span>
              </span>
            </div>
            <h1 id="tool-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
              {t.name}
            </h1>
            <span className="hidden text-slate/80 sm:block">{t.menuBlurb}</span>
          </Container>
        </section>

        <section aria-labelledby="tool-about-title" className="order-3 bg-white print:hidden">
          <Container className="grid grid-cols-1 gap-6 py-12 lg:grid-cols-2 lg:gap-10">
            <div className="flex flex-col gap-2">
              <h2 id="tool-about-title" className="text-2xl font-extrabold text-slate">
                What this tool does
              </h2>
              <p className="max-w-prose text-slate/80">{t.heroLead}</p>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-extrabold text-slate">The problem it solves</h2>
              <p className="max-w-prose text-slate/80">{t.problem}</p>
              <p className="text-sm text-slate/70">Last updated {FREE_TOOLS_UPDATED}.</p>
            </div>
          </Container>
        </section>

        <section aria-label={t.name} className="order-2 bg-off-white">
          <Container className="py-4 sm:py-6">
            <ToolNext href={t.product.href} cta="See how SchoolingRoot fills this in from your records">
              <Tool t={t} />
            </ToolNext>
          </Container>
        </section>
      </div>

      <section aria-labelledby="tool-guide-title" className="bg-off-white print:hidden">
        <Container className="grid grid-cols-1 gap-10 py-14 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <h2 id="tool-guide-title" className="text-2xl font-extrabold text-slate">
              How to use the {t.name}
            </h2>
            <ol className="flex flex-col gap-4">
              {t.steps.map((s, i) => (
                <li key={s.name} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sapphire text-sm font-extrabold text-white">{i + 1}</span>
                  <span>
                    <b className="block text-slate">{s.name}</b>
                    <span className="text-slate/80">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            {post && (
              <p className="rounded-2xl bg-white p-4 text-slate">
                <span className="font-bold">Read the guide: </span>
                <Link href={`/blog/${post.slug}`} className="font-semibold text-royal underline">
                  {post.title}
                </Link>
              </p>
            )}
          </div>
          <div className="flex flex-col gap-5">
            <h2 className="text-2xl font-extrabold text-slate">Questions schools ask</h2>
            <FaqBlock items={t.faqs} />
          </div>
        </Container>
      </section>

      <section aria-labelledby="tool-more-title" className="bg-white print:hidden">
        <Container className="flex flex-col gap-6 py-10 sm:py-14">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-2xl flex-col gap-2">
              <h2 id="tool-more-title" className="text-2xl font-extrabold text-slate">
                How SchoolingRoot does this for you
              </h2>
              <p className="text-slate/80">{t.product.text}</p>
            </div>
            <Button href={t.product.href} variant="outline">
              {t.product.cta}
            </Button>
          </div>
        </Container>
      </section>

      <section aria-labelledby="other-tools-title" className="bg-off-white print:hidden">
        <Container className="flex flex-col gap-5 py-12">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h2 id="other-tools-title" className="text-2xl font-extrabold text-slate">
              Useful with this
            </h2>
            <Link href="/free-tools" className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-royal-deep underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal">
              All free tools <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {related.map((o) => (
              <li key={o.slug}>
                <ToolCard t={o} row />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd({ path: `/free-tools/${t.slug}`, title: t.name })) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(howToJsonLd({ name: `How to use the ${t.name}`, description: t.description, steps: t.steps })) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(appJsonLd(t)) }} />
    </>
  );
}
