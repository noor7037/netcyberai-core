import { BrandWordmark } from '@/components/brand/BrandWordmark';
import Image from 'next/image';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { PrintButton } from '@/components/marketing/PrintButton';
import { Icon } from '@/components/visual/Icons';
import { products } from '@/content/catalog';
import { tones } from '@/lib/semantic';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { brandTagline, contactEmail, focusAppName, productName, siteUrl, studentAppName, teacherAppName, whatsappNumber } from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.brochure);

// The family of apps (C601, C603), shown with their own icons: who each one is for, in a line.
const APPS = [
  { name: productName, icon: '/brand/schoolingroot-icon.svg', who: 'The principal and the school office' },
  { name: teacherAppName, icon: '/brand/teacherroot-icon.svg', who: 'Every teacher, in one-minute steps' },
  { name: studentAppName, icon: '/brand/topperroot-icon.svg', who: 'Students and parents, at home' },
  { name: focusAppName, icon: '/brand/focuslock-icon.svg', who: 'Learning first on the child\u2019s phone' },
];

// Stills of four masterclass slides (C606), captured from public/showcase/schoolingroot-masterclass.html.
const STILLS = [
  { id: 'w10-dash', caption: 'The principal’s morning' },
  { id: 'w24-taught', caption: 'What was taught today, from the teacher' },
  { id: 'fam-s-home', caption: 'TopperRoot: what the child sees at home' },
  { id: 'wa-pay', caption: 'Fees paid inside the WhatsApp chat' },
];

const ROLES = [
  { role: 'Principal', value: 'School health, exceptions and teaching signals in one view.' },
  { role: 'Teacher', value: 'One Today screen for attendance, homework and the Pulse.' },
  { role: 'Student', value: 'An AI tutor that explains in their own language, with study chapters and spoken English.' },
  { role: 'Parent', value: 'A short WhatsApp update on what was taught, with one-tap replies.' },
  { role: 'Office', value: 'Admissions, certificates and compliance on the same record.' },
  { role: 'Finance', value: 'Dues, WhatsApp reminders with a UPI link, and receipts.' },
];

const PRINCIPLES = [
  'WhatsApp first. Parents need no app for school updates.',
  'Personal Best recognition, never a public ranking of teachers.',
  'Consent recorded before anything reaches a parent.',
  'Every school isolated in the database, every change audited.',
];

export default function BrochurePage() {
  return (
    <>
      <section aria-labelledby="brochure-title" className="bg-off-white print:hidden">
        <Container className="flex flex-col gap-4 pt-12">
          <h1 id="brochure-title" className="text-3xl font-extrabold tracking-tight text-slate sm:text-4xl">
            SchoolingRoot brochure
          </h1>
          <p className="max-w-3xl text-lg text-slate/70">
            This is the SchoolingRoot brochure as a single printable page. It summarises what the connected school
            platform does for principals, teachers, students, parents and the school office. Use the button to print it or save
            it as a PDF from your browser, then share it with your management committee or trust.
          </p>
          <div className="flex flex-wrap gap-3">
            <PrintButton />
            <Button href="/book-demo" variant="outline">
              Book a demo
            </Button>
          </div>
        </Container>
      </section>

      <section aria-label="Brochure" className="bg-off-white py-10 print:bg-white print:py-0">
        <Container className="print:px-0">
          <article className="mx-auto flex max-w-4xl flex-col gap-6 rounded-3xl bg-white p-6 shadow-xl sm:p-10 print:max-w-none print:gap-3 print:rounded-none print:p-0 print:shadow-none">
            <div aria-hidden="true" className="nca-spectrum-bar h-1.5 rounded-full" />
            <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <BrandWordmark className="h-10 self-start" />
              <p className="text-sm font-bold text-slate/70">{brandTagline}</p>
            </header>

            <div className="flex flex-col items-center gap-4 text-center">
              <Image
                src="/brand/ecosystem-art.webp"
                alt="SchoolingRoot: a student, a teacher, a principal and a family around one school, joined by the SR roots"
                width={1000}
                height={568}
                className="h-auto w-full max-w-2xl print:max-h-56 print:w-auto"
              />
              <h2 className="text-balance text-3xl font-extrabold tracking-tight text-slate sm:text-4xl">
                Smarter Schooling. <span className="nca-brighter">Brighter Futures.</span>
              </h2>
              <p className="text-lg font-bold text-slate">For every school, teacher, student and parent.</p>
              <p className="max-w-2xl text-slate/70">
                One validated record for the school, a short WhatsApp update parents actually read, and an AI tutor for
                every child. Principals see exceptions early, teachers stop retyping, and families know what was taught
                today.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-extrabold text-slate">One family of apps</h3>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {APPS.map((a) => (
                  <li key={a.name} className="flex flex-col items-center gap-2 rounded-2xl border border-slate/10 p-4 text-center print:break-inside-avoid print:p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector app icon */}
                    <img src={a.icon} alt="" width={64} height={64} className="h-16 w-16 print:h-12 print:w-12" />
                    <span className="font-extrabold text-slate">{a.name}</span>
                    <span className="text-xs text-slate/70">{a.who}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-extrabold text-slate">Inside the product</h3>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 print:gap-2">
                {STILLS.map((st) => (
                  <li key={st.id} className="flex flex-col gap-1.5 print:break-inside-avoid">
                    <Image
                      src={`/showcase/stills/${st.id}.jpg`}
                      alt={st.caption}
                      width={1280}
                      height={720}
                      className="h-auto w-full rounded-xl ring-1 ring-slate/10"
                    />
                    <span className="text-sm font-semibold text-slate/80">{st.caption}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 print:gap-2">
              {ROLES.map((r) => (
                <div key={r.role} className="rounded-2xl border border-slate/10 p-4 print:break-inside-avoid print:p-3">
                  <p className="font-extrabold text-slate">{r.role}</p>
                  <p className="text-sm text-slate/70">{r.value}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-extrabold text-slate">What the platform covers</h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {products.map((p) => (
                  <li key={p.slug} className="flex items-start gap-2 print:break-inside-avoid">
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tones[p.tone].solid}`}>
                      <Icon name={p.icon} className="h-4 w-4" />
                    </span>
                    <span className="text-sm">
                      <span className="font-bold text-slate">{p.name}</span>
                      <span className="block text-slate/70">{p.menuBlurb}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl bg-off-white p-5 print:p-4">
              <h3 className="text-lg font-extrabold text-slate">Rules the product keeps</h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {PRINCIPLES.map((t) => (
                  <li key={t} className="flex items-start gap-2 text-sm text-slate">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs text-slate/70">
              Module availability varies while SchoolingRoot is in its pilot phase. Ask us which modules are live for
              your school today.
            </p>

            <footer className="flex flex-col gap-1 border-t border-slate/10 pt-4 text-sm text-slate sm:flex-row sm:flex-wrap sm:gap-x-6">
              <span className="font-bold">{siteUrl.replace('https://', '')}</span>
              <span>{contactEmail}</span>
              <span>{`WhatsApp +${whatsappNumber}`}</span>
            </footer>
          </article>
        </Container>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.brochure)) }} />
    </>
  );
}
