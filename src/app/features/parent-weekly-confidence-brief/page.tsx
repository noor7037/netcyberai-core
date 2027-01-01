import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { AnswerFirst } from '@/components/content/AnswerFirst';
import { StepDiagram } from '@/components/content/StepDiagram';
import { BuildingNote } from '@/components/content/BuildingNote';
import { FaqBlock } from '@/components/content/FaqBlock';
import { whatsappLink } from '@/lib/site-config';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.weeklyBrief);

const steps = [
  {
    title: 'The week’s topics are gathered',
    body: 'Every subject’s syllabus progress for the week will be collected from what teachers record each day.',
  },
  {
    title: 'Three questions are chosen',
    body: 'One per major subject area, phrased as something a parent could actually ask over dinner.',
  },
  {
    title: 'One message, once a week',
    body: 'A single WhatsApp message, so a parent gets a weekly picture and not a daily flood.',
  },
];

const faqs = [
  {
    question: 'How is this different from the Daily Learning Pulse?',
    answer:
      'The Daily Pulse is a same-day, single-topic update. The Weekly Confidence Brief will look back across the whole week and turn it into three conversation starters.',
  },
  {
    question: 'Is the example message on this page from a real school?',
    answer:
      'No. It is an example we wrote ourselves. We do not publish any real school’s data.',
  },
  {
    question: 'What if a parent cannot read English well?',
    answer:
      'The brief will be written in Hinglish by default, which is Hindi in Roman letters, the way many parents already write on WhatsApp.',
  },
  {
    question: 'Does a parent have to respond every week?',
    answer:
      'No. Nobody will be tracked or scored on replies, and nothing for the child depends on one.',
  },
];

export default function WeeklyConfidenceBriefPage() {
  return (
    <Container reading className="flex flex-col gap-12 py-12">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-sapphire sm:text-3xl">
          The Weekly Confidence Brief: Three Dinner-Table Questions a Week
        </h1>
        <AnswerFirst>
          We are building a weekly WhatsApp message with three simple questions a parent can ask
          their child at home, based on what was actually covered in class that week. It will turn
          five days of lessons into a dinner-table conversation, without a report card to read or
          anything to log into.
        </AnswerFirst>
        <BuildingNote>
          The Weekly Confidence Brief is being built, and no school has it yet. The same-day message, the{' '}
          <Link href="/features/daily-learning-pulse-hinglish" className="font-semibold text-royal underline">
            Daily Learning Pulse
          </Link>
          , is ready and starts once a school’s own WhatsApp number is approved.
        </BuildingNote>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">Illustrative example</h2>
        <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate/70">
          Illustrative example — not a real school or a real student
        </p>
        <Card className="mt-4 border-amber/40 bg-amber/5">
          <p className="text-sm italic text-slate">
            &ldquo;Is hafte Class 6-B mein yeh hua: Science mein paudhon ka photosynthesis, Maths
            mein fractions, aur Hindi mein ek kahani padhi gayi. Ghar par poochiye: (1) Paudhe
            khana kaise banate hain? (2) Aadha aur chauthai mein kya farak hai? (3) Kahani ka sabse
            pasandida hissa kaun sa tha?&rdquo;
          </p>
        </Card>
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
          <li>It will not show any other child’s data.</li>
          <li>It will not score or penalise a parent for not replying to the brief.</li>
          <li>It will not replace a report card or a parent-teacher meeting.</li>
        </ul>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">Frequently asked questions</h2>
        <div className="mt-6">
          <FaqBlock items={faqs} />
        </div>
      </div>

      <div className="rounded-lg bg-sapphire p-8 text-off-white">
        <h2 className="text-xl font-bold">Want this for your parents?</h2>
        <p className="mt-2 text-off-white/90">
          Message us, and we will show you what is ready today and tell you when this one is.
        </p>
        <div className="mt-4">
          <Button
            href={whatsappLink('Hi, I would like to know when the Weekly Confidence Brief is ready.')}
            variant="secondary"
          >
            Message us on WhatsApp
          </Button>
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.weeklyBrief)) }}
      />
    </Container>
  );
}
