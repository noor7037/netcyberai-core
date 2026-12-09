import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import {
  brandSlogan,
  brandTagline,
  companyAddress,
  companyName,
  companyTagline,
  companyUrl,
  focusAppName,
  focusTagline,
  companyContactEmail,
  productName,
  siteLanguage,
  siteUrl,
  studentAppName,
  teacherAppName,
  whatsappLink,
} from "@/lib/site-config";

// NetCyberAI's own home (C602): netcyberai.com/ redirects here (next.config.js). The company's page leads with its
// product, SchoolingRoot, and lists the other work with a way to ask. It has its own header and footer; the
// SchoolingRoot site chrome steps aside on this path. Not in SchoolingRoot's sitemap: its address is netcyberai.com.
const TITLE = `${companyName}: AI products for schools and businesses`;
const DESCRIPTION =
  `${companyName} builds ${productName}, a truly AI-powered schooling ecosystem for Indian schools, and offers AI and IT solutions, training, and vendor work.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: companyUrl, languages: { [siteLanguage]: companyUrl } },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: companyUrl,
    siteName: companyName,
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: new URL("/og/company", companyUrl).toString(),
        width: 1200,
        height: 630,
        alt: TITLE,
      },
    ],
  },
  icons: { icon: "/brand/netcyberai-mark.svg" },
};

const APPS = [
  {
    name: productName,
    icon: "/brand/schoolingroot-icon.svg",
    who: "For the principal and the school office",
  },
  {
    name: teacherAppName,
    icon: "/brand/teacherroot-icon.svg",
    who: "For teachers",
  },
  {
    name: studentAppName,
    icon: "/brand/topperroot-icon.svg",
    who: "For students and parents",
  },
] as const;

const SERVICES = [
  {
    title: "AI and IT solutions",
    body: "Software, automation and AI built for schools, hospitals and growing businesses.",
  },
  {
    title: "Training",
    body: "Hands-on courses in networking, cyber security and AI, for teams and for individuals.",
  },
  {
    title: "IT staffing",
    body: "Skilled IT people placed with your team, on our payroll.",
  },
  {
    title: "Project and vendor work",
    body: "A defined piece of IT work, delivered by us as your vendor.",
  },
] as const;

function Mark({ className }: { className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark; next/image adds nothing
  return (
    <img
      src="/brand/netcyberai-mark.svg"
      alt=""
      width={40}
      height={40}
      className={className}
    />
  );
}

export default function CompanyPage() {
  return (
    <div className="bg-off-white text-slate">
      <header className="sticky top-0 z-50 border-b border-slate/10 bg-white/95 backdrop-blur">
        <Container className="flex min-h-[64px] items-center justify-between gap-4">
          <a
            href="#top"
            className="flex min-h-[44px] items-center gap-2 text-xl font-extrabold tracking-tight text-sapphire"
          >
            <Mark className="h-10 w-10" />
            <span>
              NetCyber
              <span className="bg-gradient-to-r from-cyan via-electric to-grape bg-clip-text text-transparent">AI</span>
              <sup className="ml-0.5 text-[0.5em] font-bold text-slate/70">TM</sup>
            </span>
          </a>
          <nav
            aria-label={companyName}
            className="flex items-center gap-1 text-sm font-semibold"
          >
            <a
              href={siteUrl}
              className="hidden min-h-[44px] items-center rounded-lg px-3 hover:bg-slate/5 sm:inline-flex"
            >
              {productName}
            </a>
            <a
              href="#focus-lock"
              className="hidden min-h-[44px] items-center rounded-lg px-3 hover:bg-slate/5 md:inline-flex"
            >
              {focusAppName}
            </a>
            <a
              href="#services"
              className="hidden min-h-[44px] items-center rounded-lg px-3 hover:bg-slate/5 sm:inline-flex"
            >
              Services
            </a>
            <a
              href="#contact"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-sapphire px-4 text-white hover:bg-midnight"
            >
              Contact us
            </a>
          </nav>
        </Container>
      </header>

      <section
        id="top"
        className="relative overflow-hidden bg-midnight text-off-white"
      >
        <div aria-hidden="true" className="nca-spectrum-bar h-1" />
        <Container className="grid grid-cols-1 items-center gap-10 py-16 sm:py-24 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex min-w-0 flex-col gap-6">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan">
              {companyName} · {companyTagline}
            </p>
            <h1 className="max-w-3xl text-balance text-4xl font-extrabold leading-tight sm:text-5xl">
              We build AI products for schools, and IT solutions for businesses.
            </h1>
            <p className="max-w-2xl text-lg text-off-white/85">
              {companyName} builds {productName}, a truly AI-powered schooling
              ecosystem for Indian schools, their office staff, {teacherAppName}{" "}
              for teachers, and {studentAppName} for students and parents,
              alongside {focusAppName} to keep learning first on phones, plus
              practical AI automation, IT staffing, and training for businesses.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={siteUrl}
                className="inline-flex min-h-[48px] items-center rounded-xl bg-tangerine px-6 font-bold text-slate hover:brightness-105"
              >
                Visit {productName}
              </a>
              <a
                href="#contact"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-off-white/40 px-6 font-bold hover:bg-off-white/10"
              >
                Talk to us
              </a>
            </div>
          </div>
          <a
            href={siteUrl}
            aria-label={`Visit ${productName}`}
            className="mx-auto hidden max-w-sm lg:block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark */}
            <img
              src="/brand/schoolingroot-mark.svg"
              alt=""
              width={1200}
              height={1100}
              className="h-auto w-full"
            />
          </a>
        </Container>
      </section>

      <section aria-labelledby="product" className="bg-white">
        <Container className="grid grid-cols-1 items-center gap-12 py-16 lg:grid-cols-[1fr_1.1fr] lg:py-24">
          <div className="flex min-w-0 flex-col gap-5">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald">
              Our product
            </p>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark */}
              <img
                src="/brand/schoolingroot-mark.svg"
                alt=""
                width={72}
                height={66}
                className="h-16 w-auto"
              />
              <h2
                id="product"
                className="text-4xl font-extrabold tracking-tight text-sapphire"
              >
                Schooling<span className="text-emerald">Root</span>
              </h2>
            </div>
            <p className="text-xl font-bold text-slate">{brandTagline}</p>
            <p className="text-lg text-slate/80">{brandSlogan}</p>
            <p className="max-w-xl text-slate/80">
              One system for the whole school: the office and the principal,
              every teacher, and every family, with AI doing the routine work
              and WhatsApp carrying the news home.
            </p>
            <a
              href={siteUrl}
              className="inline-flex min-h-[48px] w-fit items-center rounded-xl bg-sapphire px-6 font-bold text-white hover:bg-midnight"
            >
              See {productName} at schoolingroot.com
            </a>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {APPS.map((app) => (
              <li
                key={app.name}
                className="flex flex-col items-center gap-3 rounded-3xl border border-slate/10 bg-off-white p-6 text-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector app icon */}
                <img
                  src={app.icon}
                  alt=""
                  width={112}
                  height={112}
                  className="h-28 w-28"
                />
                <p className="text-lg font-extrabold text-sapphire">
                  {app.name}
                </p>
                <p className="text-sm text-slate/75">{app.who}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="focus-lock" aria-labelledby="focus-title" className="bg-midnight text-off-white">
        <Container className="grid grid-cols-1 items-center gap-10 py-16 md:grid-cols-[auto_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector app icon */}
          <img src="/brand/focuslock-icon.svg" alt="" width={176} height={176} className="mx-auto h-40 w-40 md:h-44 md:w-44" />
          <div className="flex min-w-0 flex-col gap-4">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan">Also our product</p>
            <h2 id="focus-title" className="text-4xl font-extrabold tracking-tight">{focusAppName}</h2>
            <p className="text-xl font-bold text-sunshine">{focusTagline}</p>
            <p className="max-w-2xl text-off-white/85">
              An Android app the parent sets up on the child&apos;s phone: distracting apps stay locked until the
              day&apos;s learning in {studentAppName} is done.
            </p>
            <a
              href={`${siteUrl}/products/focus-lock`}
              className="inline-flex min-h-[48px] w-fit items-center rounded-xl bg-tangerine px-6 font-bold text-slate hover:brightness-105"
            >
              See {focusAppName}
            </a>
          </div>
        </Container>
      </section>

      <section
        id="services"
        aria-labelledby="services-title"
        className="bg-off-white"
      >
        <Container className="flex flex-col gap-8 py-16">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-grape">
              Also from {companyName}
            </p>
            <h2
              id="services-title"
              className="text-3xl font-extrabold text-sapphire"
            >
              Services
            </h2>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <li
                key={s.title}
                className="flex flex-col gap-3 rounded-2xl border border-slate/10 bg-white p-6"
              >
                <h3 className="text-lg font-bold text-sapphire">{s.title}</h3>
                <p className="flex-1 text-sm text-slate/80">{s.body}</p>
                <a
                  href={whatsappLink(
                    `Hi ${companyName}, I would like to know more about ${s.title.toLowerCase()}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-fit items-center font-bold text-royal underline-offset-4 hover:underline"
                >
                  Ask about this
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section
        id="contact"
        aria-labelledby="contact-title"
        className="bg-sapphire text-off-white"
      >
        <Container className="flex flex-col gap-6 py-16">
          <h2 id="contact-title" className="text-3xl font-extrabold">
            Contact us
          </h2>
          <ul className="flex flex-col gap-2 text-lg">
            <li>
              Email:{" "}
              <a
                href={`mailto:${companyContactEmail}`}
                className="inline-flex min-h-[44px] items-center font-bold underline underline-offset-4"
              >
                {companyContactEmail}
              </a>
            </li>
            <li>
              <a
                href={whatsappLink(
                  `Hi ${companyName}, I would like to talk to you.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center font-bold underline underline-offset-4"
              >
                Message us on WhatsApp
              </a>
            </li>
            <li className="text-off-white/85">{companyAddress}</li>
          </ul>
        </Container>
      </section>

      <footer className="bg-midnight text-off-white/80">
        <Container className="flex flex-col gap-3 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <Mark className="h-6 w-6" />© {new Date().getFullYear()}{" "}
            {companyName}. {productName} and {focusAppName} are products of {companyName}.
          </p>
          <p className="flex gap-4">
            <a
              href={`${siteUrl}/privacy`}
              className="inline-flex min-h-[44px] items-center hover:underline"
            >
              Privacy
            </a>
            <a
              href={`${siteUrl}/terms`}
              className="inline-flex min-h-[44px] items-center hover:underline"
            >
              Terms
            </a>
          </p>
        </Container>
      </footer>
    </div>
  );
}
