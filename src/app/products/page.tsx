import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { CatalogGrid } from '@/components/catalog/CatalogGrid';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { CTASection } from '@/components/home/CTASection';
import { productsIn } from '@/content/catalog';
import { pageLink } from '@/content/page-links';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { studentAppName, teacherAppName } from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.products);

const links = (group: 'school' | 'teachers' | 'families') => productsIn(group).map((p) => pageLink(`/products/${p.slug}`));
const GROUPS = [
  { id: 'school', title: 'For the school', line: 'The office and the principal work on one record of every child.', links: links('school') },
  { id: 'teachers', title: 'For teachers', line: `${teacherAppName} is the same record on a teacher’s phone, with help where the writing piles up.`, links: [{ ...pageLink('/solutions/teacher'), name: teacherAppName }, ...links('teachers')] },
  { id: 'families', title: 'For families', line: `${studentAppName} works for any family. If the school uses SchoolingRoot, the two can be joined.`, links: [pageLink('/topperroot'), ...links('families'), pageLink('/features/school-link')] },
];

export default function ProductsPage() {
  return (
    <>
      <PageTop
        label="Products"
        title="A school, its teachers and its families, joined"
        lead="The office keeps one record of each child. Teachers add to it from a phone, and parents and children see their own part of it. Use all of it, or start with one piece."
        actions={
          <>
            <Button href="/book-demo" variant="secondary">
              Book a demo
            </Button>
            <QuietLink href="/product-tour">Take the tour</QuietLink>
          </>
        }
      />
      {GROUPS.map((g, i) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className={`scroll-mt-20 ${i % 2 === 0 ? 'bg-white' : 'bg-off-white'}`}>
          <Container className="py-10 sm:py-14">
            <h2 id={`${g.id}-title`} className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
              {g.title}
            </h2>
            <p className="mb-6 mt-2 max-w-2xl text-slate">{g.line}</p>
            <CatalogGrid links={g.links} />
          </Container>
        </section>
      ))}
      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.products)) }} />
    </>
  );
}
