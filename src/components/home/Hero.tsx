import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/visual/Icons';
import { heroChips, heroGuarantee } from '@/content/pricing';
import { WhatsAppPhone } from '@/components/showcase/WhatsAppPhone';
import { Ecosystem } from './Ecosystem';
import { ScaledStage } from './ScaledStage';
import { HeroBackdrop } from './HeroBackdrop';
import { brandTagline, studentAppName } from '@/lib/site-config';

// Homepage hero (C79, C81; reordered by the founder, C604): the promise first. The headline, who it is for, one short
// paragraph and the calls to action open the page, with the parent's WhatsApp beside them on wide screens (still, not
// floating). The connected ecosystem follows below, scaled whole on phones (ScaledStage, C82). HeroBackdrop draws the
// glows that follow the mouse behind it (C543).

export function Hero() {
  const chips = heroChips();
  const guarantee = heroGuarantee();
  return (
    <section aria-labelledby="hero-title" className="nca-hero-sky relative overflow-hidden pb-12">
      <HeroBackdrop />

      <div className="nca-shell relative grid grid-cols-1 items-center gap-10 pt-10 md:pt-14 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-12">
        <div className="flex min-w-0 flex-col gap-6">
          <h1 id="hero-title" className="text-balance text-5xl font-extrabold leading-[1.04] tracking-tight text-slate sm:text-6xl">
            Smarter Schooling. <span className="nca-brighter">Brighter Futures.</span>
          </h1>
          <p className="text-xl font-bold text-slate sm:text-2xl">
            {brandTagline}
          </p>
          <p className="max-w-2xl text-lg text-slate/80">
            <strong className="font-bold text-slate">For every school, teacher, student and parent.</strong> The principal, the office and every teacher work on one record. Parents hear about their child&apos;s day on
            WhatsApp, the same day. And every child gets {studentAppName}: an AI tutor that explains in their own language.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button href="/book-demo" variant="secondary">
              Book a free demo <Icon name="arrow" className="ml-1 h-4 w-4" />
            </Button>
            <Button href="#principal-dashboard" variant="accent">
              <Icon name="play" className="mr-1.5 h-4 w-4" /> Try the principal dashboard
            </Button>
            <Button href="#family-app" variant="outline">
              Meet {studentAppName}
            </Button>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="What every school gets">
            {chips.map((c) => (
              <li key={c} className="flex items-center gap-2 text-sm font-semibold text-slate">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-leaf text-slate">
                  <Icon name="check" className="h-3 w-3" />
                </span>
                {c}
              </li>
            ))}
          </ul>
          {guarantee && (
            <p className="flex items-start gap-3 rounded-2xl border-2 border-emerald bg-white px-4 py-3 text-sm font-bold text-slate shadow-sm">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald text-white">
                <Icon name="shield" className="h-4 w-4" />
              </span>
              <span>{guarantee}</span>
            </p>
          )}
        </div>

        <div className="mx-auto flex w-full max-w-[22rem] flex-col gap-3 xl:max-w-none">
          <WhatsAppPhone controls={false} />
        </div>
      </div>

      <div className="nca-shell relative mt-14 max-md:px-0">
        <ScaledStage width={980} className="nca-hero-stage md:contents" innerClassName="flex flex-col max-md:px-6 md:contents">
          <Ecosystem />
        </ScaledStage>
      </div>
    </section>
  );
}
