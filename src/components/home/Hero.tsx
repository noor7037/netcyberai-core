import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/visual/Icons';
import { heroChips, heroGuarantee } from '@/content/pricing';
import { WhatsAppPhone } from '@/components/showcase/WhatsAppPhone';
import { Brain, Ecosystem } from './Ecosystem';
import { ScaledStage } from './ScaledStage';
import { HeroBackdrop } from './HeroBackdrop';
import { brandSlogan, brandTagline } from '@/lib/site-config';

// "Smarter Schooling." and "Brighter Futures." from the one slogan, so the gradient falls on the second half.
const [sloganLead, sloganTail] = (() => {
  const cut = brandSlogan.indexOf('. ') + 1;
  return cut > 0 ? [brandSlogan.slice(0, cut), brandSlogan.slice(cut + 1)] : [brandSlogan, ''];
})();

// Homepage hero (founder, 2026-09-28, Decision Log C79, C81): the
// NetCyberAI ecosystem, animated and in live text, on top with the
// parent's WhatsApp beside it on wide screens; then the headline, one
// short paragraph that names the problem and the answer, and the calls to
// action, with no eyebrow line above the headline. Below 1280px the phone
// follows the text. On phones the whole block above the phone is the
// desktop layout scaled to the screen (ScaledStage, C82); the phone itself
// stays at real phone size. C543: the block uses the site's page shell
// (.nca-shell, full width on phones as before), and HeroBackdrop draws the
// glows that follow the mouse behind it.

export function Hero() {
  const chips = heroChips();
  const guarantee = heroGuarantee();
  return (
    <section aria-labelledby="hero-title" className="nca-hero-sky relative overflow-hidden pb-12">
      <HeroBackdrop />

      {/* One container: the ecosystem with the text below it (scaled
          down whole on phones), then the phone; from 1280px the phone
          stands beside the ecosystem. */}
      <div className="nca-shell relative flex flex-col gap-6 max-md:px-0 md:gap-10 md:pt-6 xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-center xl:gap-8 xl:pt-8">
        <ScaledStage width={980} className="nca-hero-stage md:contents" innerClassName="flex flex-col gap-10 max-md:px-6 max-md:pt-6 md:contents">
          <Ecosystem />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 xl:col-span-2 xl:row-start-2">
            {/* The founder's two-line tagline (C600, C609): the descriptor, then the slogan, as one heading. */}
            <h1 id="hero-title" className="flex flex-col gap-4 tracking-tight text-slate">
              <span className="inline-flex items-center gap-3 self-start rounded-[2rem] border border-royal/20 bg-white/90 py-2 pl-2 pr-6 text-[1.6rem] font-extrabold leading-tight whitespace-nowrap lg:whitespace-normal xl:whitespace-nowrap text-royal shadow-md shadow-royal/10">
                <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-midnight p-2 shadow-inner ring-2 ring-grape/40">
                  <Brain idPrefix="hero-brain" />
                </span>
                {brandTagline}
              </span>
              <span className="text-6xl font-extrabold leading-[1.04]">
                {sloganLead} <span className="nca-brighter">{sloganTail}</span>
              </span>
            </h1>
            <div className="flex flex-col gap-4">
              <p className="text-xl text-slate">
                One connected ecosystem for every school, teacher, student and parent. The School app brings your principal, office and teachers onto
                one validated record, and parents get honest updates on WhatsApp. TopperRoot gives every child an AI
                tutor, study, English, drawing and a look at their future. School Link joins the two.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button href="/book-demo" variant="secondary">
                  Book a free demo <Icon name="arrow" className="ml-1 h-4 w-4" />
                </Button>
                <Button href="/get-started" variant="outline">
                  Get started
                </Button>
                <Button href="#family-app" variant="outline">
                  Meet TopperRoot
                </Button>
                <Button href="#principal-dashboard" variant="accent">
                  <Icon name="play" className="mr-1.5 h-4 w-4" /> Try the principal dashboard
                </Button>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="What every school gets">
                {chips.map((c) => (
                  <li key={c} className="flex items-center gap-2 text-base font-semibold text-slate">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-leaf text-slate">
                      <Icon name="check" className="h-3 w-3" />
                    </span>
                    {c}
                  </li>
                ))}
              </ul>
              {guarantee && (
                <p className="flex items-start gap-3 rounded-2xl border-2 border-emerald bg-white px-4 py-3 text-base font-bold text-slate shadow-sm">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald text-white">
                    <Icon name="shield" className="h-4 w-4" />
                  </span>
                  <span>{guarantee}</span>
                </p>
              )}
            </div>
          </div>
        </ScaledStage>

        <div className="hidden flex-col gap-3 xl:col-start-2 xl:row-start-1 xl:flex">
          <WhatsAppPhone controls={false} />
        </div>

        <div className="mx-auto flex w-full max-w-[22rem] flex-col gap-3 px-4 md:px-0 xl:hidden">
          <WhatsAppPhone />
        </div>
      </div>
    </section>
  );
}
