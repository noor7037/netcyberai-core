import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { FaqBlock } from '@/components/content/FaqBlock';
import { CTASection } from '@/components/home/CTASection';
import type { CatalogPage } from '@/content/catalog';
import { pageLink } from '@/content/page-links';
import { studentAppName } from '@/lib/site-config';
import { Facts, FamilyClosing, GoesWith, lowestPrice, PageTop, PriceLine, QuietLink, TodayAndLater } from './parts';
import { ProductPicture } from './pictures';

// One page for each product and each kind of reader: what it gives them in their day with one picture, what works
// today and what does not, a few plain facts, the price, two or three questions and one button.
export function CatalogPageView({ page }: { page: CatalogPage }) {
  const family = page.audience === 'family';
  const from = lowestPrice(page.price);
  return (
    <>
      <PageTop
        label={page.name}
        title={page.heroTitle}
        lead={page.heroLead}
        picture={<ProductPicture k={page.picture} />}
        actions={
          <>
            <Button href={family ? '/topperroot' : '/book-demo'} variant="secondary">
              {family ? `See ${studentAppName}` : 'Book a demo'}
            </Button>
            {page.next ? <QuietLink href={page.next.href}>{page.next.label}</QuietLink> : null}
            {page.hindiPage ? (
              <span lang="hi">
                <QuietLink href={page.hindiPage}>यह पेज हिन्दी में पढ़ें</QuietLink>
              </span>
            ) : null}
          </>
        }
        note={from ? <>From {from} a student a month.</> : null}
      />
      <TodayAndLater today={page.today} whatsapp={page.whatsapp} notYet={page.notYet} />
      <Facts title={family ? 'Good to know before you set it up' : 'How it behaves day to day'} items={page.facts} />
      {page.price.length > 0 ? <PriceLine price={page.price} /> : <div className="bg-white pt-16" />}
      <GoesWith links={page.related.map(pageLink)} />
      <section aria-labelledby="faq-title" className="bg-off-white">
        <Container reading className="py-16">
          <h2 id="faq-title" className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Questions
          </h2>
          <FaqBlock items={page.faqs} />
        </Container>
      </section>
      {family ? <FamilyClosing title={`Start with ${studentAppName}`} line={`${page.name} opens from the study done in ${studentAppName}, so set that up on the child’s phone first.`} /> : <CTASection />}
    </>
  );
}
