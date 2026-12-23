import type { Metadata } from 'next';
import { Container } from '@/components/ui/Container';
import {
  brandTagline,
  companyAddress,
  companyName,
  companyTagline,
  companyUrl,
  companyContactEmail,
  focusAppName,
  focusTagline,
  productName,
  siteLanguage,
  siteUrl,
  studentAppName,
  teacherAppName,
  whatsappLink,
} from '@/lib/site-config';
import { companySocialChannels } from '@/lib/social-profiles';

// NetCyberAI's own home (C602; rewritten by the founder's brief, C605): netcyberai.com/ redirects here. The company
// leads with how it works, a result agreed first and paid for after it is delivered, then every line of work (AI
// products and custom solutions, automation, network consulting and projects, on-demand IT people, job-oriented
// programmes, B2B and vendor work), then its own products. It has its own header and footer; the SchoolingRoot chrome
// steps aside on this path. Not in SchoolingRoot's sitemap: its address is netcyberai.com.
const TITLE = `${companyName}: AI, automation and IT, paid after results`;
const DESCRIPTION = `${companyName} builds AI products, custom solutions and automation for businesses, schools and institutions. Tell us what you need; you pay once it works.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: companyUrl, languages: { [siteLanguage]: companyUrl } },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: companyUrl,
    siteName: companyName,
    type: 'website',
    locale: 'en_IN',
    images: [
      {
        url: new URL('/og/company', companyUrl).toString(),
        width: 1200,
        height: 630,
        alt: TITLE,
      },
    ],
  },
  icons: { icon: '/brand/netcyberai-mark.svg' },
};

// How every engagement runs: the founder's philosophy, in four plain steps.
const STEPS = [
  { title: 'Tell us what you need', body: 'In plain words: the problem, and the result you want to see.' },
  { title: 'We agree the result', body: 'What done looks like, written down before any work starts.' },
  { title: 'We build it', body: 'Designed around that result, with you seeing progress as it happens.' },
  { title: 'You pay after it works', body: 'No money before the result. When it delivers, you pay.' },
] as const;

// Every line of work, as the founder named them (C605).
const SERVICES = [
  {
    title: 'AI products and custom solutions',
    body: 'Software and AI products built around your result, for businesses, schools, hospitals and institutions of any size.',
    tone: 'from-electric to-violet',
  },
  {
    title: 'Automation',
    body: 'The repeated work in your day handed to software and AI agents: workflows, reports, follow-ups and integrations.',
    tone: 'from-grape to-coral',
  },
  {
    title: 'Network consulting and projects',
    body: 'Network design, set-up and troubleshooting, as a consultant or as a freelance project with a clear scope.',
    tone: 'from-cyan to-electric',
  },
  {
    title: 'On-demand IT people',
    body: 'Skilled IT professionals for your team when you need them, on our payroll.',
    tone: 'from-leaf to-turquoise',
  },
  {
    title: 'Job-oriented programmes',
    body: 'Hands-on programmes in AI automation, networking and cybersecurity, for freshers and for experienced professionals.',
    tone: 'from-tangerine to-sunshine',
  },
  {
    title: 'B2B and vendor work',
    body: 'A defined piece of IT work for your business, delivered by us as your partner or vendor.',
    tone: 'from-violet to-electric',
  },
] as const;

// The lines of work that circle the mark in the hero.
const ORBIT = ['AI products', 'Automation', 'Networking', 'Cybersecurity', 'IT people', 'Training'] as const;

const APPS = [
  { name: productName, icon: '/brand/schoolingroot-icon.svg', who: 'The principal and the school office' },
  { name: teacherAppName, icon: '/brand/teacherroot-icon.svg', who: 'Teachers' },
  { name: studentAppName, icon: '/brand/topperroot-icon.svg', who: 'Students and parents' },
  { name: focusAppName, icon: '/brand/focuslock-icon.svg', who: focusTagline },
] as const;

function Mark({ className }: { className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark; next/image adds nothing
  return <img src="/brand/netcyberai-mark.svg" alt="" width={40} height={40} className={className} />;
}

// The hero's picture: the NetCyberAI mark with its six lines of work circling it. The ring turns slowly and each label
// turns back so it stays upright; with reduced motion everything stands still (globals.css, .nca-orbit).
function Orbit() {
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[26rem]">
      <div className="absolute inset-[12%] rounded-full border border-off-white/15" />
      <div className="absolute inset-[26%] rounded-full bg-gradient-to-br from-cyan/25 via-violet/20 to-tangerine/20 blur-2xl" />
      <Mark className="absolute left-1/2 top-1/2 h-[44%] w-[44%] -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl" />
      <div className="nca-orbit absolute inset-0">
        {ORBIT.map((label, i) => {
          const angle = (i / ORBIT.length) * 2 * Math.PI - Math.PI / 2;
          const x = 50 + 38 * Math.cos(angle);
          const y = 50 + 38 * Math.sin(angle);
          return (
            <span key={label} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
              <span className="nca-orbit-label block whitespace-nowrap rounded-full border border-off-white/20 bg-midnight/80 px-3 py-1.5 text-xs font-bold text-off-white shadow-lg backdrop-blur sm:text-sm">
                {label}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function CompanyPage() {
  return (
    <div className="bg-off-white text-slate">
      <header className="sticky top-0 z-50 border-b border-slate/10 bg-white/95 backdrop-blur">
        <Container className="flex min-h-[64px] items-center justify-between gap-4">
          <a href="#top" className="flex min-h-[44px] items-center gap-2 text-xl font-extrabold tracking-tight text-sapphire">
            <Mark className="h-10 w-10" />
            <span>
              NetCyber<span className="bg-gradient-to-r from-cyan via-electric to-grape bg-clip-text text-transparent">AI</span>
            </span>
          </a>
          <nav aria-label={companyName} className="flex items-center gap-1 text-sm font-semibold">
            <a href="#how" className="hidden min-h-[44px] items-center rounded-lg px-3 hover:bg-slate/5 sm:inline-flex">
              How we work
            </a>
            <a href="#services" className="hidden min-h-[44px] items-center rounded-lg px-3 hover:bg-slate/5 sm:inline-flex">
              Services
            </a>
            <a href="#products" className="hidden min-h-[44px] items-center rounded-lg px-3 hover:bg-slate/5 md:inline-flex">
              Products
            </a>
            <a href="#contact" className="inline-flex min-h-[44px] items-center rounded-lg bg-sapphire px-4 text-white hover:bg-midnight">
              Contact us
            </a>
          </nav>
        </Container>
      </header>

      <section id="top" className="relative overflow-hidden bg-midnight text-off-white">
        <div aria-hidden="true" className="nca-spectrum-bar h-1" />
        <Container className="grid grid-cols-1 items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.25fr_1fr]">
          <div className="flex min-w-0 flex-col gap-6">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan">{companyTagline}</p>
            <h1 className="text-balance text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              Tell us the result you need. We build it. You pay after it works.
            </h1>
            <p className="max-w-2xl text-lg text-off-white/85">
              {companyName} builds AI products, custom solutions and automation for businesses, schools and institutions in
              every sector. Everything is designed around the outcome you need, we prove each system working before
              handover, and we do not ask for money before the result.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappLink(`Hi ${companyName}, here is what I need: `)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center rounded-xl bg-tangerine px-6 font-bold text-slate hover:brightness-105"
              >
                Tell us what you need
              </a>
              <a href="#how" className="inline-flex min-h-[48px] items-center rounded-xl border border-off-white/40 px-6 font-bold hover:bg-off-white/10">
                How we work
              </a>
            </div>
          </div>
          <Orbit />
        </Container>
      </section>

      <section id="how" aria-labelledby="how-title" className="bg-white">
        <Container className="flex flex-col gap-10 py-16 lg:py-20">
          <div className="flex max-w-3xl flex-col gap-3">
            <h2 id="how-title" className="text-3xl font-extrabold tracking-tight text-sapphire sm:text-4xl">
              Pay after the result. That is how we work.
            </h2>
            <p className="text-lg text-slate/80">
              We commit to an outcome, not to hours. You see it working before you pay, so the risk is ours, not yours.
            </p>
          </div>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex flex-col gap-2 rounded-3xl border border-slate/10 bg-off-white p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-electric to-violet text-lg font-extrabold text-white">
                  {i + 1}
                </span>
                <h3 className="text-lg font-extrabold text-sapphire">{s.title}</h3>
                <p className="text-sm text-slate/80">{s.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section id="services" aria-labelledby="services-title" className="bg-off-white">
        <Container className="flex flex-col gap-10 py-16 lg:py-20">
          <div className="flex max-w-3xl flex-col gap-3">
            <h2 id="services-title" className="text-3xl font-extrabold tracking-tight text-sapphire sm:text-4xl">
              What we do
            </h2>
            <p className="text-lg text-slate/80">One partner for the AI, the automation, the network and the people behind them.</p>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => (
              <li key={s.title} className="flex flex-col gap-3 overflow-hidden rounded-3xl border border-slate/10 bg-white">
                <span aria-hidden="true" className={`h-1.5 bg-gradient-to-r ${s.tone}`} />
                <div className="flex flex-1 flex-col gap-3 px-6 pb-6 pt-3">
                  <h3 className="text-xl font-extrabold text-sapphire">{s.title}</h3>
                  <p className="flex-1 text-slate/80">{s.body}</p>
                  <a
                    href={whatsappLink(`Hi ${companyName}, I would like to talk about ${s.title.toLowerCase()}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-fit items-center font-bold text-royal underline-offset-4 hover:underline"
                  >
                    Ask about this
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="products" aria-labelledby="products-title" className="bg-white">
        <Container className="flex flex-col gap-10 py-16 lg:py-20">
          <div className="flex max-w-3xl flex-col gap-3">
            <h2 id="products-title" className="text-3xl font-extrabold tracking-tight text-sapphire sm:text-4xl">
              Products we have built
            </h2>
            <p className="text-lg text-slate/80">
              {productName}, {brandTagline.charAt(0).toLowerCase() + brandTagline.slice(1)}, and {focusAppName}, which keeps a
              child&apos;s phone on learning first.
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {APPS.map((a) => (
              <li key={a.name} className="flex flex-col items-center gap-3 rounded-3xl border border-slate/10 bg-off-white p-6 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector app icon */}
                <img src={a.icon} alt="" width={96} height={96} className="h-24 w-24" />
                <p className="text-lg font-extrabold text-sapphire">{a.name}</p>
                <p className="text-sm text-slate/75">{a.who}</p>
              </li>
            ))}
          </ul>
          <a href={siteUrl} className="inline-flex min-h-[48px] w-fit items-center rounded-xl bg-sapphire px-6 font-bold text-white hover:bg-midnight">
            See {productName} at schoolingroot.com
          </a>
        </Container>
      </section>

      <section id="contact" aria-labelledby="contact-title" className="bg-sapphire text-off-white">
        <Container className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <h2 id="contact-title" className="text-3xl font-extrabold sm:text-4xl">
              Just tell us what you want.
            </h2>
            <p className="max-w-xl text-lg text-off-white/85">
              Describe the problem and the result you are after. We come back with how we would build it, and you pay once it
              delivers.
            </p>
          </div>
          <ul className="flex flex-col gap-2 text-lg">
            <li>
              <a
                href={whatsappLink(`Hi ${companyName}, here is what I need: `)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center rounded-xl bg-tangerine px-6 font-bold text-slate hover:brightness-105"
              >
                Message us on WhatsApp
              </a>
            </li>
            <li>
              Email:{' '}
              <a
                href={`mailto:${companyContactEmail}`}
                className="inline-flex min-h-[44px] items-center font-bold underline underline-offset-4"
              >
                {companyContactEmail}
              </a>
            </li>
            {companySocialChannels.map((ch) => (
              <li key={ch.url}>
                {ch.label}:{' '}
                <a
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center font-bold underline underline-offset-4"
                >
                  {ch.handle}
                </a>
              </li>
            ))}
            <li className="text-off-white/85">{companyAddress}</li>
          </ul>
        </Container>
      </section>

      <footer className="bg-midnight text-off-white/80">
        <Container className="flex flex-col gap-3 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <Mark className="h-6 w-6" />© {new Date().getFullYear()} {companyName}. {productName} and {focusAppName} are products of{' '}
            {companyName}.
          </p>
          <p className="flex flex-wrap gap-4">
            {companySocialChannels.map((ch) => (
              <a
                key={ch.url}
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center hover:underline"
              >
                {ch.label}
              </a>
            ))}
            <a href={`${siteUrl}/privacy`} className="inline-flex min-h-[44px] items-center hover:underline">
              Privacy
            </a>
            <a href={`${siteUrl}/terms`} className="inline-flex min-h-[44px] items-center hover:underline">
              Terms
            </a>
          </p>
        </Container>
      </footer>
    </div>
  );
}
