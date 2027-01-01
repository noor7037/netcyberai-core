import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { CatalogGrid } from '@/components/catalog/CatalogGrid';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { CTASection } from '@/components/home/CTASection';
import { pageLink } from '@/content/page-links';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.solutions);

const PEOPLE = ['/solutions/principal', '/solutions/school-admin', '/solutions/teacher', '/solutions/admissions', '/products/fees-billing', '/topperroot'];
const SCHOOLS = ['/solutions/budget-private-schools', '/solutions/cbse', '/solutions/multi-school'];

export default function SolutionsPage() {
  return (
    <>
      <PageTop
        label="Who it is for"
        title="Start from your own day"
        lead="A principal, a clerk and a teacher need different things at 8 in the morning. Pick who you are, and see what your first hour looks like."
        actions={
          <>
            <Button href="/book-demo" variant="secondary">
              Book a demo
            </Button>
            <QuietLink href="/compare/school-day">A school day, before and after</QuietLink>
          </>
        }
      />
      {[
        { id: 'people', title: 'Who you are', hrefs: PEOPLE },
        { id: 'schools', title: 'The kind of school you run', hrefs: SCHOOLS },
      ].map((g, i) => (
        <section key={g.id} aria-labelledby={`${g.id}-title`} className={i % 2 === 0 ? 'bg-white' : 'bg-off-white'}>
          <Container className="py-10 sm:py-14">
            <h2 id={`${g.id}-title`} className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
              {g.title}
            </h2>
            <CatalogGrid links={g.hrefs.map(pageLink)} />
          </Container>
        </section>
      ))}
      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.solutions)) }} />
    </>
  );
}
