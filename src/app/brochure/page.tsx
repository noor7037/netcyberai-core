import type { ReactNode } from 'react';
import Image from 'next/image';
import { BrandWordmark } from '@/components/brand/BrandWordmark';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { PrintButton } from '@/components/marketing/PrintButton';
import { ProductPicture } from '@/components/catalog/pictures';
import { SchoolHomeExample } from '@/components/catalog/SchoolHomeExample';
import { heroChips, plans } from '@/content/pricing';
import { STUDY_CLASSES_TEXT } from '@/content/study-coverage';
import { pulsePicture } from '@/demo-fixture/product-pictures';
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

// The brochure (founder, C608): an overview for school leadership, in ten A4 pages. 1 cover, 2 executive summary,
// 3 the gap, 4 one record, 5 students, 6 teachers, 7 assessment, 8 home (parents and Focus Lock), 9 leadership,
// operations and data protection, 10 the partnership and the call. Every picture is example data in
// the real screens' layout, or a diagram drawn here; a statement here says no more than the product pages do
// (src/content/catalog.ts), and WhatsApp is always said with its condition. On screen each page is an A4 card; printed, each is one sheet.

const page =
  'relative mx-auto flex w-full max-w-[210mm] flex-col gap-6 overflow-hidden rounded-3xl p-6 shadow-xl sm:aspect-[210/297] sm:p-[13mm] print:h-[297mm] print:w-[210mm] print:max-w-none print:rounded-none print:p-[13mm] print:shadow-none print:[break-after:page]';

function Page({ n, children, className = 'bg-white text-slate' }: { n: number; children: ReactNode; className?: string }) {
  const dark = className.includes('bg-midnight');
  return (
    <section aria-label={`Page ${n}`} className={`${page} ${className}`}>
      {children}
      <footer
        className={`mt-auto flex items-center justify-between border-t pt-3 text-[10px] font-semibold uppercase tracking-[0.16em] ${dark ? 'border-off-white/15 text-off-white/70' : 'border-slate/10 text-slate/70'}`}
      >
        <span>
          {productName} · {brandTagline}
        </span>
        <span>{String(n).padStart(2, '0')}</span>
      </footer>
    </section>
  );
}

function Running({ n, label, dark = false }: { n: number; label: string; dark?: boolean }) {
  return (
    <div className={`flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] ${dark ? 'text-off-white/70' : 'text-slate/70'}`}>
      <span className={dark ? 'text-cyan' : 'text-royal'}>{String(n).padStart(2, '0')}</span>
      <span>{label}</span>
      <span aria-hidden="true" className={`h-px flex-1 ${dark ? 'bg-off-white/20' : 'bg-slate/15'}`} />
    </div>
  );
}

function Headline({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-balance text-[2.15rem] font-extrabold leading-[1.06] tracking-tight">{children}</h2>
      {lead ? <p className="max-w-[62ch] text-[15px] leading-relaxed text-slate/80">{lead}</p> : null}
    </div>
  );
}

function Phone({ src, alt, tall = false, className = '' }: { src: string; alt: string; tall?: boolean; className?: string }) {
  return (
    <Image
      src={`/showcase/brochure/${src}.webp`}
      alt={alt}
      width={tall ? 660 : 640}
      height={tall ? 1384 : 1190}
      loading="eager"
      className={`h-auto rounded-[13%/7%] drop-shadow-[0_18px_28px_rgba(6,18,51,0.22)] ${className}`}
    />
  );
}

function Row({ k, title, children }: { k: string; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[2rem_1fr] gap-3 border-t border-slate/10 pt-3">
      <span className="text-sm font-extrabold text-royal">{k}</span>
      <span className="text-[13.5px] leading-snug text-slate/80">
        <b className="block text-[15px] font-extrabold text-slate">{title}</b>
        {children}
      </span>
    </li>
  );
}

function Principle({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border-l-4 border-royal bg-sky-50 px-5 py-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-royal">{label}</p>
      <p className="mt-1 text-[15px] font-bold leading-snug text-slate">{children}</p>
    </div>
  );
}

const CONTENTS = [
  'Executive summary',
  'The gap every school knows',
  'Four apps, one record',
  'Students',
  'Teachers',
  'Assessment',
  'Home: parents and screens',
  'Leadership and trust',
  'The partnership',
];

const OUTCOMES = [
  { k: '01', t: 'Every child known', b: 'Who needs help this week, and why, instead of after the half-yearly.' },
  { k: '02', t: 'Teachers’ time returned', b: 'The register, the first draft and the message to parents take a few taps. Every decision stays with the teacher.' },
  { k: '03', t: 'Parents as partners', b: 'One message on what was taught and the homework. One digit in reply tells the teacher who needs help.' },
  { k: '04', t: 'Leadership with evidence', b: 'Attendance, learning, fees and staff on one page, every number opening the names behind it.' },
];

const STAKEHOLDERS = [
  { who: 'Chairman and principal', q: 'Which classes are falling behind, and why, before the results?', a: 'The children who need a look, with the reason, and the chapters not yet taught or tested.' },
  { who: 'Teacher', q: 'Who understood today’s lesson, and who did not?', a: 'One list of the children whose parents replied “needs help”, with the lesson.' },
  { who: 'Parent', q: 'What was taught today, and how do I help tonight?', a: 'One message on the lesson and the homework, from the school’s own number.' },
  { who: 'Student', q: 'Who helps me at 9 PM when I am stuck?', a: 'A tutor that explains in Hindi, English or Hinglish, step by step.' },
];

const TABS = [
  { name: 'Home', body: 'Today’s plan. With a linked school, it follows what the class covered.' },
  { name: 'Study', body: 'Chapters to read and hear, with labs, simulations and tests.' },
  { name: 'AI Tutor', body: 'Doubts typed, spoken or photographed, explained step by step.' },
  { name: 'English', body: 'Spoken English practice every day, at the child’s own pace.' },
  { name: 'Draw', body: 'A drawing studio with guided templates.' },
  { name: 'Future', body: 'Careers, entrance exams and scholarships, each entry checked by a person.' },
];

const EXAM_STEPS = [
  { t: 'Scan', b: 'Answer scripts photographed by the class.' },
  { t: 'AI marks', b: 'Every script marked; doubtful answers flagged.' },
  { t: 'Teacher reviews', b: 'Only the flags need a look; the teacher submits.' },
  { t: 'Principal publishes', b: 'Nothing reaches a parent before this.' },
  { t: 'Parents and reports', b: 'The checked copy at home; report cards built from approved marks.' },
];

const FOCUS_STEPS = [
  { t: 'Locked', b: 'Games, videos and social media wait.' },
  { t: 'Today’s study', b: 'The child sees what is still left.' },
  { t: 'Checked answers', b: 'Study counts from answers, not pages opened.' },
  { t: 'Unlocked', b: 'Entertainment, earned.' },
];

const PILOT = [
  { t: 'You choose', b: 'The students who need the most help in each class: not your toppers.' },
  { t: 'We set up', b: 'Your classes and syllabus added, staff trained, your WhatsApp number applied for.' },
  { t: 'They practise', b: 'In TopperRoot, on what was taught, with the tutor beside them.' },
  { t: 'You judge', b: 'Each child compared with their own starting point, topic by topic.' },
];

export default function BrochurePage() {
  const chips = heroChips();
  const from = Math.min(...plans.flatMap((p) => (p.price ? [p.price.monthly] : [])));
  return (
    <>
      <section aria-labelledby="brochure-title" className="bg-off-white print:hidden">
        <Container className="flex flex-col gap-4 pt-12">
          <h1 id="brochure-title" className="text-3xl font-extrabold tracking-tight text-slate sm:text-4xl">
            {productName} brochure
          </h1>
          <p className="max-w-3xl text-lg text-slate/70">
            Ten pages for your board or your staff room: what joins the office, teachers, parents and children, how a child’s data is
            protected, and how to begin. Print it, or save it as a PDF and send it on WhatsApp.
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
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate/70">An overview for school leadership</span>
          </div>
          <div className="mt-6 flex flex-col gap-4">
            <h2 className="text-balance text-[3.4rem] font-extrabold leading-[0.98] tracking-tight text-slate">
              Smarter Schooling.
              <br />
              <span className="text-royal">Brighter Futures.</span>
            </h2>
            <p className="max-w-[44ch] text-lg leading-snug text-slate/80">
              One record for the school, a tutor for every child, a message for every parent, and a principal who knows what needs
              attention today.
            </p>
          </div>
          <div aria-hidden="true" className="relative mt-2 h-[390px] overflow-hidden rounded-[28px] bg-gradient-to-br from-royal via-violet to-midnight">
            <div className="absolute inset-x-0 top-8 flex items-start justify-center gap-5">
              <Phone src="teacher-attendance" alt="" className="mt-14 w-[185px]" />
              <Phone src="tutor" alt="" className="w-[205px]" />
              <Phone src="parent-progress" alt="" className="mt-14 w-[185px]" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-[1fr_1.3fr]">
            <div className="flex flex-col gap-2 text-[13px] text-slate/80">
              <p className="font-extrabold text-slate">Four apps, one record</p>
              <p>
                {productName} for the principal and office · {teacherAppName} for teachers · {studentAppName} for students and
                parents · {focusAppName} for study before screens.
              </p>
            </div>
            <ol className="grid grid-cols-1 gap-x-5 gap-y-1 text-[12.5px] text-slate/80 sm:grid-cols-2">
              {CONTENTS.map((c, i) => (
                <li key={c} className="flex gap-2 border-t border-slate/10 py-1">
                  <span className="w-5 font-extrabold text-royal">{String(i + 2).padStart(2, '0')}</span>
                  {c}
                </li>
              ))}
            </ol>
          </div>
        </Page>

        {/* 2 · Executive summary */}
        <Page n={2}>
          <Running n={2} label="Executive summary" />
          <Headline
            lead={
              <>
                Most schools learn how a term went when the half-yearly results arrive. By then the weeks in which a child fell
                behind cannot be given back. Teachers spend their evenings on registers, marking and messages; parents hear
                about problems as marks; leadership manages from reports assembled after the fact.
              </>
            }
          >
            Every child known. Every day.
          </Headline>
          <p className="max-w-[62ch] text-[15px] leading-relaxed text-slate/80">
            {productName} joins the classroom, the home and the leadership office into one daily loop. What is taught in the
            morning is practised in the evening, checked with the parent, and visible to the teacher and the principal the next
            morning. The result is a school that acts while a child can still be helped.
          </p>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {OUTCOMES.map((o) => (
              <li key={o.k} className="flex flex-col gap-2.5 rounded-2xl border border-slate/10 p-6">
                <span className="text-4xl font-extrabold leading-none text-royal">{o.k}</span>
                <b className="text-xl font-extrabold leading-tight">{o.t}</b>
                <span className="text-[14.5px] leading-snug text-slate/80">{o.b}</span>
              </li>
            ))}
          </ul>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-slate/10 sm:grid-cols-4">
            {[
              ['Apps', 'Four, one per role'],
              ['Record', 'One, for the whole school'],
              ['Languages', 'English and Hindi'],
              ['Parents', 'WhatsApp, no new app'],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 bg-white p-4">
                <dt className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate/70">{k}</dt>
                <dd className="text-[14px] font-extrabold leading-snug text-slate">{v}</dd>
              </div>
            ))}
          </dl>
          <Principle label="How we engage">
            Results first. We begin with a pilot on the students who need the most help, and you judge us by their progress.
          </Principle>
        </Page>

        {/* 3 · The gap */}
        <Page n={3}>
          <Running n={3} label="The gap every school knows" />
          <Headline lead="Between the lesson and the exam lies a term in which nobody can see learning. That is where children fall behind, quietly.">
            The first evidence arrives too late.
          </Headline>
          <figure className="flex flex-col gap-2.5 rounded-2xl border border-slate/10 p-6">
            <svg viewBox="0 0 700 200" role="img" aria-label="A term without daily evidence compared with a term with a signal every school day" className="h-auto w-full">
              <text x="0" y="18" className="fill-slate text-[13px] font-bold">
                A term today
              </text>
              <rect x="0" y="32" width="600" height="40" rx="8" className="fill-slate/5" />
              <line x1="0" y1="52" x2="600" y2="52" className="stroke-slate/30" strokeWidth="2" strokeDasharray="6 6" />
              <text x="300" y="57" textAnchor="middle" className="fill-slate/70 text-[12px] font-semibold">
                No evidence of what was understood
              </text>
              <path d="M640 38 L654 52 L640 66 L626 52 Z" className="fill-tangerine" />
              <text x="700" y="90" textAnchor="end" className="fill-slate text-[12px] font-bold">
                Half-yearly: the first signal
              </text>
              <text x="0" y="128" className="fill-royal text-[13px] font-bold">
                A term with {productName}
              </text>
              <line x1="0" y1="160" x2="654" y2="160" className="stroke-royal" strokeWidth="2" />
              {Array.from({ length: 30 }, (_, i) => (
                <circle key={i} cx={8 + i * 22} cy="160" r="4.5" className="fill-emerald" />
              ))}
              <text x="0" y="192" className="fill-slate/80 text-[12px] font-semibold">
                A signal every school day: taught, practised, checked at home, seen by the teacher.
              </text>
            </svg>
          </figure>
          <div className="overflow-hidden rounded-2xl border border-slate/10">
            <table className="w-full border-collapse text-left text-[13px] leading-snug">
              <thead className="bg-slate text-off-white">
                <tr>
                  <th className="w-[22%] px-4 py-2.5 font-bold">Who</th>
                  <th className="w-[39%] px-4 py-2.5 font-bold">The question they cannot answer today</th>
                  <th className="px-4 py-2.5 font-bold">What they get</th>
                </tr>
              </thead>
              <tbody>
                {STAKEHOLDERS.map((s) => (
                  <tr key={s.who} className="border-t border-slate/10 align-top">
                    <td className="px-4 py-4 font-extrabold text-slate">{s.who}</td>
                    <td className="px-4 py-4 italic text-slate/80">“{s.q}”</td>
                    <td className="px-4 py-4 text-slate">{s.a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-l-4 border-tangerine pl-4 text-2xl font-extrabold leading-snug text-slate">{productName} answers all four, the same day.</p>
        </Page>

        {/* 4 · One platform */}
        <Page n={4}>
          <Running n={4} label="Four apps, one record" />
          <Headline lead="Four apps for four roles, all writing to one school record. Information is entered once and every person who needs it sees it at the same moment, in the form that suits their role.">
            Enter once. Everyone knows.
          </Headline>
          <div className="flex flex-col gap-3">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: 'schoolingroot', name: productName, who: 'Principal and office', where: 'Phone or computer' },
                { icon: 'teacherroot', name: teacherAppName, who: 'Teachers', where: 'On their phone' },
                { icon: 'topperroot', name: studentAppName, who: 'Students and parents', where: 'Web and Android' },
                { icon: 'focuslock', name: focusAppName, who: 'Study before screens', where: 'Its own Android app' },
              ].map((a) => (
                <li key={a.name} className="flex flex-col items-start gap-2 rounded-2xl border border-slate/10 p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element -- fixed vector icons */}
                  <img src={`/brand/${a.icon}-icon.svg`} alt="" width={44} height={44} className="h-11 w-11 rounded-xl" />
                  <b className="text-[15px] font-extrabold leading-tight">{a.name}</b>
                  <span className="text-[12.5px] leading-snug text-slate/80">
                    {a.who}
                    <br />
                    {a.where}
                  </span>
                </li>
              ))}
            </ul>
            <div aria-hidden="true" className="mx-auto h-5 w-px bg-royal" />
            <div className="rounded-2xl bg-slate px-5 py-4 text-off-white">
              <p className="text-[15px] font-extrabold">One school record</p>
              <p className="text-[13px] text-off-white/80">
                Students, classes, lessons, attendance, homework, marks, fees, staff and consent. Parents need no app: they are
                reached on WhatsApp once the school’s own number is approved.
              </p>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-1 items-center gap-6 sm:grid-cols-[1fr_170px]">
            <div className="flex flex-col gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-royal">One example, 8:45 in the morning</p>
              <ol className="flex flex-col gap-3">
                <Row k="1" title="The teacher marks the register">
                  Everyone starts present in {teacherAppName}. One tap marks Aarav absent.
                </Row>
                <Row k="2" title="The parent is told">
                  In {studentAppName} if the family is linked, and on WhatsApp once the school’s number is approved.
                </Row>
                <Row k="3" title="The principal’s view updates">
                  Attendance by class, and the classes still to be marked, without a phone call.
                </Row>
              </ol>
            </div>
            <Phone src="parent-alert" alt="The parent's app: Aarav was marked absent in 6-A at 8:45, with a button to send a leave note" className="mx-auto w-[165px]" />
          </div>
        </Page>

        {/* 5 · Students */}
        <Page n={5}>
          <Running n={5} label={`Students · ${studentAppName}`} />
          <Headline lead={`Chapters for ${STUDY_CLASSES_TEXT}, a tutor that answers in the child’s own language, and labs that make an idea move. It works at home with or without the school, and follows the class when the two are linked.`}>
            A patient tutor for every child, at home.
          </Headline>
          <div className="grid flex-1 grid-cols-1 items-start gap-8 sm:grid-cols-[250px_1fr]">
            <Phone src="tutor" alt={`${studentAppName}'s AI tutor explaining an equation step by step`} className="mx-auto w-[250px]" />
            <ul className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
              {TABS.map((t, i) => (
                <li key={t.name} className="flex flex-col gap-1 border-t-2 border-royal/80 pt-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate/70">Tab {i + 1}</span>
                  <b className="text-[16px] font-extrabold">{t.name}</b>
                  <span className="text-[13px] leading-snug text-slate/80">{t.body}</span>
                </li>
              ))}
            </ul>
          </div>
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { t: 'Linked by one code', b: 'The school office gives the family a one-time code.' },
              { t: 'The school’s day at home', b: 'Attendance, homework, notices, timetable and published results.' },
              { t: 'Today’s lesson, tonight’s practice', b: 'Practice made from what the class covered today.' },
            ].map((s, i) => (
              <li key={s.t} className="flex flex-col gap-1 rounded-2xl bg-slate/5 p-4">
                <span className="text-xs font-extrabold text-royal">Step {i + 1}</span>
                <b className="text-[14.5px] font-extrabold leading-tight">{s.t}</b>
                <span className="text-[12.5px] leading-snug text-slate/80">{s.b}</span>
              </li>
            ))}
          </ol>
          <Principle label="Personal Best">
            Each child is measured against their own past, never against classmates. Small wins are celebrated, so the children
            who struggle keep going.
          </Principle>
        </Page>

        {/* 6 · Teachers */}
        <Page n={6}>
          <Running n={6} label={`Teachers · ${teacherAppName}`} />
          <Headline lead="The best teachers carry the heaviest load: registers, homework chasing, marking and the same message typed three times. We make that work smaller and leave every decision with them.">
            Less writing. More teaching.
          </Headline>
          <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-[1.35fr_1fr]">
            <ProductPicture k="teacher" />
            <figure className="flex flex-col items-center gap-4">
              <Phone src="teacher-attendance" alt={`${teacherAppName}: a class with one child marked absent`} className="w-full max-w-[225px]" />
              <figcaption className="text-sm text-slate/70">Attendance: tap only who is absent</figcaption>
            </figure>
          </div>
          <ol className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            <Row k="01" title="Know who needs you">
              The children whose parents replied “needs help”, and those whose attendance or homework is slipping.
            </Row>
            <Row k="02" title="Write it once">
              Homework goes to every section you teach. The lesson you record becomes the message to parents.
            </Row>
            <Row k="03" title="First drafts in seconds">
              Lesson plans, worksheets and messages drafted by AI. Nothing goes out until the teacher approves it.
            </Row>
            <Row k="04" title="Support, not surveillance">
              Tools for the teacher, not a monitor of the teacher. The final word always stays with them.
            </Row>
          </ol>
          <p className="border-l-4 border-tangerine pl-4 text-xl font-extrabold leading-snug text-slate">
            The goal is not a faster teacher. It is a teacher with time to teach.
          </p>
        </Page>

        {/* 7 · Assessment */}
        <Page n={7}>
          <Running n={7} label="Assessment" />
          <Headline lead="The AI reads the answer sheets and suggests marks. The teacher looks at the ones it was not sure of and approves the rest. Report cards are made from the approved marks.">
            Copies read by AI. Marks approved by the teacher.
          </Headline>
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-5">
            {EXAM_STEPS.map((s, i) => (
              <li key={s.t} className="flex flex-col gap-1.5 rounded-2xl bg-slate/5 p-3.5">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-royal text-xs font-extrabold text-white">{i + 1}</span>
                <b className="text-[14px] font-extrabold leading-tight">{s.t}</b>
                <span className="text-[12px] leading-snug text-slate/80">{s.b}</span>
              </li>
            ))}
          </ol>
          <div className="grid flex-1 grid-cols-1 items-start gap-8 sm:grid-cols-[1fr_215px]">
            <ol className="flex flex-col gap-3">
              <Row k="01" title="The real copy reaches home">
                A family linked in {studentAppName} sees the checked paper with the marks beside each answer, once the result is
                published.
              </Row>
              <Row k="02" title="No report card is typed">
                Marks flow from the approved scripts into report cards for the whole class, ready to print.
              </Row>
              <Row k="03" title="Every lost mark has a name">
                Marks are kept by chapter and topic, so the teacher can see what to teach again before the next exam.
              </Row>
              <Row k="04" title="Fair by design">
                Personal Best compares each child with their own past results, never with classmates.
              </Row>
            </ol>
            <Phone src="teacher-marks" alt={`${teacherAppName}: a fractions check marked out of 20 with Personal Best tags, submitted for approval`} className="mx-auto w-[215px]" />
          </div>
          <Principle label="Accountability">
            AI proposes, the teacher reviews, the principal publishes. No mark reaches a parent before that.
          </Principle>
        </Page>

        {/* 8 · Home */}
        <Page n={8}>
          <Running n={8} label="Home: parents and screens" />
          <Headline lead="A parent receives what was taught and the homework from the school’s own WhatsApp number once Meta approves it. One digit in reply tells the teacher if the child needs help.">
            The school day continues at home.
          </Headline>
          <figure className="flex flex-col gap-2">
            <div className="overflow-hidden rounded-[22px] border border-slate/10 bg-off-white">
              <p className="bg-emerald px-5 py-2.5 text-[13px] font-bold text-white">{pulsePicture.school} on WhatsApp</p>
              <div className="flex flex-col gap-2.5 p-4 text-[13px] leading-snug text-slate">
                <p className="max-w-[80%] rounded-2xl rounded-tl-none bg-white px-4 py-3">
                  {pulsePicture.message.join(' ')} {pulsePicture.ask}
                </p>
                <p className="self-end rounded-2xl rounded-tr-none bg-turquoise/15 px-5 py-2 font-bold">{pulsePicture.reply}</p>
              </div>
            </div>
            <figcaption className="text-[11px] text-slate/70">Example, with an invented school.</figcaption>
          </figure>
          <blockquote className="flex flex-col gap-1">
            <p lang="hi" className="text-2xl font-extrabold leading-snug text-slate">
              “आज यह पढ़ाया गया। अपने बच्चे से इस पर बात करें।”
            </p>
            <p className="text-[13px] italic text-slate/80">“This is what was taught today. Talk to your child about it.”</p>
          </blockquote>
          <ol className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            <Row k="01" title="Personal, not broadcast">
              Each message goes to one parent, about that child’s class. There is no group.
            </Row>
            <Row k="02" title="The answer reaches the teacher">
              1 for understood, 2 for needs help. A “2” puts the child on the teacher’s list to follow up.
            </Row>
          </ol>
          <div className="flex flex-col gap-4 rounded-[22px] bg-midnight p-6 text-off-white">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xl font-extrabold">{focusAppName}: Learn first. Unlock next.</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan">A separate Android app</p>
            </div>
            <p className="max-w-[64ch] text-[13.5px] leading-relaxed text-off-white/80">
              Almost every child now has a phone, and games and social media win every evening. {focusAppName} keeps them locked
              until today’s study in {studentAppName} is done. Entertainment becomes something earned, and study
              becomes a habit, not a fight.
            </p>
            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FOCUS_STEPS.map((s, i) => (
                <li key={s.t} className="rounded-xl border border-off-white/15 bg-midnight p-3">
                  <b className="block text-[13px] font-extrabold text-cyan">
                    {i + 1}. {s.t}
                  </b>
                  <span className="text-[12px] leading-snug text-off-white/80">{s.b}</span>
                </li>
              ))}
            </ol>
            <p className="text-[12px] text-off-white/70">Calls and messages always work. The parent’s PIN opens everything when needed.</p>
          </div>
        </Page>

        {/* 9 · Leadership and trust */}
        <Page n={9}>
          <Running n={9} label="Leadership and trust" />
          <Headline lead="The first page opens with what is waiting for a decision, then the numbers. Each one opens the names behind it and says how it was counted.">
            Leadership with evidence, not reports.
          </Headline>
          <div className="grid grid-cols-1 items-start gap-8 sm:grid-cols-[1.1fr_1fr]">
            <figure className="flex flex-col gap-1.5">
              <SchoolHomeExample compact />
              <figcaption className="text-[11px] text-slate/70">The principal’s dashboard, with an invented school and numbers.</figcaption>
            </figure>
            <div className="flex flex-col gap-7">
              <div className="flex flex-col gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-royal">The office, run from the same record</p>
                <ul className="flex flex-col gap-2.5 text-[14px] leading-snug text-slate/80">
                  <li>
                    <b className="text-slate">Staff sign in and out</b> from their phones; late arrivals and leave counted.
                  </li>
                  <li>
                    <b className="text-slate">Salaries</b> drafted from attendance, checked by one person and approved by the principal.
                  </li>
                  <li>
                    <b className="text-slate">Fees</b> straight to the school’s account, with numbered receipts and follow-up.
                  </li>
                  <li>
                    <b className="text-slate">Admissions and certificates</b> on the same record, without the queue.
                  </li>
                </ul>
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-royal">Children’s data, protected by the product</p>
                <ul className="flex flex-col gap-2.5 text-[14px] leading-snug text-slate/80">
                  <li>
                    <b className="text-slate">Each school isolated</b> inside the database, which is in Mumbai.
                  </li>
                  <li>
                    <b className="text-slate">Consent on the record</b> per child, guardian and purpose; every message type is off
                    until a parent opts in.
                  </li>
                  <li>
                    <b className="text-slate">A list of every change</b> that staff cannot edit or delete.
                  </li>
                  <li>
                    <b className="text-slate">No advertising or tracking scripts</b> on any signed-in page.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </Page>

        {/* 10 · The partnership */}
        <Page n={10} className="bg-midnight text-off-white">
          <Running n={10} label="The partnership" dark />
          <div className="flex flex-col gap-3">
            <h2 className="text-balance text-[2.6rem] font-extrabold leading-[1.02] tracking-tight">
              We grow only when
              <br />
              <span className="text-cyan">your school grows.</span>
            </h2>
            <p className="max-w-[60ch] text-[15px] leading-relaxed text-off-white/80">
              We believe in your growth: students learning more, teachers teaching more, parents trusting the school more. We
              would rather earn that trust than ask for it, so we start where results are hardest to earn.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan">The pilot</p>
            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              {PILOT.map((s, i) => (
                <li key={s.t} className="flex flex-col gap-1.5 border-t-2 border-cyan pt-3">
                  <span className="text-2xl font-extrabold leading-none text-off-white">{String(i + 1).padStart(2, '0')}</span>
                  <b className="text-[15px] font-extrabold">{s.t}</b>
                  <span className="text-[12.5px] leading-snug text-off-white/80">{s.b}</span>
                </li>
              ))}
            </ol>
          </div>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {chips.map((c) => (
              <li key={c} className="rounded-xl border border-off-white/15 bg-midnight px-4 py-2.5 text-[13px] font-semibold">
                {c}
              </li>
            ))}
          </ul>
          <p className="rounded-xl border border-cyan/50 bg-midnight px-4 py-3 text-[14px] font-bold text-off-white">
            From ₹{from} a student a month. Every plan and price is on {siteUrl.replace(/^https?:\/\//, '')}/pricing.
          </p>
          <div className="mt-auto flex flex-col gap-3 rounded-2xl bg-white p-6 text-slate sm:flex-row sm:items-end sm:justify-between">
            <div className="flex max-w-[34ch] flex-col gap-1">
              <p className="text-xl font-extrabold">Let’s talk about your school.</p>
              <p className="text-[13px] leading-snug text-slate/80">
                A 30-minute call. We show {productName} running on your own classes and plan the pilot with you.
              </p>
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate/70">
                {productName} is a product of {companyName}
              </p>
            </div>
            <ul className="flex flex-col gap-1 text-[13px] font-bold text-slate">
              <li>{siteUrl.replace(/^https?:\/\//, '')}/book-demo</li>
              <li>WhatsApp +{whatsappNumber}</li>
              <li>{contactEmail}</li>
            </ul>
          </div>
        </Page>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.brochure)) }} />
    </>
  );
}
