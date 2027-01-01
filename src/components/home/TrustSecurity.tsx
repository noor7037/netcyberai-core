import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/visual/Primitives';
import { Icon, type IconName } from '@/components/visual/Icons';

// Only what the product enforces in code today: see docs/10_DECISION_LOG.md for each. No certification or regulatory
// claim is made here.
const ITEMS: { title: string; body: string; icon: IconName }[] = [
  { title: 'Your school, kept separate', body: 'Only your school can open its records. The database itself enforces this, not just the screen.', icon: 'lock' },
  { title: 'No permission, no message', body: 'Each parent’s consent is recorded for each kind of message, and WhatsApp stays off until you turn it on.', icon: 'compliance' },
  { title: 'A history nobody can rewrite', body: 'Every change shows who made it and when. School staff cannot edit or delete that history.', icon: 'shield' },
  { title: 'AI suggests, people decide', body: 'AI drafts and points things out. A person approves before anything changes.', icon: 'sparkle' },
];

export function TrustSecurity() {
  return (
    <section aria-labelledby="trust-title" className="bg-off-white">
      <Container className="flex flex-col gap-10 py-10 sm:py-16 lg:py-24">
        <SectionHeading id="trust-title" eyebrow="Trust and security" tone="trust" title="Children’s records, kept with care" />
        <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-4">
          {ITEMS.map((it) => (
            <li key={it.title} className="flex gap-4 xl:flex-col">
              <Icon name={it.icon} className="h-7 w-7 shrink-0 text-royal" />
              <div className="flex flex-col gap-1.5">
                <h3 className="text-lg font-extrabold text-slate">{it.title}</h3>
                <p className="text-slate/80">{it.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <Link
          href="/security/data-ownership"
          className="inline-flex min-h-[44px] w-fit items-center gap-2 font-bold text-royal underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
        >
          Who owns the data, and where it is kept <Icon name="arrow" className="h-4 w-4" />
        </Link>
      </Container>
    </section>
  );
}
