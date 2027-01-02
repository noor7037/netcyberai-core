import Link from 'next/link';
import { CTASection } from '@/components/home/CTASection';
import { FaqBlock, type FaqItem } from '@/components/content/FaqBlock';
import { FamilyApp } from '@/components/showcase/FamilyApp';
import { ParentAreaPicture } from '@/components/topperroot/ParentAreaPicture';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon, type IconName } from '@/components/visual/Icons';
import { classShelves } from '@/content/class-shelf';
import { STUDY_CLASSES_TEXT, STUDY_COVERAGE_ANSWER } from '@/content/study-coverage';
import { appJsonLd, breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import { focusAppName, productName, studentAppName } from '@/lib/site-config';

// TopperRoot's own page, written to a parent (Noor, 1 Jan 2027, website audit). Every sentence follows the app as built:
// the tutor and Study (src/lib/family), the parent area (src/components/family/ParentArea.tsx, src/lib/family/consent.ts),
// what each child may open today (src/lib/family/modules.ts) and the privacy page. No school form on this page.
export const metadata = buildMetadata(pageMeta.topperRoot);

const DAY: { title: string; text: string }[] = [
  { title: 'Opens today’s plan', text: 'The first screen shows what to revise today and what comes next in the book.' },
  { title: 'Asks what is not clear', text: 'By typing, speaking or a photo of the page. “Samajh nahi aaya” gets the same sum explained another way.' },
  { title: 'Studies a chapter', text: 'Reads it or listens to it, moves the diagrams, and tries the lab inside the lesson.' },
  { title: 'Finds out what has stuck', text: 'Short questions and a chapter test. A topic they got wrong comes back after a few days.' },
];

const YOU_SEE: { icon: IconName; title: string; text: string }[] = [
  { icon: 'chart', title: 'What was studied', text: 'Answers checked each day, how many were right in each subject, and the topics behind them.' },
  { icon: 'chat', title: 'What was asked', text: 'Every question your child asked the tutor, subject by subject. You can clear it.' },
  { icon: 'operations', title: 'What is switched on', text: 'The English course, photos, voice and emails from us each have their own switch.' },
  { icon: 'lock', title: 'What stays with you', text: 'A six-digit PIN keeps settings, children and deletion for you, even on a shared phone.' },
];

const SAFETY: string[] = [
  'We never ask for your child’s surname, photo, phone number or Aadhaar number. There are no ads, and nothing is sold.',
  'Your child’s name is taken out of a typed question before it goes to the AI. A photo goes as it is, so keep names out of the picture.',
  'Questions and answers pass a safety check. The tutor can still be wrong: your child can mark an answer, and our teacher reads it.',
  'Voice recordings and homework photos are read once and not kept. Tutor chats are deleted after 90 days, or sooner if you clear them.',
];

// Only invited families open a new account while the switch in Control is on (C694).
const START: string[] = ['Ask us for an invitation: TopperRoot is open to invited families for now.', 'Sign in with the code we send to your email.', 'Read what is kept, and agree.', 'Set your parent PIN.', 'Add your child: first name, class, board and language.'];

const FAQS: FaqItem[] = [
  { question: 'Does my child’s school have to use SchoolingRoot?', answer: 'No. TopperRoot works on its own for any family. If the school uses SchoolingRoot, a one-time code from the office adds the school’s day to the app.' },
  { question: 'Which classes have chapters?', answer: `${STUDY_COVERAGE_ANSWER} Class 11 chapters are not ready.` },
  { question: 'Which languages does it speak?', answer: 'The app is in English and Hindi. The tutor explains in English, Hindi or Hinglish, whichever you choose for your child.' },
  { question: 'Can I set a daily time limit?', answer: `Not in ${studentAppName}. ${focusAppName}, a separate Android app, keeps games and videos closed until the day’s study is done.` },
  { question: 'Can my child use their own phone?', answer: 'Yes. Their phone shows a code, you type it into the parent area on yours, and it opens for that child only. The parent area stays on your phone.' },
  { question: 'How do I delete everything?', answer: 'In the parent area you can delete a child’s answers, remove a child, or delete the whole account. It asks you once more, and then it cannot be undone.' },
];

const link =
  'inline-flex min-h-[44px] w-fit items-center gap-2 font-bold text-royal underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';
const h2 = 'text-3xl font-extrabold tracking-tight text-slate sm:text-4xl';

export default function TopperRootPage() {
  const shelves = classShelves();
  return (
    <>
      <section aria-labelledby="topper-title" className="bg-paper">
        <Container className="grid grid-cols-1 items-center gap-12 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:py-20">
          <div className="flex flex-col gap-6">
            <p className="flex items-center gap-3 text-lg font-extrabold text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark */}
              <img src="/brand/topperroot-icon.svg" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
              {studentAppName}
            </p>
            <h1 id="topper-title" className="max-w-2xl text-[2.6rem] font-extrabold leading-[1.06] tracking-tight text-ink sm:text-6xl">
              When homework gets stuck, your child has someone to ask
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-ink sm:text-xl">
              {studentAppName} is an AI tutor and study app for children and parents. Your child types, speaks or photographs a question and gets it explained step by step
              in English, Hindi or Hinglish. You see what they study, and you decide what is switched on.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button href="/family" className="!px-8">
                Open {studentAppName}
              </Button>
              <Button href="/family/install" variant="outline" className="bg-white">
                Put it on your phone
              </Button>
            </div>
            <p className="text-ink">Open to invited families for now. Sign in with your email: no password to remember and no card asked.</p>
          </div>
          <FamilyApp />
        </Container>
      </section>

      <section aria-labelledby="day-title" className="bg-white">
        <Container className="flex flex-col gap-10 py-10 sm:py-16 lg:py-24">
          <h2 id="day-title" className={h2}>
            What a child does in a day
          </h2>
          <ol className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-8 xl:grid-cols-4">
            {DAY.map((d, i) => (
              <li key={d.title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-t-2 border-emerald pt-4 sm:flex sm:flex-col sm:gap-3 sm:pt-5">
                <span className="row-span-2 text-3xl font-extrabold text-emerald sm:text-4xl">{i + 1}</span>
                <h3 className="text-xl font-extrabold text-slate">{d.title}</h3>
                <p className="text-slate/80">{d.text}</p>
              </li>
            ))}
          </ol>
          <p className="max-w-3xl text-lg text-slate">
            There is also a{' '}
            <Link href="/features/english-speaking-practice" className="font-semibold text-royal underline underline-offset-4">
              spoken English course
            </Link>{' '}
            in short daily lessons, a drawing table whose drawings stay on the phone, and{' '}
            <Link href="/features/future-careers-exams-schemes" className="font-semibold text-royal underline underline-offset-4">
              careers, entrance exams and scholarships
            </Link>{' '}
            for later.
          </p>
        </Container>
      </section>

      <section aria-labelledby="classes-title" className="bg-off-white">
        <Container className="grid grid-cols-1 gap-10 py-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16 lg:py-24">
          <div className="flex flex-col gap-4">
            <h2 id="classes-title" className={h2}>
              Chapters for {STUDY_CLASSES_TEXT}
            </h2>
            <p className="text-lg text-slate/80">Based on the CBSE and NCERT syllabus. Some subjects do not have every chapter yet, and more are being added.</p>
            <p className="text-slate/80">
              For now one subject is open to each child.{' '}
              <a href="#price" className="font-semibold text-royal underline underline-offset-4">
                What it costs today
              </a>
            </p>
            <p className="text-slate/80">
              Is a chapter missing? Ask for it in the parent area, or add the contents page of your child’s own book and the tutor works from that.
            </p>
            <Link href="/topperroot/chapters" className={link}>
              Open one full chapter, without signing in <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <Link href="/features/study-chapters-labs" className={link}>
              What is inside a chapter <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Chapters in {studentAppName} by class, with the subjects that have them</caption>
            <thead>
              <tr className="border-b-2 border-slate/20 text-sm text-slate/80">
                <th scope="col" className="w-[4.5rem] py-3 pr-2 font-semibold sm:w-24 sm:pr-4">
                  Class
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Subjects
                </th>
                <th scope="col" className="w-20 py-3 text-right font-semibold">
                  Chapters
                </th>
              </tr>
            </thead>
            <tbody>
              {shelves.map((s) => (
                <tr key={s.classLevel} className="border-b border-slate/10 align-baseline">
                  <th scope="row" className="whitespace-nowrap py-2.5 pr-2 font-extrabold sm:py-3.5 sm:pr-4 text-slate">
                    Class {s.classLevel}
                  </th>
                  <td className="py-2.5 pr-2 text-sm text-slate/80 sm:py-3.5 sm:pr-4 sm:text-base">{s.subjects.join(', ')}</td>
                  <td className="py-2.5 text-right sm:py-3.5 text-lg font-extrabold text-emerald">{s.chapters}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Container>
      </section>

      <section aria-labelledby="parent-title" className="bg-white">
        <Container className="grid grid-cols-1 items-center gap-12 py-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-16 lg:py-24">
          <ParentAreaPicture />
          <div className="flex flex-col gap-8">
            <h2 id="parent-title" className={h2}>
              You see it all, and you decide
            </h2>
            <ul className="flex flex-col gap-6">
              {YOU_SEE.map((y) => (
                <li key={y.title} className="flex gap-4">
                  <Icon name={y.icon} className="mt-0.5 h-7 w-7 shrink-0 text-emerald" />
                  <div>
                    <h3 className="text-lg font-extrabold text-slate">{y.title}</h3>
                    <p className="text-slate/80">{y.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/features/parent-controls-progress" className={link}>
              More about the parent area <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </Container>
      </section>

      <section aria-labelledby="safe-title" className="bg-paper">
        <Container className="grid grid-cols-1 gap-10 py-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16 lg:py-24">
          <div className="flex flex-col gap-3">
            <h2 id="safe-title" className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Safe, in plain words
            </h2>
            <Link href="/privacy" className={link}>
              Read the privacy page <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
          <ul className="flex flex-col divide-y divide-slate/15">
            {SAFETY.map((s) => (
              <li key={s} className="flex items-start gap-4 py-5 text-lg text-ink first:pt-0 last:pb-0">
                <Icon name="shield" className="mt-1 h-6 w-6 shrink-0 text-emerald" />
                {s}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="school-title" className="bg-white">
        <Container className="grid grid-cols-1 gap-10 py-10 sm:py-16 md:grid-cols-2 lg:gap-16 lg:py-24">
          <div className="flex flex-col gap-4">
            <h2 id="school-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
              With your child’s school, or without it
            </h2>
            <p className="text-lg text-slate/80">
              Everything above works for any family. If the school uses {productName}, the office gives you a one-time code. Your child’s attendance, homework, notices, marks
              and timetable then show in the app. The school never sees what your child asks the tutor.
            </p>
            <Link href="/features/school-link" className={link}>
              How School Link works <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
              {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark */}
              <img src="/brand/focuslock-icon.svg" alt="" width={40} height={40} className="h-10 w-10 rounded-xl" />
              {focusAppName}
            </h2>
            <p className="text-lg text-slate/80">
              A second Android app that keeps games and videos closed until the day’s study in {studentAppName} is done. Calls and messages always work, and your PIN opens
              everything.
            </p>
            <Link href="/products/focus-lock" className={link}>
              How {focusAppName} works <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </Container>
      </section>

      <section id="price" aria-labelledby="price-title" className="scroll-mt-20 bg-off-white">
        <Container className="grid grid-cols-1 gap-12 py-10 sm:py-16 md:grid-cols-2 lg:gap-16 lg:py-24">
          <div className="flex flex-col gap-4">
            <h2 id="price-title" className={h2}>
              What it costs today
            </h2>
            <p className="text-2xl font-extrabold text-emerald">Nothing is charged.</p>
            <p className="text-lg text-slate/80">
              Each child has one subject free: the first one they study. The English course, drawing, careers and exams, and the parent area are open too.
            </p>
            <p className="text-lg text-slate/80">
              The other subjects will open with a paid plan called Family Plus. It is not ready and has no price yet. When it does, the price will be on this page.
            </p>
          </div>
          <div className="flex flex-col gap-5">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">Start in a few minutes</h2>
            <ol className="flex flex-col gap-4">
              {START.map((s, i) => (
                <li key={s} className="flex items-baseline gap-4 text-lg text-slate">
                  <span className="text-2xl font-extrabold text-emerald">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <div>
              <Button href="/family">Open {studentAppName}</Button>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="faq-title" className="bg-white">
        <Container reading className="flex flex-col gap-8 py-10 sm:py-16 lg:py-24">
          <h2 id="faq-title" className={h2}>
            Questions parents ask
          </h2>
          <FaqBlock items={FAQS} />
        </Container>
      </section>

      <CTASection audience="family" />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.topperRoot)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(appJsonLd('family')) }} />
    </>
  );
}
