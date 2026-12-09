import type { ReactNode } from 'react';
import Image from 'next/image';
import { BrandWordmark } from '@/components/brand/BrandWordmark';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { PrintButton } from '@/components/marketing/PrintButton';
import { Icon } from '@/components/visual/Icons';
import { heroChips, heroGuarantee } from '@/content/pricing';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';
import {
  brandTagline,
  companyName,
  contactEmail,
  focusAppName,
  productName,
  siteUrl,
  studentAppName,
  teacherAppName,
  whatsappNumber,
} from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.brochure);

// The brochure (founder, C607): ten A4 pages that read as one story, so a principal who starts it finishes it and calls.
// 1 cover, 2 the question every home asks, 3 TopperRoot on the school's own syllabus, 4 a trial on the weakest students,
// 5 teachers' evenings back, 6 exam checking, 7 parents and who understood, 8 Focus Lock, 9 the principal's one screen
// and the office, 10 the promise and the call. Pictures are stills of the founder's masterclass deck (C606) and the
// intelligence dashboard (C607). On screen each page is an A4 card; printed, each is one sheet.

const page =
  'relative mx-auto flex w-full max-w-[210mm] flex-col gap-5 overflow-hidden rounded-3xl p-6 shadow-xl sm:aspect-[210/297] sm:p-[12mm] print:h-[297mm] print:w-[210mm] print:max-w-none print:rounded-none print:p-[12mm] print:shadow-none print:[break-after:page]';

function Page({ n, children, className = 'bg-white text-slate' }: { n: number; children: ReactNode; className?: string }) {
  const dark = className.includes('bg-midnight');
  return (
    <section aria-label={`Page ${n}`} className={`${page} ${className}`}>
      {children}
      <footer className={`mt-auto flex items-center justify-between border-t pt-3 text-[11px] font-semibold ${dark ? 'border-off-white/15 text-off-white/70' : 'border-slate/10 text-slate/60'}`}>
        <span>
          {productName} · {brandTagline}
        </span>
        <span>{n} / 10</span>
      </footer>
    </section>
  );
}

function Kicker({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return <p className={`text-xs font-extrabold uppercase tracking-[0.18em] ${dark ? 'text-cyan' : 'text-royal'}`}>{children}</p>;
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-[2.1rem]">{children}</h2>;
}

function Still({ id, caption, className = '' }: { id: string; caption: string; className?: string }) {
  return (
    <figure className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <Image src={`/showcase/stills/${id}.jpg`} alt={caption} width={1280} height={720} loading="eager" className="h-auto w-full rounded-xl ring-1 ring-slate/10" />
      <figcaption className="text-[11px] font-semibold text-slate/70">{caption}</figcaption>
    </figure>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-emerald" />
      <span className="text-sm leading-snug">
        <b className="font-extrabold">{title}</b> {children}
      </span>
    </li>
  );
}

const TABS = [
  { name: 'Home', body: 'Today’s plan, made from what the class covered, in about ten minutes.' },
  { name: 'Study', body: 'Your syllabus as interactive chapters, with animated diagrams, labs and simulations.' },
  { name: 'AI Tutor', body: 'Any doubt at 9 PM, typed, spoken or photographed, answered in the child’s language: a hint first, then the answer.' },
  { name: 'English', body: 'Ten minutes of spoken English a day, at the child’s own pace.' },
  { name: 'Draw', body: 'A drawing studio with guided templates; drawings stay on the phone.' },
  { name: 'Future', body: 'Careers, entrance exams and scholarships, each entry checked by a person.' },
];

export default function BrochurePage() {
  const chips = heroChips();
  const guarantee = heroGuarantee();
  return (
    <>
      <section aria-labelledby="brochure-title" className="bg-off-white print:hidden">
        <Container className="flex flex-col gap-4 pt-12">
          <h1 id="brochure-title" className="text-3xl font-extrabold tracking-tight text-slate sm:text-4xl">
            {productName} brochure
          </h1>
          <p className="max-w-3xl text-lg text-slate/70">
            Ten pages on what your students, teachers, parents and principal get, and a trial we run on your weakest students.
            Print it or save it as a PDF, then share it with your management committee or trust.
          </p>
          <div className="flex flex-wrap gap-3">
            <PrintButton />
            <Button href="/book-demo" variant="outline">
              Book a call
            </Button>
          </div>
        </Container>
      </section>

      <div aria-label="Brochure" className="flex flex-col gap-10 bg-off-white px-4 py-10 print:gap-0 print:bg-white print:p-0">
        {/* 1 · Cover */}
        <Page n={1}>
          <div className="flex items-center justify-between gap-3">
            <BrandWordmark className="h-11" />
            <span className="text-xs font-bold text-slate/70">{siteUrl.replace('https://www.', '')}</span>
          </div>
          <Image
            src="/brand/ecosystem-art.webp"
            alt="SchoolingRoot: a student, a teacher, a principal and a family around one school, joined by the SR roots"
            width={1000}
            height={568}
            priority
            className="mx-auto h-auto w-full max-w-[150mm]"
          />
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 className="text-balance text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Smarter Schooling. <span className="nca-brighter">Brighter Futures.</span>
            </h2>
            <p className="text-lg font-bold">{brandTagline}</p>
            <p className="max-w-xl text-slate/75">
              One record for the school. A message to every parent, the same day. An AI tutor for every child, on your own
              syllabus. And a principal who knows who understood what.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [productName, '/brand/schoolingroot-icon.svg', 'Principal and office'],
              [teacherAppName, '/brand/teacherroot-icon.svg', 'Teachers'],
              [studentAppName, '/brand/topperroot-icon.svg', 'Students and parents'],
              [focusAppName, '/brand/focuslock-icon.svg', 'Study before screens'],
            ].map(([name, icon, who]) => (
              <div key={name} className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate/10 p-3 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector app icon */}
                <img src={icon} alt="" width={52} height={52} className="h-13 w-13" />
                <b className="text-sm">{name}</b>
                <span className="text-[11px] text-slate/70">{who}</span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl bg-off-white p-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-royal">Inside</p>
            <ol className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {[
                'The question every home asks',
                'Your students, on your own syllabus',
                'Give us your weakest students',
                'Your teachers’ evenings back',
                'Copies checked, results the same day',
                'Every parent, the same day',
                'Screen time, earned',
                'Your whole school on one screen',
                'We only grow when you grow',
              ].map((t, i) => (
                <li key={t} className="flex gap-2">
                  <b className="w-5 text-royal">{i + 2}</b>
                  {t}
                </li>
              ))}
            </ol>
          </div>
        </Page>

        {/* 2 · The question every home asks */}
        <Page n={2} className="bg-midnight text-off-white">
          <Kicker dark>Every evening, in every home</Kicker>
          <p className="text-balance text-4xl font-extrabold leading-tight">
            “Aaj school mein kya padha?”
            <br />
            <span className="text-off-white/60">“Kuch nahi.”</span>
          </p>
          <p className="max-w-2xl text-lg text-off-white/85">
            The parent does not know what was taught. The teacher does not know who understood. The principal finds out at the
            half-yearly, when it is too late to help. Nobody is careless. The school day is simply not joined up.
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              ['The parent', 'What did my child learn today, and how do I help?'],
              ['The teacher', 'Who understood today’s lesson, and who did not?'],
              ['The principal', 'Which class is falling behind, and who needs help now?'],
              ['The child', 'Who helps me at 9 PM when I am stuck?'],
            ].map(([who, q]) => (
              <li key={who} className="rounded-2xl border border-off-white/15 bg-midnight p-4">
                <b className="text-cyan">{who}</b>
                <p className="mt-1 text-off-white/90">{q}</p>
              </li>
            ))}
          </ul>
          <Still id="w31-intime" caption="Same child, same marks. Only the day you find out is different." className="[&_figcaption]:text-off-white/70" />
          <p className="text-xl font-extrabold">{productName} answers all four, the same day. Turn the page.</p>
        </Page>

        {/* 3 · TopperRoot */}
        <Page n={3}>
          <Kicker>{studentAppName} · for every student</Kicker>
          <Title>Your students, brilliant. On your own syllabus.</Title>
          <p className="text-slate/80">
            We map your school’s own syllabus and books, chapter by chapter, so every child studies exactly what was taught in
            class that day, joined to the real world.
          </p>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {TABS.map((t) => (
              <li key={t.name} className="rounded-2xl bg-off-white p-3">
                <b className="text-grape">{t.name}</b>
                <p className="text-sm leading-snug text-slate/80">{t.body}</p>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-3">
            <Still id="w49-labs" caption="A lab, inside the chapter" />
            <Still id="fam-s-tutor" caption="Stuck at 9 PM? The tutor is awake." />
            <Still id="fam-s-practice" caption="Tonight’s practice, made from today’s class" />
            <Still id="w50-english" caption="Ten minutes of spoken English a day" />
          </div>
        </Page>

        {/* 4 · The trial */}
        <Page n={4}>
          <Kicker>This is how sure we are</Kicker>
          <Title>Give us your weakest students.</Title>
          <p className="text-lg text-slate/80">
            Not your toppers. Pick the children who struggle most in every class, and put them on {productName} for the trial.
            Then judge us by them.
          </p>
          <ol className="flex flex-col gap-3">
            {[
              ['You choose', 'the students at the bottom of each class, and tell us where each one is weak.'],
              ['We map', 'their syllabus and set them up in TopperRoot, with their parents on WhatsApp.'],
              ['Every day', 'they practise what was taught that day, ask the tutor without fear, and see their Personal Best grow.'],
              ['At the end', 'you compare, topic by topic, where each child was weak with where the child is now.'],
            ].map(([a, b], i) => (
              <li key={a} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-electric to-violet font-extrabold text-white">
                  {i + 1}
                </span>
                <p className="pt-1.5">
                  <b>{a}</b> {b}
                </p>
              </li>
            ))}
          </ol>
          <Still id="w47-pb" caption="Compared only with themselves: applause for the child who climbs, not only the topper" />
          {guarantee && (
            <p className="flex items-start gap-3 rounded-2xl border-2 border-emerald p-4 text-sm font-bold">
              <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-emerald" />
              {guarantee}
            </p>
          )}
        </Page>

        {/* 5 · Teachers */}
        <Page n={5}>
          <Kicker>{teacherAppName} · for every teacher</Kicker>
          <Title>Give your teachers their evenings back.</Title>
          <p className="text-slate/80">
            Your best teachers carry copies home every weekend, retype the same diary three times and answer parents till late.
            {teacherAppName} takes the typing away, so the time goes back to teaching.
          </p>
          <ul className="flex flex-col gap-2.5">
            <Point title="One tap: “taught today”.">The class diary, tonight’s practice and the parents’ note follow on their own.</Point>
            <Point title="Attendance in one tap,">even when the signal drops.</Point>
            <Point title="AI drafts, the teacher decides.">Lesson plans, worksheets and messages drafted in seconds; nothing goes out until she approves it.</Point>
            <Point title="Respect, not surveillance.">The final word always stays with the teacher.</Point>
          </ul>
          <div className="grid grid-cols-2 gap-3">
            <Still id="w24-taught" caption="One tap, and the rest happens on its own" />
            <Still id="w25-attendance" caption="Attendance in the first period, in one tap" />
            <Still id="w28-drafts" caption="AI drafts the day; the teacher checks it in a minute" />
            <Still id="w29-marking" caption="Forty copies: an evening, not a weekend" />
          </div>
        </Page>

        {/* 6 · Exams */}
        <Page n={6}>
          <Kicker>Exam days</Kicker>
          <Title>Copies checked in an evening. Results the same day. No report cards to type.</Title>
          <ul className="flex flex-col gap-2.5">
            <Point title="AI checks every script first">and flags the doubtful ones. The teacher looks at the flags and approves the rest in one press.</Point>
            <Point title="Marks fill the report cards on their own.">No numbers typed into registers, no report cards made by hand: the whole class in one PDF, one click.</Point>
            <Point title="Parents see the real checked copy,">with each mark beside its answer, the moment the result is published, and it is locked once published.</Point>
            <Point title="Every lost mark has a name.">When the whole class misses one question, that topic is taught again.</Point>
          </ul>
          <div className="grid grid-cols-2 gap-3">
            <Still id="w35-approve" caption="Look at the flagged copies; approve the rest in one press" />
            <Still id="fam-p-results" caption="The parent sees the checked copy, not just a number" />
            <Still id="w37-reportcards" caption="The whole class’s report cards in one click" />
            <Still id="w33-classmiss" caption="The whole class missed one question? Teach it again" />
          </div>
        </Page>

        {/* 7 · Parents */}
        <Page n={7}>
          <Kicker>For every parent · on WhatsApp</Kicker>
          <Title>“Aaj yeh padhaya. Aap usse baat karein.”</Title>
          <p className="text-slate/80">
            The moment the teacher records the lesson, every parent gets a short, personal message in Hindi and English: what
            was taught today, what to ask the child tonight, and how to help. No app to install.
          </p>
          <ul className="flex flex-col gap-2.5">
            <Point title="The parent answers in one tap:">“understood” or “needs help”.</Point>
            <Point title="The teacher sees it the next morning,">child by child, before the first period.</Point>
            <Point title="The principal sees it by class and subject:">who knows what, and who does not, on one screen.</Point>
            <Point title="Fees, notices and PTM slots">arrive in the same chat, paid and booked without a phone call.</Point>
          </ul>
          <div className="grid grid-cols-2 gap-3">
            <Still id="fam-p-daily" caption="“Aaj kya padhaya?” Now Papa knows." />
            <Still id="fam-p-attendance" caption="Attendance and alerts, the same morning" />
            <Still id="fam-p-notices" caption="Notices and PTM slots, booked in a tap" />
            <Still id="wa-pay" caption="The fee reminder, paid inside the chat" />
          </div>
          <p className="rounded-2xl bg-off-white p-4 text-sm font-semibold">
            A data-driven school: the parent, the teacher and the principal see the same day, each from their own side.
          </p>
        </Page>

        {/* 8 · Focus Lock */}
        <Page n={8} className="bg-midnight text-off-white">
          <Kicker dark>{focusAppName} · Learn First. Unlock Next.</Kicker>
          <Title>Screen time, earned.</Title>
          <p className="text-lg text-off-white/85">
            Almost every child now has a phone at home, in cities and in villages alike. Games, videos and social media win
            every evening, unless the phone itself knows what comes first.
          </p>
          <ul className="flex flex-col gap-2.5">
            <Point title="It knows today’s study.">The system knows what was taught in class and what the homework is.</Point>
            <Point title="Games and videos wait">until that day’s homework and study are done; then they open on their own.</Point>
            <Point title="Calls and messages always work,">and the parent’s PIN opens everything when needed.</Point>
            <Point title="A habit, not a fight.">Children earn their entertainment by learning, and get a little better every day.</Point>
          </ul>
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Home from school', 'Games and videos are locked; calls work.'],
              ['Today’s homework', 'Already on the phone, from the class diary.'],
              ['Study and practice', 'Made from what was taught today.'],
              ['Done', 'The apps open on their own. Earned.'],
            ].map(([a, b], i) => (
              <li key={a} className="rounded-2xl border border-off-white/15 bg-midnight p-3">
                <b className="text-sunshine">{i + 1}. {a}</b>
                <p className="mt-1 text-sm text-off-white/85">{b}</p>
              </li>
            ))}
          </ol>
          <div className="grid grid-cols-2 gap-3 [&_figcaption]:text-off-white/70">
            <Still id="fam-s-tasks" caption="Homework that cannot get lost" />
            <Still id="fam-s-focus" caption="“Bas paanch minute aur?” First, today’s study." />
            <Still id="w54-focus" caption="The parent sets it once, in the parent area" />
            <Still id="w51-saver" caption="Low data, and study even without the internet" />
          </div>
        </Page>

        {/* 9 · Principal and office */}
        <Page n={9}>
          <Kicker>{productName} · for the principal and the office</Kicker>
          <Title>Your whole school, on one screen.</Title>
          <p className="text-sm text-slate/80">
            Attendance, learning, exams, fees and staff, each number explaining itself, with today’s decisions waiting for one
            click.
          </p>
          <Image
            src="/showcase/stills/intelligence-dashboard.jpg"
            alt="The principal's intelligence dashboard: who understood today's lessons, topics missed, early warning, exams, fees, staff and payroll, on one screen"
            width={2560}
            height={1640}
            loading="eager"
            className="h-auto w-full rounded-2xl ring-1 ring-slate/10"
          />
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Point title="Staff sign in and out">from their phones, with late arrivals and leave counted for you.</Point>
            <Point title="Payroll in one click">at month end, from the attendance already recorded.</Point>
            <Point title="Fees straight to the school’s account,">with numbered receipts and promises to pay followed up.</Point>
            <Point title="Admissions and certificates">on the same record, without the queue.</Point>
          </ul>
        </Page>

        {/* 10 · The promise and the call */}
        <Page n={10} className="bg-midnight text-off-white">
          <Kicker dark>Our promise</Kicker>
          <p className="text-balance text-4xl font-extrabold leading-tight sm:text-5xl">
            We only grow when <span className="nca-brighter">your school grows.</span>
          </p>
          <p className="max-w-2xl text-lg text-off-white/85">
            We believe in your growth: your students learning more, your teachers spending their time on teaching, your parents
            trusting the school. If that does not happen, we have not done our job.
          </p>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {chips.map((c) => (
              <li key={c} className="flex items-center gap-2.5 rounded-2xl border border-off-white/15 bg-midnight p-3 font-semibold">
                <Icon name="check" className="h-5 w-5 shrink-0 text-leaf" />
                {c}
              </li>
            ))}
          </ul>
          {guarantee && <p className="rounded-2xl border-2 border-leaf p-4 font-bold">{guarantee}</p>}
          <div className="flex flex-col gap-3 rounded-3xl bg-off-white p-6 text-slate">
            <p className="text-2xl font-extrabold">Let’s talk about your school.</p>
            <p>Book a 30-minute call. We will show {productName} with your own classes, and plan the trial with your weakest students.</p>
            <ul className="flex flex-col gap-1 text-lg font-bold">
              <li>{siteUrl.replace('https://', '')}/book-demo</li>
              <li>WhatsApp +{whatsappNumber}</li>
              <li>{contactEmail}</li>
            </ul>
          </div>
          <p className="text-sm text-off-white/70">
            {productName} is a product of {companyName}.
          </p>
        </Page>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.brochure)) }} />
    </>
  );
}
