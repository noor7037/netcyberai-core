import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { ProductPicture, type PictureKey } from '@/components/catalog/pictures';
import { SchoolHomeExample } from '@/components/catalog/SchoolHomeExample';
import { FaqBlock } from '@/components/content/FaqBlock';
import { CTASection } from '@/components/home/CTASection';
import { PRODUCT_TOUR_FAQS } from '@/content/faqs';
import { AVAILABILITY_LABEL, moduleRows, type ModuleAvailability } from '@/content/pricing';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.productTour);

// One school morning in five pictures, then the plain list of what a school can use today. Every picture is example data
// (src/demo-fixture), drawn from the real screens; the list is the pricing page's own (src/content/pricing.ts).
const STOPS: { id: string; time: string; title: string; line: string; picture: PictureKey; href: string; link: string }[] = [
  { id: 'teacher', time: '8:10, in the classroom', title: 'The teacher marks the class', line: 'TeacherRoot opens on what is waiting: the register, the lesson to write, the copies to check. The register takes a few taps, even with no signal.', picture: 'teacher', href: '/solutions/teacher', link: 'TeacherRoot' },
  { id: 'fees', time: '10:30, at the accounts desk', title: 'The fee is found in the bank', line: 'A parent has paid by UPI. The accountant finds it in the school’s own bank, and the numbered receipt goes out. Three families are left to call.', picture: 'fees', href: '/products/fees-billing', link: 'Fees' },
  { id: 'certificate', time: '12:00, at the counter', title: 'A family asks for a transfer certificate', line: 'The clerk picks the child and types the reason. The rest comes from the record, with the next number and a QR code.', picture: 'certificate', href: '/features/digital-tc-character-bonafide-pipeline', link: 'Certificates' },
  { id: 'parent', time: '3:00, on a parent’s phone', title: 'The parent knows what was taught', line: 'One message about today’s lesson and homework. A “2” in reply puts the child on the teacher’s list. This starts when Meta approves the school’s own WhatsApp number.', picture: 'pulse', href: '/products/parent-engagement', link: 'Parent updates' },
];

const ORDER: ModuleAvailability[] = ['now', 'whatsapp', 'building'];

export default function ProductTourPage() {
  return (
    <>
      <PageTop
        label="Product tour"
        title="One school day, from the first bell"
        lead="Walk through a Monday at an example school: what the principal, a teacher, the office and a parent each see. Every name and number here is invented."
        actions={
          <>
            <Button href="/book-demo" variant="secondary">
              See it with your school
            </Button>
            <QuietLink href="#status">What works today</QuietLink>
          </>
        }
      />

      <section id="dashboard" aria-labelledby="dashboard-title" className="scroll-mt-20 bg-white">
        <Container className="py-16">
          <span className="text-sm font-bold text-royal">7:45, the principal’s first look</span>
          <h2 id="dashboard-title" className="mt-2 max-w-2xl text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            What needs you today, before anything else
          </h2>
          <p className="mb-8 mt-3 max-w-2xl text-slate">
            The first page opens with the work that waits for a person, then the school in five numbers. In the app each number opens the names behind it, and “Why this?” says how it was counted.
          </p>
          <figure>
            <SchoolHomeExample />
            <figcaption className="mt-4 text-sm text-slate/70">
              <span className="font-semibold text-slate">Example.</span> The real screen’s layout and words, with an invented school and numbers.
            </figcaption>
          </figure>
        </Container>
      </section>

      {STOPS.map((s, i) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className={`scroll-mt-20 ${i % 2 === 0 ? 'bg-off-white' : 'bg-white'}`}>
          <Container className="grid grid-cols-1 items-center gap-10 py-16 lg:grid-cols-2 lg:gap-16">
            <div className={`min-w-0 ${i % 2 === 1 ? 'lg:order-2' : ''}`}>
              <span className="text-sm font-bold text-royal">{s.time}</span>
              <h2 id={`${s.id}-title`} className="mt-2 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
                {s.title}
              </h2>
              <p className="mb-4 mt-3 max-w-xl text-lg leading-relaxed text-slate">{s.line}</p>
              <QuietLink href={s.href}>{s.link}</QuietLink>
            </div>
            <ProductPicture k={s.picture} />
          </Container>
        </section>
      ))}

      <section id="status" aria-labelledby="status-title" className="scroll-mt-20 bg-off-white">
        <Container className="py-16">
          <h2 id="status-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            What a school can use today
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-4">
            {ORDER.map((status) => (
              <div key={status} className={status === 'now' ? 'lg:col-span-2' : ''}>
                <h3 className="border-b border-slate/15 pb-3 text-lg font-bold text-slate">{AVAILABILITY_LABEL[status]}</h3>
                <ul className={`mt-4 text-slate ${status === 'now' ? 'gap-x-8 sm:columns-2' : ''}`}>
                  {moduleRows
                    .filter((r) => r.status === status)
                    .map((r) => (
                      <li key={r.module} className="mb-3 break-inside-avoid">
                        {r.module}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <QuietLink href="/pricing#compare">Which plan has what</QuietLink>
          </div>
        </Container>
      </section>

      <section aria-labelledby="tour-faq" className="bg-white">
        <Container reading className="py-16">
          <h2 id="tour-faq" className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Questions
          </h2>
          <FaqBlock items={PRODUCT_TOUR_FAQS} />
        </Container>
      </section>

      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.productTour)) }} />
    </>
  );
}
