import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { YEARLY_MONTHS_CHARGED, commercialClaims, plans } from '@/content/pricing';

// The price in one look. Every number is worked out from src/content/pricing.ts; nothing is typed here.
const EXAMPLE_STUDENTS = 500;
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function PriceLine() {
  const cheapest = plans.filter((p) => p.price).sort((a, b) => a.price!.monthly - b.price!.monthly)[0];
  const price = cheapest.price!;
  const firstMonthFree = commercialClaims.some((c) => c.id === 'first-month-free' && c.status === 'confirmed');
  const rows = [
    ...(firstMonthFree ? [{ label: 'First month, with everything switched on', value: 'Free' }] : []),
    { label: 'Then, paid monthly', value: `${rupees(EXAMPLE_STUDENTS * price.monthly)} a month` },
    { label: `Or yearly: pay ${YEARLY_MONTHS_CHARGED} months, use 12`, value: `${rupees(EXAMPLE_STUDENTS * price.yearly)} a year` },
  ];
  return (
    <section aria-labelledby="price-title" className="bg-white">
      <Container className="grid grid-cols-1 items-center gap-10 py-10 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div className="flex flex-col gap-5">
          <h2 id="price-title" className="text-4xl font-extrabold tracking-tight text-sapphire sm:text-5xl">
            From {rupees(price.monthly)} a student a month
          </h2>
          <p className="max-w-xl text-lg text-slate/80">You pay for the students enrolled and nothing for staff or parents. Setup and training are free, and you can leave at any time.</p>
          <Link
            href="/pricing"
            className="inline-flex min-h-[44px] w-fit items-center gap-2 font-bold text-royal underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
          >
            Compare the plans <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
        <div className="rounded-3xl border border-slate/10 bg-off-white p-6 sm:p-8">
          <h3 className="text-lg font-extrabold text-slate">
            A school of {EXAMPLE_STUDENTS} students on {cheapest.name}
          </h3>
          <dl className="mt-4 flex flex-col divide-y divide-slate/10">
            {rows.map((r) => (
              <div key={r.label} className="flex items-baseline justify-between gap-4 py-3 sm:py-4">
                <dt className="min-w-0 text-slate/80">{r.label}</dt>
                <dd className="shrink-0 whitespace-nowrap text-base font-extrabold text-slate sm:text-xl">{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-sm text-slate/70">WhatsApp messages are billed by Meta at its own rate.</p>
        </div>
      </Container>
    </section>
  );
}
