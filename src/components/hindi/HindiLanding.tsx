import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { plans, YEARLY_MONTHS_CHARGED } from '@/content/pricing';
import { breadcrumbListJsonLd, serializeJsonLd, type PageMetaInput } from '@/lib/seo';

// The Hindi landing pages (C663): one honest page per Hindi search a principal types, in plain spoken Hindi.
// Every fact here is one the English pages already state; WhatsApp is described as starting only once the
// school's own WhatsApp number is approved, because that is where it stands today (src/content/pricing.ts).

export interface HindiSection {
  heading: string;
  items: readonly string[];
}

export interface HindiLandingProps {
  meta: PageMetaInput;
  h1: string;
  lead: string;
  sections: readonly HindiSection[];
  note: string;
  englishHref: string;
  englishLabel: string;
}

const PLAN_HI: Record<string, string> = {
  starter: 'रोज़ की ज़रूरी चीज़ें: छात्रों का रिकॉर्ड, हाज़िरी, होमवर्क, फीस और UPI, परीक्षा और रिपोर्ट कार्ड',
  growth: 'पूरा स्कूल ऑफ़िस: इसके साथ प्रिंसिपल डैशबोर्ड, एडमिशन, प्रमाणपत्र, शिक्षक की छुट्टी पर बदली',
  compass: 'AI और समय रहते चेतावनी: इसके साथ Early Warning और School Health Auditor',
};

export function HindiLanding({ meta, h1, lead, sections, note, englishHref, englishLabel }: HindiLandingProps) {
  const paid = plans.filter((p) => p.price && PLAN_HI[p.id]);
  const freeMonthsYearly = 12 - YEARLY_MONTHS_CHARGED;

  return (
    <div lang="hi">
      <section aria-labelledby="hi-title" className="relative overflow-hidden bg-midnight text-white">
        <div aria-hidden="true" className="nca-mesh-dark absolute inset-0" />
        <div aria-hidden="true" className="nca-spectrum-bar absolute inset-x-0 top-0 h-1" />
        <Container className="relative flex flex-col gap-5 py-16 lg:py-20">
          <h1 id="hi-title" className="max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            {h1}
          </h1>
          <p className="max-w-3xl text-lg leading-relaxed text-off-white/90">{lead}</p>
          <div className="flex flex-wrap gap-3">
            <Button href="/start-pilot" variant="secondary">
              पहला महीना मुफ़्त शुरू करें
            </Button>
            <Button href="/product-tour" variant="outlineLight">
              प्रोडक्ट टूर देखें
            </Button>
          </div>
          <p className="text-base text-off-white/90">
            <Link href={englishHref} lang="en" className="inline-flex min-h-[44px] items-center font-bold underline underline-offset-4">
              {englishLabel}
            </Link>
          </p>
        </Container>
      </section>

      <section aria-label="क्या-क्या होता है" className="bg-white">
        <Container className="grid gap-8 py-16 md:grid-cols-2">
          {sections.map((s) => (
            <div key={s.heading} className="flex flex-col gap-3">
              <h2 className="text-2xl font-extrabold text-sapphire">{s.heading}</h2>
              <ul className="flex flex-col gap-2 text-lg leading-relaxed text-slate">
                {s.items.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden="true" className="mt-3 h-2 w-2 shrink-0 rounded-full bg-tangerine-deep" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="rounded-2xl border border-sapphire/20 bg-off-white p-5 text-base leading-relaxed text-slate md:col-span-2">
            {note}
          </p>
        </Container>
      </section>

      <section aria-labelledby="hi-price" className="bg-off-white">
        <Container className="flex flex-col gap-6 py-16">
          <h2 id="hi-price" className="text-3xl font-extrabold text-sapphire">
            कीमत
          </h2>
          <p className="max-w-3xl text-lg leading-relaxed text-slate">
            हर नामांकित छात्र के हिसाब से, हर महीने। पहला महीना मुफ़्त, पूरे फ़ीचर के साथ। सालाना लेने पर {freeMonthsYearly} महीने मुफ़्त।
            सेटअप फीस नहीं, और कभी भी बंद कर सकते हैं। मुफ़्त टूल बिना लॉगिन के, जितना चाहें।
          </p>
          <ul className="grid gap-4 md:grid-cols-3">
            {paid.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 rounded-2xl border border-slate/15 bg-white p-5">
                <span lang="en" className="text-xl font-extrabold text-sapphire">
                  {p.name}
                </span>
                <span className="text-2xl font-extrabold text-slate">
                  ₹{p.price?.monthly} <span className="text-base font-medium">प्रति छात्र / महीना</span>
                </span>
                <span className="text-base leading-relaxed text-slate/80">{PLAN_HI[p.id]}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Button href="/book-demo" variant="primary">
              डेमो बुक करें
            </Button>
            <Button href="/pricing" variant="outline">
              <span lang="en">Pricing</span>&nbsp;पेज पर पूरी जानकारी
            </Button>
          </div>
        </Container>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(meta)) }} />
    </div>
  );
}
