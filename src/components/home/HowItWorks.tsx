import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { SectionHeading } from '@/components/visual/Primitives';
import { ONBOARDING, ONBOARDING_STEPS } from '@/content/onboarding';

// "Get your school online in 3 easy steps": one section reused on the home, pricing and demo pages (Decision Log C79).
export function HowItWorks({ id = 'how-it-works', tint = 'white', ctas = true }: { id?: string; tint?: 'white' | 'off-white'; ctas?: boolean }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-24 ${tint === 'white' ? 'bg-white' : 'bg-off-white'}`}>
      <Container className="flex flex-col gap-6 py-10 sm:gap-10 sm:py-16 lg:py-24">
        <SectionHeading id={`${id}-title`} eyebrow={ONBOARDING.eyebrow} tone="success" title={ONBOARDING.title} lead={ONBOARDING.lead} />
        <ol className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-10">
          {ONBOARDING_STEPS.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-t-2 border-sapphire pt-4 md:flex md:flex-col md:gap-3 md:pt-5">
              <span className="row-span-2 text-3xl font-extrabold text-royal md:text-4xl">{i + 1}</span>
              <h3 className="text-xl font-extrabold text-slate">{s.title}</h3>
              <p className="text-slate/80">{s.text}</p>
            </li>
          ))}
        </ol>
        {ONBOARDING.noExcel && (
          <p className="max-w-3xl text-slate/80">
            <b className="text-slate">{ONBOARDING.noExcel.title}</b> {ONBOARDING.noExcel.text}
          </p>
        )}
        {ctas && (
          <div>
            <Button href="/book-demo" variant="secondary">
              Book a free demo
            </Button>
          </div>
        )}
      </Container>
    </section>
  );
}
