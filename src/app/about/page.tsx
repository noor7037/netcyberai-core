import Image from 'next/image';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { CTASection } from '@/components/home/CTASection';
import { founder as founderEntry, type Founder } from '@/content/team';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { companyName, companyUrl, contactEmail, displayPhone, focusAppName, productName, studentAppName, teacherAppName, telLink } from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.about);

const PARTS = [
  { name: productName, who: 'The school office and the principal', line: 'One record of each child: admission, attendance, fees, exams and certificates.' },
  { name: teacherAppName, who: 'Teachers', line: 'The same record on a phone: mark, teach, set homework and check copies.' },
  { name: studentAppName, who: 'Children and parents', line: `A tutor, chapters and a parent area for any family, with ${focusAppName} to keep games closed until the study is done.` },
];

const PROMISES = [
  { title: 'We say what is not ready', detail: 'Each product page lists what works today, what waits for your WhatsApp number and what is not built.' },
  { title: 'We do not borrow trust', detail: 'You will find no customer names, reviews or results here until a real school has them and agrees to share them.' },
  { title: 'The price is on the site', detail: 'The same price for everyone who reads it. If we agree a different one with your school, it is written down.' },
  { title: 'Children are never ranked', detail: 'Not in a list, not on a card, not in a message. A child is compared only with their own past.' },
  { title: 'Your data stays yours', detail: 'You can download the main records any day, and leave when you like.' },
];

function FounderCard({ person }: { person: Founder }) {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <Image src={person.photo} alt={person.name} width={160} height={160} className="h-40 w-40 shrink-0 rounded-3xl object-cover" />
      <div>
        <p className="text-lg leading-relaxed text-slate">{person.words}</p>
        <p className="mt-3 font-bold text-slate">{person.name}</p>
        <p className="text-sm text-slate/70">{person.role}</p>
      </div>
    </div>
  );
}

export default function AboutPage() {
  const founder = founderEntry as Founder | null;
  return (
    <>
      <PageTop
        label="About us"
        title="A school knows a lot about a child. Too little of it reaches home."
        lead={`The teacher knows what was taught today. The office knows who was absent. The parent asks at dinner and hears “nothing”. ${productName} exists to join them.`}
        actions={
          <>
            <Button href="/book-demo" variant="secondary">
              Book a demo
            </Button>
            <QuietLink href="/product-tour">Look inside</QuietLink>
          </>
        }
      />

      <section aria-labelledby="parts-title" className="bg-white">
        <Container className="py-16">
          <h2 id="parts-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Three parts, one record
          </h2>
          <dl className="mt-6 divide-y divide-slate/10 border-y border-slate/10">
            {PARTS.map((p) => (
              <div key={p.name} className="grid grid-cols-1 gap-1 py-6 md:grid-cols-3 md:gap-8">
                <dt>
                  <span className="block text-xl font-extrabold text-slate">{p.name}</span>
                  <span className="text-sm text-slate/70">{p.who}</span>
                </dt>
                <dd className="text-slate md:col-span-2 md:text-lg">{p.line}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 max-w-2xl text-slate">When a school and a family both use them, a one-time code from the office joins the two. Until then each works by itself.</p>
        </Container>
      </section>

      <section aria-labelledby="promise-title" className="bg-off-white">
        <Container className="py-16">
          <h2 id="promise-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            What we promise
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
            {PROMISES.map((p) => (
              <li key={p.title} className="border-t border-slate/15 pt-5">
                <h3 className="text-lg font-bold text-slate">{p.title}</h3>
                <p className="mt-2 text-slate">{p.detail}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="who-title" className="bg-white">
        <Container reading className="py-16">
          <h2 id="who-title" className="mb-5 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Who is behind it
          </h2>
          {founder ? <FounderCard person={founder} /> : null}
          <p className={`text-lg leading-relaxed text-slate ${founder ? 'mt-8' : ''}`}>
            {productName} is made by{' '}
            <a href={companyUrl} className="font-semibold text-royal underline">
              {companyName}
            </a>
            , a small technology company that works from Palwal and Gurugram in Haryana. We build it, we set it up with each school, and we answer the phone.
          </p>
          <p className="mt-4 text-slate">We are at the start. The app runs on test schools today, and we are looking for the first schools to begin with.</p>
          <p className="mt-6 text-slate">
            <a href={telLink()} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
              {displayPhone()}
            </a>
            <span aria-hidden="true" className="mx-3 text-slate/50">
              ·
            </span>
            <a href={`mailto:${contactEmail}`} className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
              {contactEmail}
            </a>
          </p>
        </Container>
      </section>
      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.about)) }} />
    </>
  );
}
