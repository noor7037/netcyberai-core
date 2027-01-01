import Image from 'next/image';
import type { ReactNode } from 'react';
import { SchoolHomeExample } from '@/components/catalog/SchoolHomeExample';
import { Icon } from '@/components/visual/Icons';
import { plans } from '@/content/pricing';
import {
  admissionsPicture,
  attendancePicture,
  compliancePicture,
  EXAMPLE_STUDENTS,
  feesPicture,
  flagsPicture,
  focusPicture,
  pulsePicture,
  recordPicture,
  reportsPicture,
  resultsPicture,
  schoolsPicture,
  teacherPicture,
} from '@/demo-fixture/product-pictures';

// One picture a page: a small, readable drawing of the real screen with example data, or a real document the app
// prints. Server-drawn HTML, so it is sharp at any size, readable by a screen reader and costs almost nothing to load.
// Nothing in a picture can be pressed: what looks like a button is text.

export type PictureKey =
  | 'record'
  | 'fees'
  | 'attendance'
  | 'results'
  | 'pulse'
  | 'compliance'
  | 'reports'
  | 'flags'
  | 'focus'
  | 'home'
  | 'certificate'
  | 'report-card'
  | 'teacher'
  | 'admissions'
  | 'price'
  | 'schools';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

function Card({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate/10 bg-white shadow-xl shadow-sapphire/5">
      <div className="flex items-baseline justify-between gap-3 border-b border-slate/10 px-5 py-4">
        <span className="font-bold text-slate">{title}</span>
        {aside ? <span className="shrink-0 text-sm text-slate/70">{aside}</span> : null}
      </div>
      {children}
    </div>
  );
}

function Phone({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-[21rem] rounded-[2.25rem] border border-slate/10 bg-white p-2 shadow-xl shadow-sapphire/10">
      <div className={`overflow-hidden rounded-[1.75rem] ${dark ? 'bg-midnight text-white' : 'bg-off-white'}`}>{children}</div>
    </div>
  );
}

const Pill = ({ children, tone = 'quiet' }: { children: ReactNode; tone?: 'quiet' | 'due' | 'good' | 'promise' }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-bold ${
      { quiet: 'bg-slate/5 text-slate', due: 'bg-coral/15 text-coral-deep', good: 'bg-turquoise/15 text-emerald', promise: 'bg-royal/10 text-royal-deep' }[tone]
    }`}
  >
    {children}
  </span>
);

function RecordPicture() {
  const r = recordPicture;
  return (
    <Card title="Student record">
      <div className="flex items-center gap-4 px-5 py-4">
        <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sapphire text-sm font-bold text-white">AM</span>
        <div className="min-w-0">
          <p className="text-lg font-bold text-slate">{r.name}</p>
          <p className="text-sm text-slate/70">{r.line}</p>
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-px border-y border-slate/10 bg-slate/10 sm:grid-cols-2">
        {r.used.map((u) => (
          <div key={u.label} className="bg-white px-5 py-3">
            <dt className="text-xs text-slate/70">{u.label}</dt>
            <dd className="text-sm font-semibold text-slate">{u.value}</dd>
          </div>
        ))}
      </dl>
      <div className="px-5 py-4">
        <p className="text-xs text-slate/70">Family</p>
        <ul className="mt-1 text-sm text-slate">
          {r.family.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <p className="mt-3 flex gap-2 text-sm text-emerald">
          <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" /> {r.consent}
        </p>
      </div>
    </Card>
  );
}

function FeesPicture() {
  const f = feesPicture;
  return (
    <Card title="Fees" aside={f.date}>
      <div className="border-b border-slate/10 bg-off-white px-5 py-4">
        <p className="text-xs text-slate/70">Waiting for you: look for it in the bank</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="min-w-0 text-slate">
            <span className="font-bold">{f.check.amount}</span> <span className="text-sm">{f.check.family}</span>
            <span className="block text-sm text-slate/70">{f.check.note}</span>
          </p>
          <span className="shrink-0 rounded-lg bg-sapphire px-3 py-2 text-sm font-semibold text-white">Found in bank</span>
        </div>
      </div>
      <p className="px-5 pt-4 text-xs text-slate/70">Follow up unpaid fees</p>
      <ul className="divide-y divide-slate/10">
        {f.follow.map((x) => (
          <li key={x.family} className="flex items-center justify-between gap-3 px-5 py-3">
            <p className="min-w-0 text-sm text-slate">
              <span className="block font-semibold">{x.family}</span>
              <span className="text-slate/70">{x.detail}</span>
            </p>
            <Pill tone={x.tone}>{x.state}</Pill>
          </li>
        ))}
      </ul>
      <p className="border-t border-slate/10 px-5 py-3 text-sm text-emerald">
        <span className="font-semibold">Receipt {f.receipt.number}</span>
        <span className="block text-slate/70">{f.receipt.line}</span>
      </p>
    </Card>
  );
}

function AttendancePicture() {
  const a = attendancePicture;
  return (
    <Phone>
      <div className="border-b border-slate/10 bg-white px-5 py-4">
        <p className="text-xs text-slate/70">Attendance</p>
        <p className="font-bold text-slate">{a.title}</p>
      </div>
      <ul className="divide-y divide-slate/10 bg-white">
        {a.rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between gap-3 px-5 py-3">
            <span className="text-sm font-semibold text-slate">{r.name}</span>
            <Pill tone={r.mark === 'Present' ? 'good' : r.mark === 'Absent' ? 'due' : 'promise'}>{r.mark}</Pill>
          </li>
        ))}
      </ul>
      <div className="px-5 py-4">
        <p className="text-sm text-slate">{a.summary}</p>
        <p className="mt-3 rounded-xl bg-sapphire px-4 py-3 text-center text-sm font-semibold text-white">Submit attendance</p>
        <p className="mt-3 text-xs text-slate/70">{a.offline}</p>
      </div>
    </Phone>
  );
}

function ResultsPicture() {
  const r = resultsPicture;
  return (
    <Card title={r.title}>
      <div className="flex flex-wrap gap-2 px-5 pt-4">
        <Pill tone="good">{r.ready}</Pill>
        <Pill tone="promise">{r.look}</Pill>
      </div>
      <div className="px-5 py-4">
        <p className="text-sm font-semibold text-slate">{r.question}</p>
        <p className="mt-2 rounded-2xl bg-off-white px-4 py-3 text-sm italic text-slate">{r.answer}</p>
        <ul className="mt-3 divide-y divide-slate/10 text-sm text-slate">
          {r.steps.map((s) => (
            <li key={s.text} className="flex justify-between gap-3 py-2">
              <span>{s.text}</span>
              <span className="shrink-0 font-semibold tabular-nums">{s.mark}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate/10 bg-off-white px-5 py-4">
        <span className="font-bold text-slate">{r.suggestion}</span>
        <span className="flex gap-2 text-sm font-semibold">
          <span className="rounded-lg border border-slate/30 px-3 py-2 text-slate">Change</span>
          <span className="rounded-lg bg-sapphire px-3 py-2 text-white">Approve</span>
        </span>
      </div>
    </Card>
  );
}

function PulsePicture() {
  const p = pulsePicture;
  return (
    <div>
      <Phone>
        <div className="bg-emerald px-5 py-4 text-white">
          <p className="font-bold">{p.school}</p>
          <p className="text-xs">The school’s own WhatsApp number</p>
        </div>
        <div className="space-y-3 px-4 py-5 text-sm">
          <div className="mr-8 rounded-2xl rounded-tl-none bg-white px-4 py-3 text-slate shadow-sm">
            {p.message.map((m) => (
              <p key={m} className="mb-2">{m}</p>
            ))}
            <p className="text-slate/70">{p.ask}</p>
          </div>
          <div className="flex justify-end">
            <p className="rounded-2xl rounded-tr-none bg-turquoise/15 px-5 py-2 font-semibold text-slate">{p.reply}</p>
          </div>
          <p className="mr-8 rounded-2xl rounded-tl-none bg-white px-4 py-3 text-slate shadow-sm">{p.thanks}</p>
        </div>
      </Phone>
      <div className="relative mx-auto -mt-4 max-w-[19rem] rounded-2xl border border-slate/10 bg-white px-4 py-3 text-sm shadow-xl shadow-sapphire/10">
        <p className="text-xs text-slate/70">In the teacher’s list</p>
        <p className="font-semibold text-slate">{p.followUp}</p>
      </div>
    </div>
  );
}

function CompliancePicture() {
  const c = compliancePicture;
  return (
    <Card title={c.title}>
      <dl className="grid grid-cols-3 gap-px border-b border-slate/10 bg-slate/10">
        {c.counts.map((n) => (
          <div key={n.label} className="bg-white px-3 py-4 text-center">
            <dd className="text-2xl font-extrabold tabular-nums text-slate">{n.value}</dd>
            <dt className="text-xs text-slate/70">{n.label}</dt>
          </div>
        ))}
      </dl>
      <ul className="divide-y divide-slate/10">
        {c.rows.map((r) => (
          <li key={r.field} className="px-5 py-4 text-sm text-slate">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{r.field}</span>
              <Pill tone={r.verdict.startsWith('Real') ? 'due' : 'promise'}>{r.verdict}</Pill>
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <dt className="text-xs text-slate/70">School record</dt>
                <dd>{r.school}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate/70">As printed on Aadhaar</dt>
                <dd>{r.aadhaar}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <p className="border-t border-slate/10 bg-off-white px-5 py-4 text-sm text-slate">{c.register}</p>
    </Card>
  );
}

function ReportsPicture() {
  const r = reportsPicture;
  const cell = (i: number) => `py-3 ${i === 0 ? 'pl-5 pr-2 text-left' : 'px-2 text-right last:pr-5'} ${i === 1 ? 'hidden sm:table-cell lg:hidden xl:table-cell' : i === 3 ? 'hidden sm:table-cell' : ''}`;
  return (
    <Card title={r.title} aside={r.dates}>
      <table className="w-full text-sm tabular-nums text-slate">
        <thead>
          <tr className="border-b border-slate/10">
            {r.columns.map((c, i) => (
              <th key={c} scope="col" className={`${cell(i)} text-xs font-semibold`}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.rows.map((row) => (
            <tr key={row[0]} className="border-b border-slate/10">
              {row.map((v, i) => (
                <td key={r.columns[i]} className={cell(i)}>{v}</td>
              ))}
            </tr>
          ))}
          <tr className="bg-off-white font-bold">
            {r.total.map((v, i) => (
              <td key={r.columns[i]} className={cell(i)}>{v}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="flex items-center gap-2 border-t border-slate/10 px-5 py-4 text-sm font-semibold text-royal">
        <Icon name="download" className="h-4 w-4" /> Download CSV
      </p>
    </Card>
  );
}

function FlagsPicture() {
  const f = flagsPicture;
  return (
    <Card title={f.title}>
      <ul className="divide-y divide-slate/10">
        {f.rows.map((r) => (
          <li key={r.child} className="px-5 py-4">
            <p className="font-semibold text-slate">{r.child}</p>
            <ul className="mt-1 list-disc pl-5 text-sm text-slate">
              {r.why.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-slate/70">
              What was done: <span className="font-semibold text-slate">{r.next}</span>
            </p>
          </li>
        ))}
      </ul>
      <p className="border-t border-slate/10 bg-off-white px-5 py-4 text-sm text-slate/70">{f.note}</p>
    </Card>
  );
}

function FocusPicture() {
  const f = focusPicture;
  return (
    <Phone dark>
      <div className="px-6 py-10 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector app icon */}
        <img src="/brand/focuslock-icon.svg" alt="" width={72} height={72} className="mx-auto h-16 w-16 rounded-2xl" />
        <p className="mt-5 text-2xl font-extrabold">{f.title}</p>
        <p className="mt-1 text-sm">{f.left}</p>
      </div>
      <ul className="mx-4 divide-y divide-slate/10 rounded-2xl bg-white text-left text-sm text-slate">
        {f.tasks.map((t) => (
          <li key={t.text} className="flex items-center gap-3 px-4 py-3">
            <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${t.done ? 'bg-emerald text-white' : 'border border-slate/30'}`}>
              {t.done ? <Icon name="check" className="h-3 w-3" /> : null}
            </span>
            <span className={t.done ? 'text-slate/70' : 'font-semibold'}>
              {t.text}
              <span className="sr-only">{t.done ? ', done' : ', still to do'}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="px-6 py-8 text-center text-sm font-semibold">{f.calls}</p>
    </Phone>
  );
}

function TeacherPicture() {
  const d = teacherPicture;
  return (
    <Phone>
      <div className="bg-sapphire px-5 py-5 text-white">
        <p className="text-xs">TeacherRoot · My Day</p>
        <p className="mt-1 text-xl font-bold">{d.hello}</p>
        <p className="text-sm">{d.waiting}</p>
      </div>
      <ul className="space-y-3 px-4 py-4">
        {d.todo.map((x) => (
          <li key={x.title} className="flex items-center justify-between gap-3 rounded-2xl border border-slate/10 bg-white px-4 py-3">
            <p className="min-w-0 text-sm text-slate">
              <span className="block font-semibold">{x.title}</span>
              <span className="text-slate/70">{x.detail}</span>
            </p>
            <span className="shrink-0 rounded-lg bg-royal/10 px-3 py-2 text-sm font-bold text-royal-deep">{x.action}</span>
          </li>
        ))}
      </ul>
      <p className="flex gap-2 px-5 pb-5 text-sm text-emerald">
        <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" /> {d.done}
      </p>
    </Phone>
  );
}

function AdmissionsPicture() {
  const a = admissionsPicture;
  return (
    <Card title={a.title} aside="3">
      <ul className="divide-y divide-slate/10">
        {a.rows.map((r) => (
          <li key={r.child} className="px-5 py-4 text-sm text-slate">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{r.child}</span>
              <span className={`shrink-0 text-xs font-bold ${r.when === 'Today' ? 'text-slate' : 'text-coral-deep'}`}>{r.when}</span>
            </div>
            <p className="mt-1 text-slate/70">{r.detail}</p>
            <p className="mt-2 flex"><Pill tone="promise">{r.stage}</Pill></p>
          </li>
        ))}
      </ul>
      <p className="border-t border-slate/10 bg-off-white px-5 py-4 text-sm text-slate">{a.quiet}</p>
    </Card>
  );
}

function SchoolsPicture() {
  const s = schoolsPicture;
  return (
    <Card title="Choose the school to open" aside={s.person}>
      <ul className="divide-y divide-slate/10">
        {s.schools.map((x) => (
          <li key={x.name} className="flex items-center justify-between gap-3 px-5 py-4">
            <p className="min-w-0 text-sm text-slate">
              <span className="block font-semibold">{x.name}</span>
              <span className="text-slate/70">{x.role}</span>
            </p>
            {x.here ? <Pill tone="good">You are here</Pill> : <Icon name="arrow" className="h-5 w-5 shrink-0 text-royal" />}
          </li>
        ))}
      </ul>
      <p className="border-t border-slate/10 bg-off-white px-5 py-4 text-sm text-slate/70">Each school has its own records, staff and settings.</p>
    </Card>
  );
}

// Worked out from the plans' own prices, never typed.
function PricePicture() {
  const starter = plans.find((p) => p.id === 'starter')!;
  const monthly = starter.price!.monthly;
  return (
    <Card title={`A school of ${EXAMPLE_STUDENTS} students`} aside={starter.name}>
      <dl className="divide-y divide-slate/10 text-slate">
        {[
          ['First month', 'Free'],
          ['Setup and training', 'Free'],
          ['Each student, each month', inr(monthly)],
        ].map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-3 px-5 py-4">
            <dt className="text-sm">{k}</dt>
            <dd className="font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
        <div className="bg-off-white px-5 py-6">
          <dt className="text-sm">The school pays, each month</dt>
          <dd className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight">{inr(monthly * EXAMPLE_STUDENTS)}</dd>
        </div>
      </dl>
    </Card>
  );
}

function DocumentPicture({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="mx-auto max-w-[30rem] overflow-hidden rounded-md border border-slate/10 bg-white shadow-xl shadow-sapphire/10">
      <Image src={src} alt={alt} width={910} height={1287} sizes="(min-width: 1024px) 480px, 90vw" className="h-auto w-full" />
    </div>
  );
}

const PICTURES: Record<PictureKey, { caption: string; node: () => ReactNode }> = {
  record: { caption: 'One student’s page. Invented names.', node: RecordPicture },
  fees: { caption: 'The accounts desk in the morning. Invented families and amounts.', node: FeesPicture },
  attendance: { caption: 'Marking a class on a phone. Invented names.', node: AttendancePicture },
  results: { caption: 'An answer the teacher is checking. Invented class.', node: ResultsPicture },
  pulse: { caption: 'The day’s message, as a parent sees it once the school’s WhatsApp is approved. Invented names.', node: PulsePicture },
  compliance: { caption: 'Names and dates checked before UDISE+ and APAAR. Invented records.', node: CompliancePicture },
  reports: { caption: 'One report for one week. Invented amounts.', node: ReportsPicture },
  flags: { caption: 'Two children who need a look, and why. Invented names.', node: FlagsPicture },
  focus: { caption: 'What the child sees on opening a locked app.', node: FocusPicture },
  home: { caption: 'The principal’s first page. Invented school and numbers.', node: () => <SchoolHomeExample compact /> },
  certificate: { caption: 'A transfer certificate. Invented school and student.', node: () => <DocumentPicture src="/showcase/docs/transfer-certificate.webp" alt="A transfer certificate in English and Hindi, filled for an invented student and marked Example" /> },
  'report-card': { caption: 'A report card with CBSE grades. Invented school and student.', node: () => <DocumentPicture src="/showcase/docs/report-card.webp" alt="A half-yearly report card with marks, grades and remarks for an invented student, marked Example" /> },
  teacher: { caption: 'A teacher’s morning in TeacherRoot. Invented names.', node: TeacherPicture },
  admissions: { caption: 'The office’s list for today. Invented families.', node: AdmissionsPicture },
  price: { caption: 'Worked out from our published price. WhatsApp messages are charged by Meta, separately.', node: PricePicture },
  schools: { caption: 'Choosing a school after signing in. Invented schools.', node: SchoolsPicture },
};

export const PICTURE_KEYS = Object.keys(PICTURES) as PictureKey[];

export function ProductPicture({ k }: { k: PictureKey }) {
  const { caption, node: Node } = PICTURES[k];
  return (
    <figure className="min-w-0">
      <Node />
      <figcaption className="mt-4 text-center text-sm text-slate/70">
        <span className="font-semibold text-slate">Example.</span> {caption}
      </figcaption>
    </figure>
  );
}
