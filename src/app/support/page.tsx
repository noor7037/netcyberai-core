import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { CatalogGrid } from '@/components/catalog/CatalogGrid';
import { PageTop, QuietLink } from '@/components/catalog/parts';
import { FaqBlock } from '@/components/content/FaqBlock';
import { Icon } from '@/components/visual/Icons';
import { supportQuestions } from '@/content/resources';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { contactEmail, displayPhone, studentAppName, telLink, whatsappLink } from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.support);

const CHECKLIST = [
  'Your school’s name and your role',
  'The page you were on',
  'What you were trying to do, and what happened instead',
  'A screenshot, with any child’s details covered',
];

const READ = [
  { href: '/help', name: 'Step-by-step guides', blurb: 'How to do each job in the app, in English and Hindi.', icon: 'support' as const },
  { href: '/blog', name: 'Guides for schools', blurb: 'Rules, deadlines and ready formats, with their sources.', icon: 'academics' as const },
  { href: '/security/data-ownership', name: 'Who owns your data', blurb: 'What is kept, where, and how you take it out.', icon: 'lock' as const },
];

export default function SupportPage() {
  return (
    <>
      <PageTop
        label="Support"
        title="Talk to a person"
        lead="Tell us what you were trying to do and what happened. The people who build SchoolingRoot answer, on WhatsApp, by phone or by email."
        actions={
          <>
            <Button href={whatsappLink('Hi, I need help with SchoolingRoot.')} variant="secondary">
              WhatsApp us
            </Button>
            <a href={telLink()} className="inline-flex min-h-[44px] items-center gap-2 font-bold text-royal underline-offset-4 hover:underline">
              <Icon name="phone" className="h-4 w-4" /> {displayPhone()}
            </a>
          </>
        }
        note={
          <>
            Or write to{' '}
            <a href={`mailto:${contactEmail}?subject=${encodeURIComponent('Support request')}`} className="font-semibold text-royal underline">
              {contactEmail}
            </a>
            . Already using the app? Raise a ticket from Help, so the answer stays with your school.
          </>
        }
      />

      <section aria-labelledby="tell-title" className="bg-white">
        <Container className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-2">
          <div>
            <h2 id="tell-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
              What helps us answer fast
            </h2>
            <ul className="mt-5 space-y-3">
              {CHECKLIST.map((c) => (
                <li key={c} className="flex gap-3 text-slate">
                  <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-emerald" /> {c}
                </li>
              ))}
            </ul>
          </div>
          <div className="self-start border-l-4 border-gold pl-5 text-slate">
            <p className="font-bold">Please do not send a child’s full details</p>
            <p className="mt-2">A class and an admission number are enough for us to find the record. Never send a password, a code or an Aadhaar number, to us or to anyone.</p>
          </div>
        </Container>
      </section>

      <section aria-labelledby="read-title" className="bg-off-white">
        <Container className="py-16">
          <h2 id="read-title" className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Read it yourself
          </h2>
          <CatalogGrid links={READ} />
        </Container>
      </section>

      <section id="questions" aria-labelledby="questions-title" className="scroll-mt-20 bg-white">
        <Container reading className="py-16">
          <h2 id="questions-title" className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Common questions
          </h2>
          <FaqBlock items={supportQuestions} />
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2">
            <QuietLink href="/book-demo">New here? Book a demo</QuietLink>
            <QuietLink href="/topperroot">A parent? Go to {studentAppName}</QuietLink>
          </div>
        </Container>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.support)) }} />
    </>
  );
}
