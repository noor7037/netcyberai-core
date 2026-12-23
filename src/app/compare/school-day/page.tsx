import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { CTASection } from '@/components/home/CTASection';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.compareSchoolDay);

const ROWS: readonly { area: string; today: string; withSchoolingRoot: string }[] = [
  {
    area: 'Attendance',
    today: 'Paper register called in class; office staff tally absences manually and phone parents one by one later.',
    withSchoolingRoot: 'Teachers mark attendance from their phone in TeacherRoot; approved rules send a 1-on-1 WhatsApp alert directly to parents.',
  },
  {
    area: 'Homework',
    today: 'Torn notebook pages, unclear blackboard photos, or noisy class WhatsApp groups where phone numbers are visible to all.',
    withSchoolingRoot: 'Teachers post homework once per class and subject; families read the assignment cleanly in TopperRoot or private WhatsApp updates.',
  },
  {
    area: 'Marks',
    today: 'Exam scores copied from paper scripts into personal Excel sheets, checked by hand, and re-typed across forms.',
    withSchoolingRoot: 'Marks are entered once against the validated school record, with teacher verification before anything locks or shares.',
  },
  {
    area: 'Report cards',
    today: 'Last-minute formatting in spreadsheets and manual printing with mismatched student names or missing attendance totals.',
    withSchoolingRoot: 'Verified marks and attendance generate clean report cards and private family result links from the same school record.',
  },
  {
    area: 'Fees',
    today: 'Separate paper fee books and scattered cash or UPI screenshots with manual reconciliation in a separate ledger.',
    withSchoolingRoot: 'Fee reminders link families straight to the school’s own UPI bank account, and confirmed payments issue receipts cleanly.',
  },
  {
    area: 'Parent updates',
    today: 'Broadcast messages inside class WhatsApp groups where important circulars get buried and parent numbers leak to strangers.',
    withSchoolingRoot: 'Individual 1-on-1 WhatsApp notices, Daily Learning Pulse summaries and consent controls keep every family’s number private.',
  },
];

export default function CompareSchoolDayPage() {
  return (
    <>
      <section aria-labelledby="compare-title" className="relative overflow-hidden bg-midnight text-white">
        <div aria-hidden="true" className="nca-mesh-dark absolute inset-0" />
        <div aria-hidden="true" className="nca-spectrum-bar absolute inset-x-0 top-0 h-1" />
        <Container className="relative flex flex-col gap-5 py-16 lg:py-20">
          <h1 id="compare-title" className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            How a school day runs: paper and chat groups vs. SchoolingRoot
          </h1>
          <p className="max-w-3xl text-lg text-off-white/90">
            Most schools run daily operations across paper registers, WhatsApp groups, separate Excel marks sheets and manual fee books. SchoolingRoot replaces those disconnected steps with one validated school record where principals, office staff, teachers and parents stay aligned without exposing phone numbers.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href="/book-demo" variant="secondary">
              Book a demo
            </Button>
            <Button href="/products" variant="outlineLight">
              See all modules
            </Button>
          </div>
        </Container>
      </section>

      <section aria-labelledby="compare-table-heading" className="bg-white">
        <Container className="flex flex-col gap-6 py-16">
          <div className="flex flex-col gap-2">
            <h2 id="compare-table-heading" className="text-3xl font-extrabold tracking-tight text-sapphire">
              Side-by-side daily workflow comparison
            </h2>
            <p className="max-w-2xl text-slate/80">
              Every row compares common day-to-day school habits against how the same task works in one connected school record.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate/15 bg-white shadow-sm">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm leading-relaxed sm:text-base">
              <thead className="bg-sapphire text-white">
                <tr>
                  <th scope="col" className="px-5 py-4 font-extrabold">
                    School task
                  </th>
                  <th scope="col" className="px-5 py-4 font-extrabold">
                    How a school runs today
                  </th>
                  <th scope="col" className="px-5 py-4 font-extrabold">
                    The SchoolingRoot way
                  </th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row, idx) => (
                  <tr
                    key={row.area}
                    className={`border-t border-slate/10 align-top ${idx % 2 === 1 ? 'bg-off-white/60' : 'bg-white'}`}
                  >
                    <th scope="row" className="px-5 py-4 font-extrabold text-sapphire whitespace-nowrap">
                      {row.area}
                    </th>
                    <td className="px-5 py-4 text-slate/80">{row.today}</td>
                    <td className="px-5 py-4 font-medium text-slate">{row.withSchoolingRoot}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </section>

      <CTASection />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.compareSchoolDay)) }}
      />
    </>
  );
}
