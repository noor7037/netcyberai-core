import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { AnswerFirst } from '@/components/content/AnswerFirst';
import { StepDiagram } from '@/components/content/StepDiagram';
import { BuildingNote } from '@/components/content/BuildingNote';
import { FaqBlock } from '@/components/content/FaqBlock';
import { whatsappLink } from '@/lib/site-config';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.teacherImpact);

const steps = [
  {
    title: 'Real signals, not gut feel',
    body: 'Class attendance trend, syllabus completion and parent feedback will roll up into one card per teacher, per month.',
  },
  {
    title: 'Visible to exactly two people',
    body: 'The teacher will see their own card. Their principal will see it too. No other teacher, ever.',
  },
  {
    title: 'A conversation starter, not a verdict',
    body: 'The card is meant to open a calm one-to-one conversation between a principal and a teacher, not to rank staff against each other.',
  },
];

const faqs = [
  {
    question: 'Can other teachers see anyone else’s Impact Card?',
    answer:
      'They will not. The card is designed for the teacher and their principal only.',
  },
  {
    question: 'Is this used to rank teachers against each other?',
    answer:
      'No. There will be no leaderboard, no percentile shown to staff and no comparison shown to anyone outside the teacher and their principal.',
  },
  {
    question: 'What goes into the card?',
    answer:
      'Signals a principal can already see in separate places: the class’s attendance trend, how much of the syllabus is done, and parent feedback. The card will bring them into one private view.',
  },
  {
    question: 'Does salary or payroll data appear anywhere near this?',
    answer:
      'No. Salaries live in the separate Payroll screens, which only the people who run payroll can open. The card will never show pay.',
  },
];

export default function TeacherImpactCardPage() {
  return (
    <Container reading className="flex flex-col gap-12 py-12">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-sapphire sm:text-3xl">
          Why Public Teacher Leaderboards Backfire, and What We Are Building Instead
        </h1>
        <AnswerFirst>
          A public teacher leaderboard turns colleagues into competitors and punishes teachers
          working with harder classes. We are building the Teacher Impact Card instead: a private
          view of how each teacher’s classes are doing, seen only by that teacher and their
          principal, never published and never compared across staff.
        </AnswerFirst>
        <BuildingNote>The Teacher Impact Card is being built. No school has it yet, and no plan includes it today.</BuildingNote>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">Why we refuse to build a public leaderboard</h2>
        <p className="mt-4 text-base leading-relaxed text-slate">
          Ranking teachers publicly rewards the teacher who happens to have the strongest class,
          not the one doing the hardest work with a struggling one. It also invites gaming —
          inflating attendance, avoiding difficult students — instead of genuine improvement. A
          principal who wants an honest read on teaching quality needs a private conversation,
          not a scoreboard the staff room can see.
        </p>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">How it will work</h2>
        <div className="mt-6">
          <StepDiagram steps={steps} />
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">What it will never do</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-slate">
          <li>It will not publish a leaderboard, ranking, or percentile visible to other staff.</li>
          <li>It will not include salary, payroll, or any compensation data.</li>
          <li>It will not let a teacher see any other teacher&rsquo;s card.</li>
        </ul>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">Frequently asked questions</h2>
        <div className="mt-6">
          <FaqBlock items={faqs} />
        </div>
      </div>

      <div className="rounded-lg bg-sapphire p-8 text-off-white">
        <h2 className="text-xl font-bold">Tell us what you would want on it</h2>
        <p className="mt-2 text-off-white/90">
          If you lead a school, message us what would help you support a teacher. It shapes what we build.
        </p>
        <div className="mt-4">
          <Button
            href={whatsappLink('Hi, I lead a school and have a suggestion for the Teacher Impact Card.')}
            variant="secondary"
          >
            Message us on WhatsApp
          </Button>
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.teacherImpact)) }}
      />
    </Container>
  );
}
