import Link from 'next/link';
import { EnquiryForm } from '@/components/marketing/EnquiryForm';
import { PageHero } from '@/components/marketing/PageHero';
import { Container } from '@/components/ui/Container';
import { Icon, type IconName } from '@/components/visual/Icons';
import { SectionHeading } from '@/components/visual/Primitives';
import { tones } from '@/lib/semantic';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { companyAddress, contactEmail, displayPhone, telLink, whatsappLink } from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.contact);

// The ways to reach us first, then one message form for a school, a parent or anyone else. Only our own, real contact
// details are shown. The callback form keeps its old address, /contact#callback.

const CHANNELS: { icon: IconName; title: string; value: string; note: string; href?: string }[] = [
  { icon: 'phone', title: 'Call us', value: displayPhone(), note: 'Tap to call', href: telLink() },
  { icon: 'chat', title: 'WhatsApp', value: displayPhone(), note: 'Tap to open a chat', href: whatsappLink('Hi, I would like to talk to the SchoolingRoot team.') },
  { icon: 'mail', title: 'Email', value: contactEmail, note: 'For demos, prices and support', href: `mailto:${contactEmail}` },
  { icon: 'school', title: 'Office', value: companyAddress, note: 'Where our team works from' },
];

function Channel({ icon, title, value, note, href }: (typeof CHANNELS)[number]) {
  const body = (
    <>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tones.trust.soft}`}>
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm text-slate/80">{title}</span>
        <span className="break-words font-extrabold text-slate">{value}</span>
        <span className="text-xs text-slate/80">{note}</span>
      </span>
    </>
  );
  const cls = 'flex h-full items-center gap-4 rounded-2xl border border-slate/10 bg-white p-4';
  return href ? (
    <a
      href={href}
      {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`${cls} hover:border-royal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal`}
    >
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default function ContactPage() {
  return (
    <>
      <PageHero
        id="contact-title"
        eyebrow="Contact us"
        tone="trust"
        title="Talk to the SchoolingRoot team"
        lead={
          <>
            Call, WhatsApp or email us, or leave a message below. A real person reads every one and replies to you. Schools ask us about
            demos, prices and getting started. Parents write to us about TopperRoot, our learning app for children at home, and how to set it up.
          </>
        }
      />

      <section aria-labelledby="channels-title" className="bg-off-white">
        <Container className="flex flex-col gap-5 pb-4 pt-12">
          <h2 id="channels-title" className="text-2xl font-extrabold text-slate">
            Reach us directly
          </h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {CHANNELS.map((c) => (
              <li key={c.title}>
                <Channel {...c} />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="message-title" className="bg-off-white">
        <Container className="grid grid-cols-1 items-start gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:gap-16">
          <div className="flex flex-col gap-5">
            <SectionHeading id="message-title" eyebrow="Write to us" tone="trust" title="Leave a message" lead="Tell us who you are and what you need. We reply on the number or the email you give." />
            <p className="text-slate/80">
              Want to see SchoolingRoot for your school?{' '}
              <Link href="/book-demo" className="font-semibold text-royal underline">
                Book a free demo
              </Link>
              .
            </p>
            <p className="text-slate/80">
              Already a SchoolingRoot school? Visit{' '}
              <Link href="/support" className="font-semibold text-royal underline">
                Support
              </Link>{' '}
              or{' '}
              <Link href="/login" className="font-semibold text-royal underline">
                log in
              </Link>
              .
            </p>
          </div>
          <EnquiryForm kind="contact" />
        </Container>
      </section>

      <section id="callback" aria-labelledby="callback-title" className="scroll-mt-24 bg-white">
        <Container className="grid grid-cols-1 items-start gap-8 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:gap-16">
          <SectionHeading
            id="callback-title"
            eyebrow="For schools"
            tone="trust"
            title="Rather have us call you?"
            lead="Leave your number and your school. A person from our team calls you to answer your questions, with no slides and no obligation."
          />
          <EnquiryForm kind="callback" />
        </Container>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.contact)) }} />
    </>
  );
}
