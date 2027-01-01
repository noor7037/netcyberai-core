import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { FaqBlock } from '@/components/content/FaqBlock';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { CTASection } from '@/components/home/CTASection';
import { PriceCalculator } from '@/components/marketing/PriceCalculator';
import { Icon } from '@/components/visual/Icons';
import { PRICING_SETUP_FAQ } from '@/content/faqs';
import { AVAILABILITY_LABEL, moduleRows, plans, publishedClaims, type ModuleAvailability, type ModuleRow } from '@/content/pricing';
import { PlanCards } from '@/components/marketing/PlanCards';
import { tones } from '@/lib/semantic';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd, softwareApplicationJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.pricing);

// Commercial claims come only from src/content/pricing.ts, where each one
// carries a CONFIRMED / PROPOSED / GAP status; this page renders the
// confirmed ones only. Do not hardcode offers or prices here.

// The promises that answer a careful principal's first worries, in this order. Each shows only while it is a confirmed
// claim in src/content/pricing.ts.
const PROMISES = ['first-month-free', 'free-data-upload', 'free-training', 'pilot-first', 'cancel-anytime', 'flexible-terms'];
const promises = PROMISES.map((id) => publishedClaims.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => Boolean(c));

const faqs = [
  {
    question: 'What does the school pay besides the price for each student?',
    answer:
      'Only WhatsApp messages. Meta charges for each one at its own rate, and we show you the current rate when we set up your number. There is no setup fee, and training is free.',
  },
  {
    question: 'How are students counted?',
    answer: 'By the students enrolled in your school. You choose to pay monthly or yearly. Yearly charges ten months for twelve.',
  },
  {
    question: 'Is there anything free for good?',
    answer: 'Yes. The free tools need no account: certificates, report cards, fee receipts, planners and checks. They work in your browser and keep nothing on our side.',
  },
  {
    question: 'Do parents’ fees pass through SchoolingRoot?',
    answer:
      'No. Parents pay by UPI straight into your school’s own bank account, and the school confirms each payment against its bank before a receipt is issued. We take no cut of it.',
  },
  PRICING_SETUP_FAQ,
];

// The rows a school asks about first stand open; the rest are one press away.
const FIRST_ROWS = 9;

const BADGE: Record<ModuleAvailability, string> = {
  now: tones.success.soft,
  whatsapp: tones.communication.soft,
  building: tones.achievement.soft,
};

function Mark({ on }: { on: boolean }) {
  return on ? (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-turquoise/15 text-emerald">
      <Icon name="check" className="h-4 w-4" />
      <span className="sr-only">Included</span>
    </span>
  ) : (
    <span className="text-slate/70">
      <span aria-hidden="true">–</span>
      <span className="sr-only">Not included</span>
    </span>
  );
}

const paid = plans.filter((p) => p.price);

function ModuleTable({ rows, caption }: { rows: readonly ModuleRow[]; caption: string }) {
  return (
    <table className="w-full table-fixed text-left text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-slate/15">
          <th scope="col" className="w-1/2 py-3 pr-2 font-bold text-slate">
            What you get
          </th>
          {paid.map((p) => (
            <th key={p.id} scope="col" className="px-1 py-3 text-center text-xs font-bold text-slate sm:text-sm">
              {p.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.module} className="border-b border-slate/10">
            <th scope="row" className="py-3 pr-2 font-semibold text-slate">
              {r.module}
              {r.status === 'now' ? null : <span className={`mt-1 block w-fit rounded-full px-2 py-0.5 text-xs font-bold ${BADGE[r.status]}`}>{AVAILABILITY_LABEL[r.status]}</span>}
            </th>
            {paid.map((p) => (
              <td key={p.id} className="px-1 py-3 text-center">
                <Mark on={r.in[p.id]} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function PricingPage() {
  const from = Math.min(...paid.map((p) => p.price!.monthly));
  return (
    <>
      <PageTop
        label="Pricing"
        title={`From ₹${from} a student a month`}
        lead="The first month is free, with everything switched on. Setup and training are free too. Pick a plan, or type your number of students and see what your school would pay."
        actions={
          <>
            <Button href="/book-demo" variant="secondary">
              Book a demo
            </Button>
            <QuietLink href="#calculator">Work out our price</QuietLink>
          </>
        }
      />

      <section aria-labelledby="plans-title" className="bg-white">
        <Container className="flex flex-col gap-8 py-16">
          <h2 id="plans-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            The plans
          </h2>
          <PlanCards plans={plans} />
        </Container>
      </section>

      <section id="calculator" aria-labelledby="calc-title" className="scroll-mt-20 bg-off-white">
        <Container className="grid grid-cols-1 gap-8 py-16 lg:grid-cols-5 lg:gap-12">
          <div className="lg:col-span-2">
            <h2 id="calc-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
              What will our school pay?
            </h2>
            <p className="mt-3 text-slate">Type how many students are enrolled.</p>
            <p className="mt-3 text-slate">
              Running several schools, or a large one? We can agree a price for you.{' '}
              <Link href="/solutions/multi-school" className="font-semibold text-royal underline">
                See school groups
              </Link>
              .
            </p>
          </div>
          <div className="min-w-0 lg:col-span-3">
            <PriceCalculator plans={plans} />
          </div>
        </Container>
      </section>

      <section aria-labelledby="promise-title" className="bg-white">
        <Container className="py-16">
          <h2 id="promise-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            What comes with every plan
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {promises.map((c) => (
              <li key={c.id} className="border-t border-slate/15 pt-5">
                <h3 className="text-lg font-bold text-slate">{c.title}</h3>
                <p className="mt-2 text-slate">{c.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="compare" aria-labelledby="compare-title" className="scroll-mt-20 bg-off-white">
        <Container className="py-16">
          <h2 id="compare-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            What is in each plan, and what works today
          </h2>
          <p className="mb-6 mt-3 max-w-2xl text-slate">A line with no note can be used now. The others say what they wait for.</p>
          <ModuleTable rows={moduleRows.slice(1, FIRST_ROWS + 1)} caption="The main parts of each paid plan, and whether each one can be used now" />
          <details className="mt-4">
            <summary className="inline-flex min-h-[44px] cursor-pointer items-center font-bold text-royal">See everything in the plans</summary>
            <ModuleTable rows={moduleRows.slice(FIRST_ROWS + 1)} caption="The other parts of each paid plan, and whether each one can be used now" />
          </details>
        </Container>
      </section>

      <section aria-labelledby="pricing-faq-title" className="bg-white">
        <Container reading className="py-16">
          <h2 id="pricing-faq-title" className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Questions
          </h2>
          <FaqBlock items={faqs} />
        </Container>
      </section>

      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.pricing)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(softwareApplicationJsonLd()) }} />
    </>
  );
}
