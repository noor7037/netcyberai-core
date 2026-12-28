import { Container } from '@/components/ui/Container';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { FaqBlock } from '@/components/content/FaqBlock';
import { SourceLink } from '@/components/content/SourceLink';
import { productName, contactEmail, whatsappLink } from '@/lib/site-config';
import { DATASETS } from '@/lib/export/datasets';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.dataOwnership);

// Counted from the download screen's own list, so this page cannot say more than the product does.
const datasetCount = DATASETS.length;

const faqs = [
  {
    question: 'Can a school export all of its own data?',
    answer:
      `The main records, yes. The principal and the school admin can download ${datasetCount} kinds of records as CSV files, for any dates: students, guardians, staff, classes, attendance, homework, marks, fees, payments, admissions and more. This is on the Growth and Compass plans and in every free first month. One file holding everything, uploaded documents and message history included, is planned and not live yet.`,
  },
  {
    question: 'Where is school data stored?',
    answer:
      'The SchoolingRoot database runs on Supabase in its Mumbai, India region (AWS ap-south-1), so operational school data is stored in India by default.',
  },
  {
    question: 'How is children’s data handled under the DPDP Act?',
    answer:
      'No student record becomes active without a verifiable consent record from a parent or guardian. A bulk import creates records in a pending-consent state rather than an active one, and each communication type — Daily Pulse, recognition, Weekly Brief — is separately consentable and defaults to off until specifically granted.',
  },
  {
    question: 'What happens to our data if we leave?',
    answer:
      'On Growth and Compass you can download the main records as CSV files yourself before you go. The rest is planned, not live today: on offboarding, a school is intended to receive a full export of its data before deletion, with a specific retention and deletion timeline published once that operational process actually exists and has been tested.',
  },
  {
    question: 'Does SchoolingRoot use third-party analytics?',
    answer:
      'No third-party analytics script, advertising pixel, or session-replay tool runs on any authenticated page where school or student data would be visible. This public website itself also sets no third-party tracking cookies.',
  },
];

export default function DataOwnershipPage() {
  return (
    <Container reading className="flex flex-col gap-12 py-12">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-sapphire sm:text-3xl">
          Data Ownership &amp; Security
        </h1>
        <p className="text-lg text-slate">
          {productName} keeps each school&rsquo;s data isolated from every other school, and that
          isolation is enforced today by row-level security in the database itself. A school on
          Growth or Compass can download its main records as CSV files today. One full copy of everything, uploaded
          documents included, is planned but not live yet. This page separates the two plainly.
        </p>
      </div>

      <Card className="border-amber/40 bg-amber/5">
        <p className="text-sm font-semibold text-slate">Current status: pilot build</p>
        <p className="mt-2 text-base leading-relaxed text-slate">
          The {productName} database, sign-in and school isolation are live. Enquiries sent through
          this website are stored in that database. Outbound WhatsApp is switched off for every
          school by default and is only enabled deliberately for a pilot. Each section below says
          whether it describes something running today or something still planned.
        </p>
      </Card>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">Consent, before anything else (DPDP)</h2>
        <p className="text-base leading-relaxed text-slate">
          <strong>Enforced in the database schema today:</strong> every student
          record is created in a quarantined <code>pending_consent</code> state, including bulk
          CSV imports of hundreds of students at once. No outbound message and no recognition
          scoring reaches a student until consent is recorded. Daily Pulse, Weekly Brief, and
          Recognition are each a separately consentable purpose, defaulting to off, independently
          withdrawable at any time — turning one off does not require turning the others off.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">WhatsApp privacy</h2>
        <p className="text-base leading-relaxed text-slate">
          <strong>Permanent policy, not a configurable setting:</strong> every parent message is
          sent 1-on-1. WhatsApp Groups are never used for parent communication, because a group
          would expose every parent&rsquo;s phone number to every other parent in that group —
          a privacy problem with no consent basis, and one we refuse to build regardless of how a
          school asks for it.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">No third-party tracking on your data</h2>
        <p className="text-base leading-relaxed text-slate">
          No third-party analytics script, advertising pixel, or session-replay tool runs on any
          authenticated page where school or student data would be visible — this is a standing
          rule, not a future promise. It already applies to this site: this website itself
          sets no third-party tracking cookies and loads no ad or analytics pixels.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">Where your data lives</h2>
        <p className="text-base leading-relaxed text-slate">
          <strong>Live today:</strong> the school database runs on Supabase in its Mumbai, India
          region (AWS <code>ap-south-1</code>), so operational school data is stored in India by
          default. Supabase&rsquo;s own platform states that customer data is encrypted at rest with
          AES-256 and in transit via TLS. That is a default of the underlying infrastructure, not a
          feature we built ourselves.
        </p>
        <p className="text-xs text-slate/70">
          Source:{' '}
          <SourceLink href="https://supabase.com/security">
            Supabase&rsquo;s security page
          </SourceLink>
          . Checked 16 September 2026.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">Every query scoped to your school</h2>
        <p className="text-base leading-relaxed text-slate">
          <strong>Live today, and tested:</strong>{' '}
          every operational table carries a school identifier, and access is restricted using
          Postgres Row-Level Security — enforced by the database itself, not only by
          application code that a future bug could bypass. No table is exempt from this rule, and a
          two-school isolation test suite checks that one school cannot read another&rsquo;s rows.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">Exporting your data</h2>
        <p className="text-base leading-relaxed text-slate">
          <strong>Live today:</strong> the principal and the school admin open Reports, then Download
          data, and take any of {datasetCount} kinds of records as a CSV file for the dates they choose.
          The files open in Excel, and each download is kept in the audit log.
          Reports is part of the Growth and Compass plans and of every free first month.{' '}
          <strong>Planned, not live yet:</strong> one full copy of everything, uploaded documents and
          message history included.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-slate">If you leave</h2>
        <p className="text-base leading-relaxed text-slate">
          <strong>Planned, not live yet:</strong> on offboarding, a school receives a full export of
          its data before deletion, and we intend to publish a specific retention and deletion
          timeline once that operational process actually exists, rather than promise a number now
          that nothing has tested.
        </p>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">Frequently asked questions</h2>
        <div className="mt-6">
          <FaqBlock items={faqs} />
        </div>
      </div>

      <div className="rounded-lg bg-sapphire p-8 text-off-white">
        <h2 className="text-xl font-bold">Have a specific question?</h2>
        <p className="mt-2 text-off-white/90">
          Ask us directly on WhatsApp, or write to{' '}
          <a href={`mailto:${contactEmail}`} className="min-h-[44px] inline-flex items-center underline">
            {contactEmail}
          </a>
          .
        </p>
        <div className="mt-4">
          <Button
            href={whatsappLink('Hi, I have a question about how SchoolingRoot handles school data.')}
            variant="secondary"
          >
            Ask on WhatsApp
          </Button>
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.dataOwnership)) }}
      />
    </Container>
  );
}
