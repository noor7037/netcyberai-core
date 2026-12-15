import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { AnswerFirst } from '@/components/content/AnswerFirst';
import { StepDiagram } from '@/components/content/StepDiagram';
import { FaqBlock } from '@/components/content/FaqBlock';
import { AssistantLogo } from '@/components/mcp/AssistantLogo';
import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import capabilities from '@/content/assistant-capabilities.json';
import { SETTINGS_SCHEMAS } from '@/lib/frameworks/settings-schemas';
import { en } from '@/lib/i18n/messages/en';
import { whatsappLink } from '@/lib/site-config';
import { breadcrumbListJsonLd, buildMetadata, pageMeta, serializeJsonLd } from '@/lib/seo';

export const metadata = buildMetadata(pageMeta.aiAssistants);

// The public page for connecting an AI assistant to SchoolingRoot (Decision Log C621). Every sentence follows the
// built code: src/lib/mcp (the OAuth bridge, the tools, the [S…] codes), src/components/mcp/ConnectWizard.tsx (the
// panel) and docs/45–47. It is built and running on test schools, not yet switched on for real schools, and the page
// says so. No "first" claim: other school systems already connect assistants (docs/49 §3).

// What an assistant can look up and prepare, by part of the school: built from src/lib/mcp/tools.ts and held in step by
// test/mcp/capabilities.test.ts (C622).
const label = (id: string) => en[`module.${id}` as keyof typeof en] ?? id;
const names = (areas: Record<string, number>) => Object.keys(areas).map(label).sort((a, b) => a.localeCompare(b));
// A whole form ('timetable') or one field of it ('students:id_card_template', said as the field's own label).
const settingLabel = (entry: string) => {
  const [mod, field] = entry.split(':');
  if (!field) return label(mod);
  return SETTINGS_SCHEMAS.find((x) => x.moduleId === mod)?.fields.find((f) => f.key === field)?.label ?? label(mod);
};
const reach = [
  { who: 'Principal and office', reads: names(capabilities.office.reads), drafts: names(capabilities.office.drafts) },
  { who: 'Teachers, their own classes only', reads: names(capabilities.teacher.reads), drafts: names(capabilities.teacher.drafts) },
];

const CLAUDE = ASSISTANT_NAMES.claude;
const GPT = ASSISTANT_NAMES.openai;

const asks = [
  'What needs my attention today?',
  'Which families have fees overdue, oldest first?',
  'Which classes had low attendance this week?',
  'Which children may be falling behind, and why?',
  'Prepare a timetable change and show me exactly what changes.',
];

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
    question: 'Do children’s names go to the AI company?',
    answer: 'No. A student appears to the assistant as a short code such as [SK7Q2MX], never by name, and phone numbers, Aadhaar, APAAR and admission numbers are left out. Your screen in SchoolingRoot still shows the real names.',
  },
  {
    question: 'Can the assistant change our records on its own?',
    answer: 'No. It can only prepare a change, which SchoolingRoot first tries out and rolls back. The change goes live only when a person with the right role approves it in the school app, and SchoolingRoot checks again that nothing has changed since it was prepared.',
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

export default function ConnectAiAssistantPage() {
  return (
    <Container reading className="flex flex-col gap-12 py-12">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-sapphire sm:text-3xl">Ask your AI assistant about your school</h1>
        <AnswerFirst>
          A principal can connect {CLAUDE} or {GPT} to SchoolingRoot in three steps and ask about attendance, fees and
          children who need help in plain words. The assistant sees only what the person’s role allows, never a
          child’s name, and any change it prepares waits for a person to approve it inside SchoolingRoot.
        </AnswerFirst>
        <div className="flex flex-wrap items-center gap-4 pt-2 text-sm text-slate" aria-label="Assistants that can connect">
          <span className="inline-flex items-center gap-2">
            <AssistantLogo id="claude" className="h-6 w-6" />
            {CLAUDE}
          </span>
          <span className="inline-flex items-center gap-2">
            <AssistantLogo id="openai" className="h-6 w-6" />
            {GPT}
          </span>
          <span className="text-slate/80">Gemini and others when their apps allow it</span>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">What a principal can ask</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-slate">
          {asks.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">How connecting works</h2>
        <div className="mt-6">
          <StepDiagram steps={steps} />
        </div>
      </div>

      <div data-assistant-reach>
        <h2 className="text-xl font-bold text-slate">What an assistant can look up and prepare</h2>
        <p className="mt-2 text-base leading-relaxed text-slate">
          This list is built from the code that answers the assistant, so it changes only when the product does. Every change it prepares waits for a
          person to approve it in SchoolingRoot.
        </p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {reach.map((r) => (
            <div key={r.who} className="rounded-lg border border-slate/15 bg-white p-5">
              <h3 className="text-base font-bold text-slate">{r.who}</h3>
              <p className="mt-3 text-sm font-semibold text-slate">Looks up</p>
              <p className="mt-1 text-sm leading-relaxed text-slate">{r.reads.join(', ')}</p>
              <p className="mt-3 text-sm font-semibold text-slate">Prepares changes in</p>
              <p className="mt-1 text-sm leading-relaxed text-slate">{r.drafts.join(', ')}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate">
          Module settings a principal’s assistant may prepare: {capabilities.settings.map(settingLabel).join(', ')}. Closed to every assistant: payroll and
          salaries, files and downloads, logins and passwords, consent, payments, and anything that sends a message to parents.
        </p>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">Built so the school stays in charge</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-slate">
          <li>Each person connects with their own sign-in; there is no shared school key.</li>
          <li>Every question is checked live against the person’s current role, the school’s switch and the connection itself.</li>
          <li>Children appear as short codes, never by name; contact details and ID numbers are left out.</li>
          <li>Answers are kept short: at most 25 rows a list, so a whole register never leaves in one answer.</li>
          <li>Changes are prepared, tried and rolled back, then approved by a person inside SchoolingRoot.</li>
          <li>The school sees each assistant’s activity: what kind of lookup, which part of the school, how many rows, and when. Never the question or the answer.</li>
        </ul>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate">Frequently asked questions</h2>
        <div className="mt-6">
          <FaqBlock items={faqs} />
        </div>
      </div>

      <div className="rounded-lg bg-sapphire p-8 text-off-white">
        <h2 className="text-xl font-bold">See it with your own assistant</h2>
        <p className="mt-2 text-off-white/90">Message us on WhatsApp and we will connect an assistant to a test school with you.</p>
        <div className="mt-4">
          <Button href={whatsappLink('Hi, I would like to see an AI assistant connected to SchoolingRoot.')} variant="secondary">
            Book a demo
          </Button>
        </div>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbListJsonLd(pageMeta.aiAssistants)) }} />
    </Container>
  );
}
