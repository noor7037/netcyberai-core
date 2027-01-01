import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { FamilyApp } from '@/components/showcase/FamilyApp';
import { STUDY_CLASSES_TEXT } from '@/content/study-coverage';
import { studentAppName } from '@/lib/site-config';

// The home page's band for parents: one phone, three lines, one button. In TopperRoot's own paper and ink.
const LINES = [
  'An AI tutor that explains in English, Hindi or Hinglish, and explains again another way when it is not clear.',
  `Chapters with moving diagrams, labs and tests for ${STUDY_CLASSES_TEXT}.`,
  'A parent area behind your PIN: progress, what is switched on, and every question your child asked.',
];

export function TopperRootBand() {
  return (
    <section aria-labelledby="topper-title" className="bg-paper">
      <Container className="grid grid-cols-1 items-center gap-12 py-10 sm:py-16 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:py-24">
        <div className="flex flex-col gap-6">
          <h2 id="topper-title" className="max-w-2xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {studentAppName} helps with homework, in your child’s own language
          </h2>
          <p className="max-w-2xl text-lg text-ink">For any family, whether or not your child’s school uses SchoolingRoot.</p>
          <ul className="flex max-w-2xl flex-col gap-3 sm:gap-4">
            {LINES.map((l) => (
              <li key={l} className="flex items-start gap-3 text-lg text-ink">
                <Icon name="check" className="mt-1.5 h-5 w-5 shrink-0 text-emerald" />
                {l}
              </li>
            ))}
          </ul>
          <div>
            <Button href="/topperroot" className="!rounded-full !px-8">
              See {studentAppName} <Icon name="arrow" className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
        {/* On a phone the picture stands on the TopperRoot page itself, one tap away. */}
        <div className="hidden md:block">
          <FamilyApp />
        </div>
      </Container>
    </section>
  );
}
