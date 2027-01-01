import { FaqSection } from '@/components/content/FaqSection';
import { HowItWorks } from '@/components/home/HowItWorks';
import { EnquiryForm } from '@/components/marketing/EnquiryForm';
import { Container } from '@/components/ui/Container';
import { FlowStepper, type Step } from '@/components/visual/FlowStepper';
import { Icon, type IconName } from '@/components/visual/Icons';
import { SectionHeading } from '@/components/visual/Primitives';
import { BOOK_DEMO_FAQS } from '@/content/faqs';
import { tones, type Tone } from '@/lib/semantic';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { contactEmail, displayPhone, telLink, whatsappLink } from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.bookDemo);

// The one page for a school that wants to talk to us. /get-started and /start-pilot redirect here (next.config.js), so
// the form comes first, and the pilot keeps its own section (#pilot).

// The second promise is the confirmation email's own (src/lib/email/templates.ts, lead_received).
const NEXT = [
  'A person from our team reads your request.',
  'We call or WhatsApp you within one working day, or on the day you pick.',
  'We fix a time and show you SchoolingRoot, on a video call or at your school.',
];

const TALK: { icon: IconName; label: string; href: string; external?: boolean }[] = [
  { icon: 'chat', label: 'WhatsApp us', href: whatsappLink('Hi, I would like a demo of SchoolingRoot for my school.'), external: true },
  { icon: 'phone', label: `Call ${displayPhone()}`, href: telLink() },
  { icon: 'mail', label: contactEmail, href: `mailto:${contactEmail}` },
];

// Each step maps to a mechanism in the product today: this form, the validate-then-commit CSV import
// (src/lib/import/run-import.ts), the pending_consent default, and the WhatsApp send-gate's pilot_allow_outbound (false
// for every new school, src/lib/whatsapp/gate.ts).
const PILOT_STEPS: Step[] = [
  { title: 'Agree the plan', detail: 'Which classes, which parts of SchoolingRoot, and what you want to see.' },
  { title: 'Import and check', detail: 'Every row is checked first. Rows with a mistake are shown to you, never saved.' },
  { title: 'Record consent', detail: 'A student stays in pending consent until a guardian’s consent is recorded.' },
  { title: 'Switch on WhatsApp', detail: 'Messages to parents start off for every school. You say when they start.' },
  { title: 'Review together', detail: 'Look at what changed, then decide whether to add more classes.' },
];
const STEP_TONES: Tone[] = ['trust', 'trust', 'trust', 'trust', 'trust'];
const STEP_ICONS: IconName[] = ['users', 'check', 'shield', 'chat', 'chart'];

const GUARDRAILS: { title: string; body: string; icon: IconName }[] = [
  { title: 'Nothing is sent by surprise', body: 'Every new school starts with WhatsApp to parents blocked at one gate. It opens only when you are ready.', icon: 'lock' },
  { title: 'No new app for updates', body: 'Parents get the school’s updates on WhatsApp, which they already use.', icon: 'parent' },
  { title: 'Your records stay separate', body: 'The database keeps each school’s records apart from every other school’s, from the first import.', icon: 'shield' },
  { title: 'You decide what comes next', body: 'Starting small is not a contract to roll out everywhere. You see the results first.', icon: 'check' },
];

export default function BookDemoPage() {
  return (
    <>
      <section aria-labelledby="bookdemo-title" className="relative overflow-hidden bg-midnight text-white">
        <div aria-hidden="true" className="nca-mesh-dark absolute inset-0" />
        <div aria-hidden="true" className="nca-spectrum-bar absolute inset-x-0 top-0 h-1" />
        <Container className="relative grid grid-cols-1 gap-6 pb-12 pt-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-x-16 lg:gap-y-10 lg:py-16 xl:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
          <div className="flex flex-col gap-3 lg:gap-5 lg:self-end">
            <h1 id="bookdemo-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Book a free demo for your school
            </h1>
            <p className="max-w-2xl text-base opacity-90 lg:text-lg">
              Share your name, your WhatsApp number and your school. A person from our team calls you, listens to how your school works today, and shows you
              SchoolingRoot around your own questions. The demo is free, and you can start with just a few classes.
            </p>
          </div>

          <div id="demo-form" className="scroll-mt-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <EnquiryForm kind="demo" />
          </div>

          <div className="flex flex-col gap-8 pt-4 lg:col-start-1 lg:row-start-2 lg:pt-0">
            <div className="flex flex-col gap-4">
              <h2 className="text-lg font-bold">What happens next</h2>
              <ol className="flex max-w-xl flex-col gap-3">
                {NEXT.map((line, i) => (
                  <li key={line} className="flex gap-3">
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/40 text-sm font-bold">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 opacity-90">{line}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">Rather talk to us now?</h2>
              <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {TALK.map((c) => (
                  <li key={c.icon}>
                    <a
                      href={c.href}
                      {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className="inline-flex min-h-[48px] w-full items-center gap-3 whitespace-nowrap rounded-full border border-white/40 px-5 font-semibold hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Icon name={c.icon} className="h-5 w-5 shrink-0" />
                      {c.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      <section id="pilot" aria-labelledby="pilot-title" className="scroll-mt-24 bg-off-white">
        <Container className="flex flex-col gap-10 py-16">
          <SectionHeading
            id="pilot-title"
            eyebrow="Start small"
            tone="trust"
            title="Start with a few classes"
            lead="Not ready for the whole school? Try SchoolingRoot with a few classes, your own staff and your own parents. Ask for it in the form above, and a person guides you through these five steps."
          />
          <FlowStepper steps={PILOT_STEPS} tones={STEP_TONES} icons={STEP_ICONS} />
          <div className="flex flex-col gap-5">
            <h3 className="text-xl font-extrabold text-slate">What stays safe while you try it</h3>
            <ul className="grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
              {GUARDRAILS.map((g) => (
                <li key={g.title} className="flex gap-4">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tones.trust.soft}`}>
                    <Icon name={g.icon} className="h-5 w-5" />
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="font-bold text-slate">{g.title}</span>
                    <span className="text-sm text-slate/80">{g.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <HowItWorks id="book-demo-steps" tint="white" ctas={false} />
      <FaqSection id="book-demo-faq" items={BOOK_DEMO_FAQS} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.bookDemo)) }} />
    </>
  );
}
