import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { CTASection } from '@/components/home/CTASection';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.compareSchoolDay);

// What a working day looks like on paper and in chat groups, and on one record. No time saved is claimed: none has been
// measured in a real school.
const ROWS: readonly { area: string; today: string; withSchoolingRoot: string }[] = [
  {
    area: 'Attendance',
    today: 'A paper register is called in class. The office counts the absent children and phones parents later, one by one.',
    withSchoolingRoot: 'The teacher taps the absent children on a phone. The office sees it at once, and the parent’s message goes when the school’s WhatsApp is approved.',
  },
  {
    area: 'Homework',
    today: 'Written on the board, photographed by one child and passed around a class group.',
    withSchoolingRoot: 'The teacher writes it once for all sections, with a photo or PDF. A linked family sees it in TopperRoot.',
  },
  {
    area: 'Marks',
    today: 'Copied from answer sheets to a personal Excel file, then typed again for the report card.',
    withSchoolingRoot: 'Entered once, or suggested by AI from the answer sheets and approved by the teacher.',
  },
  {
    area: 'Report cards',
    today: 'Made in the last week, with names and attendance checked by hand.',
    withSchoolingRoot: 'The class’s cards come out as one PDF, from the marks and attendance already there.',
  },
  {
    area: 'Fees',
    today: 'A fee book, a cash box and UPI screenshots that someone must match at night.',
    withSchoolingRoot: 'Parents pay the school’s own UPI ID. The office finds the payment in the bank, and a numbered receipt follows.',
  },
  {
    area: 'Parent updates',
    today: 'A class group where the notice is lost among replies, and every parent can see every number.',
    withSchoolingRoot: 'One message to one parent, approved by a person, with consent checked first. It starts with the school’s own WhatsApp number.',
  },
];

export default function CompareSchoolDayPage() {
  return (
    <>
      <PageTop
        label="A school day, before and after"
        title="Registers and class groups, or one school record"
        lead="Most schools run on paper registers, a few Excel files and class WhatsApp groups. Here are six jobs from one ordinary day, done both ways."
        actions={
          <>
            <Button href="/book-demo" variant="secondary">
              Book a demo
            </Button>
            <QuietLink href="/product-tour">Take the tour</QuietLink>
          </>
        }
      />
      <section aria-labelledby="compare-table-heading" className="bg-white">
        <Container className="py-16">
          <h2 id="compare-table-heading" className="sr-only">
            The same six jobs, both ways
          </h2>
          {/* One table for everyone: on a phone each row stands as its own block, so nothing scrolls sideways. */}
          <table className="block w-full text-left text-slate md:table">
            <thead className="sr-only md:not-sr-only">
              <tr className="border-b border-slate/15">
                <th scope="col" className="py-4 pr-6 font-bold">The job</th>
                <th scope="col" className="w-2/5 py-4 pr-8 font-bold">On paper and in chat groups</th>
                <th scope="col" className="w-2/5 py-4 font-bold text-royal">With SchoolingRoot</th>
              </tr>
            </thead>
            <tbody className="block md:table-row-group">
              {ROWS.map((row) => (
                <tr key={row.area} className="block border-b border-slate/10 py-6 align-top md:table-row md:py-0">
                  <th scope="row" className="block text-lg font-extrabold md:table-cell md:py-5 md:pr-6 md:text-base">{row.area}</th>
                  <td className="mt-2 block md:table-cell md:py-5 md:pr-8">
                    <span className="block text-xs font-bold text-slate/70 md:hidden">On paper and in chat groups</span>
                    {row.today}
                  </td>
                  <td className="mt-3 block font-medium md:table-cell md:py-5">
                    <span className="block text-xs font-bold text-royal md:hidden">With SchoolingRoot</span>
                    {row.withSchoolingRoot}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Container>
      </section>
      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.compareSchoolDay)) }} />
    </>
  );
}
