import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { productName, studentAppName, whatsappLink } from '@/lib/site-config';

// The closing band of most public pages: one button and one quiet link. `audience="family"` is for pages a parent
// reads, and never leads to the school form.
const quiet =
  'inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan';

export function CTASection({ audience = 'school' }: { audience?: 'school' | 'family' }) {
  const family = audience === 'family';
  return (
    <section aria-labelledby="cta-title" className="bg-sapphire text-white">
      <Container className="flex flex-col gap-8 py-10 sm:py-16 lg:flex-row lg:items-center lg:justify-between lg:py-20">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 id="cta-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {family ? `Try ${studentAppName} with your child tonight` : 'See it with your own classes'}
          </h2>
          <p className="text-lg opacity-90">
            {family
              ? 'Sign in with your email, add your child and ask the tutor the question they are stuck on.'
              : 'We show you your school’s day on SchoolingRoot and answer every question. The demo is free.'}
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
          {family ? (
            <>
              <Button href="/family" variant="secondary" className="whitespace-nowrap !shadow-none">
                Open {studentAppName}
              </Button>
              <a href="/family/install" className={quiet}>
                Put it on your phone
              </a>
            </>
          ) : (
            <>
              <Button href="/book-demo" variant="secondary" className="whitespace-nowrap !shadow-none">
                Book a free demo
              </Button>
              <a href={whatsappLink(`Hi, I would like to know more about ${productName}.`)} target="_blank" rel="noopener noreferrer" className={quiet}>
                <Icon name="chat" className="h-5 w-5" /> Ask on WhatsApp
              </a>
            </>
          )}
        </div>
      </Container>
    </section>
  );
}
