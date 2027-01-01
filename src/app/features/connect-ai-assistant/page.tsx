import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { FaqBlock } from '@/components/content/FaqBlock';
import { Facts, PageTop } from '@/components/catalog/parts';
import { CTASection } from '@/components/home/CTASection';
import { AssistantLogo } from '@/components/mcp/AssistantLogo';
import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import { assistantChat } from '@/demo-fixture/product-pictures';
import capabilities from '@/content/assistant-capabilities.json';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.aiAssistants);

// The public page for connecting an AI assistant to SchoolingRoot (Decision Log C621). Every sentence follows the
// built code: src/lib/mcp (the OAuth bridge, the tools, the [S…] codes), src/components/mcp/ConnectWizard.tsx (the
// panel) and docs/45–47. It is built and running on test schools, not yet switched on for real schools, and the page
// says so. No "first" claim: other school systems already connect assistants (docs/49 §3).

// What an assistant can look up, by part of the school: built from src/lib/mcp/tools.ts and held in step by
// test/mcp/capabilities.test.ts (C622). Five plain groups; a part is named only while the code really answers for it.
const GROUPS: { title: string; parts: Record<string, string> }[] = [
  { title: 'Children and families', parts: { students: 'student records', parents: 'guardians', admissions: 'admission enquiries' } },
  { title: 'Every day', parts: { attendance: 'attendance', homework: 'homework', timetable: 'the timetable', proxy: 'cover for absent teachers', staff: 'staff leave' } },
  { title: 'Learning', parts: { academics: 'what was taught', exams: 'exams and results', 'early-warning': 'children who need a look', 'learning-genome': 'a child’s own progress', 'curriculum-gap': 'chapters skipped or not tested', recovery: 'missed homework' } },
  { title: 'Money and papers', parts: { fees: 'fees, dues and promises', reports: 'reports', compliance: 'the compliance desk' } },
  { title: 'Parents', parts: { communication: 'notices and replies', pulse: 'the daily class update', ptm: 'parent meetings', events: 'events', complaints: 'complaints' } },
];
const reads = (parts: Record<string, string>) => Object.entries(parts).filter(([id]) => id in capabilities.office.reads).map(([, name]) => name);

const CLAUDE = ASSISTANT_NAMES.claude;
const GPT = ASSISTANT_NAMES.openai;

const steps = [
  {
    title: 'Press Connect',
    body: `In My account, open AI assistants and press Connect next to ${CLAUDE} or ${GPT}. The school’s address is copied for you.`,
  },
  {
    title: 'Sign in and approve',
    body: 'Your assistant opens the SchoolingRoot sign-in. You confirm who you are, see your school and role, and approve.',
  },
  {
    title: 'Ask in plain words',
    body: 'The panel shows Connected. Ask your assistant about your school as you would ask a colleague.',
  },
];

const faqs = [
  {
    question: `Which assistants work?`,
    answer: `${CLAUDE} and ${GPT}, through their custom connector settings. Gemini and others are listed as coming soon until their apps can add a school connector. Which of each assistant’s plans allow custom connectors is decided by its maker, so check your own plan.`,
  },
  {
    question: 'Can teachers connect too?',
    answer: 'Only if the principal switches teachers on. Each teacher then connects with their own sign-in and sees only their own classes. Switching teachers off ends their connections at once.',
  },
  {
    question: 'What can it never do?',
    answer: 'Send WhatsApp messages, take or refund payments, mark the day’s attendance, change passwords, logins or consent, or read another school. Those stay with people in the school app. Press Disconnect in AI assistants to end a connection, or switch assistants off for the whole school; it stops on the very next question.',
  },
  {
    question: 'Can our school use it today?',
    answer: 'It is built and running on test schools. It is switched on for a school when that school starts on SchoolingRoot; ask us for a walkthrough.',
  },
];

const STAYS = [
  { title: 'Children appear as codes', detail: 'A student reaches the assistant as a short code such as [SK7Q2MX], never by name. Phone numbers, Aadhaar, APAAR and admission numbers are left out.' },
  { title: 'A change waits for a person', detail: 'The assistant can prepare a change. SchoolingRoot tries it, rolls it back, shows what would be different, and waits for someone with the right role.' },
  { title: 'Some doors stay shut', detail: 'Salaries, payments, the day’s attendance, logins, consent, files, and anything that sends a message to a parent are closed to every assistant.' },
  { title: 'The school can see it', detail: 'An activity list shows what kind of lookup was made, how many rows and when, for 30 days. It never keeps the question or the answer.' },
];

export default function ConnectAiAssistantPage() {
  return (
    <>
      <PageTop
        label="For schools"
        badge={<span className="rounded-full bg-gold/20 px-3 py-1 text-xs font-bold text-gold-deep">Runs on test schools</span>}
        title="Ask about your school in plain words"
        lead={`Connect ${CLAUDE} or ${GPT}, ask “Which fees are overdue?”, and get an answer from your own records. No child’s name leaves the school. It is not switched on for real schools yet.`}
        actions={
          <>
            <Button href="/book-demo" variant="secondary">
              Book a demo
            </Button>
            <span className="flex items-center gap-4 text-sm text-slate">
              <span className="inline-flex items-center gap-2">
                <AssistantLogo id="claude" className="h-6 w-6" /> {CLAUDE}
              </span>
              <span className="inline-flex items-center gap-2">
                <AssistantLogo id="openai" className="h-6 w-6" /> {GPT}
              </span>
            </span>
          </>
        }
        picture={
          <figure className="min-w-0">
            <div className="space-y-4 rounded-3xl border border-slate/10 bg-white p-5 shadow-xl shadow-sapphire/5">
              <p className="ml-10 rounded-2xl rounded-tr-none bg-royal/10 px-4 py-3 text-slate">{assistantChat.ask}</p>
              <div className="mr-4 rounded-2xl rounded-tl-none bg-off-white px-4 py-3 text-slate">
                <p>{assistantChat.answer}</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {assistantChat.rows.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
              <p className="ml-10 rounded-2xl rounded-tr-none bg-royal/10 px-4 py-3 text-slate">{assistantChat.then}</p>
              <p className="mr-4 rounded-2xl rounded-tl-none bg-off-white px-4 py-3 text-slate">{assistantChat.prepared}</p>
            </div>
            <figcaption className="mt-4 text-center text-sm text-slate/70">
              <span className="font-semibold text-slate">Example.</span> The codes stand for children, whose names stay in the school.
            </figcaption>
          </figure>
        }
      />

      <section aria-labelledby="steps-title" className="bg-white">
        <Container className="py-16">
          <h2 id="steps-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Three steps to connect
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="border-t border-slate/15 pt-5">
                <span aria-hidden="true" className="text-sm font-bold text-royal">{i + 1}</span>
                <h3 className="mt-1 text-lg font-bold text-slate">{s.title}</h3>
                <p className="mt-2 text-slate">{s.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section aria-labelledby="reach-title" data-assistant-reach className="bg-off-white">
        <Container className="py-16">
          <h2 id="reach-title" className="text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            What you can ask about
          </h2>
          <dl className="mt-6 divide-y divide-slate/10 border-y border-slate/10">
            {GROUPS.map((g) => (
              <div key={g.title} className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-6">
                <dt className="font-bold text-slate">{g.title}</dt>
                <dd className="text-slate sm:col-span-2">{reads(g.parts).join(', ')}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 max-w-3xl text-sm text-slate/70">Each person connects with their own sign-in and sees only what their role allows. A teacher, once the principal allows teachers, sees only their own classes.</p>
        </Container>
      </section>

      <Facts title="The school stays in charge" items={STAYS} />

      <section aria-labelledby="faq-title" className="bg-white">
        <Container reading className="py-16">
          <h2 id="faq-title" className="mb-6 text-2xl font-extrabold tracking-tight text-slate sm:text-3xl">
            Questions
          </h2>
          <FaqBlock items={faqs} />
        </Container>
      </section>
      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.aiAssistants)) }} />
    </>
  );
}
