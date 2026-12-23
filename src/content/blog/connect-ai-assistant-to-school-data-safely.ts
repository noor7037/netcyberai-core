import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import type { BlogPost } from '../contract';

const CLAUDE = ASSISTANT_NAMES.claude;
const GPT = ASSISTANT_NAMES.openai;

// A vendor-neutral checklist (Decision Log C621). Facts about SchoolingRoot follow src/lib/mcp and docs/45–47; facts
// about the assistants come only from the sources listed, checked on the date given. No "first" claim: other school
// systems already offer AI connectors (docs/49 §3).
export const connectAiAssistantToSchoolDataSafely: BlogPost = {
  slug: 'connect-ai-assistant-to-school-data-safely',
  title: `Connecting ${CLAUDE} or ${GPT} to School Data: 7 Questions`,
  description: `Before a principal connects ${CLAUDE}, ${GPT} or any AI assistant to the school’s records, ask who signs in, what the AI company sees, and who approves changes.`,
  publishedOn: '2026-12-15',
  answerFirst: `An AI assistant connected to school software through MCP can answer a principal’s questions from the school’s own records. Before switching one on, ask seven things: who signs in, what the AI company receives, whether names leave, how much one answer carries, who approves changes, what teachers see, and how to disconnect.`,
  body: [
    {
      type: 'paragraph',
      text: `Several school systems, in India and abroad, now let a principal connect ${CLAUDE} or ${GPT} to the school’s records. The connection itself is a standard called MCP, so the questions that matter are not about the protocol but about what each vendor lets through it. This checklist works for any vendor, including us.`,
    },
    { type: 'heading', text: '1. Does each person sign in, or is there one school key?' },
    {
      type: 'paragraph',
      text: 'A shared key pasted into the assistant does not say which person is asking, so it cannot apply a teacher’s or an accountant’s limits. Ask for a sign-in per person (OAuth), where the school system checks the person’s current role on every question, not only on the day they connected.',
    },
    { type: 'heading', text: '2. What does the AI company actually receive?' },
    {
      type: 'paragraph',
      text: 'Whatever the connector returns is sent to the assistant’s maker to be answered. Ask the vendor to show you a real answer as the assistant sees it. If it contains children’s names, phone numbers or ID numbers, those leave the school with every question.',
    },
    { type: 'heading', text: '3. Are children’s names replaced before they leave?' },
    {
      type: 'paragraph',
      text: 'A principal rarely needs a child’s name to understand a pattern. A connector can send a short code instead and keep the name on the school’s own screen. In SchoolingRoot a student appears to the assistant as a code such as [SK7Q2MX], and contact details, Aadhaar, APAAR and admission numbers are left out.',
    },
    { type: 'heading', text: '4. How much can one answer carry?' },
    {
      type: 'paragraph',
      text: 'Ask whether there is a limit on rows and size per answer. Without one, a single question can move a whole register out of the school. SchoolingRoot returns at most 25 rows a list and about 24 KB a call.',
    },
    { type: 'heading', text: '5. Who approves a change?' },
    {
      type: 'paragraph',
      text: 'An assistant that can write is useful, and risky if the confirmation happens only inside the chat. Ask where a change is approved and whether the school system checks it again before it goes live. In SchoolingRoot the assistant only prepares a change; it is tried and rolled back, then a person with the right role approves the exact before and after inside the school app.',
    },
    { type: 'heading', text: '6. What can teachers see?' },
    {
      type: 'paragraph',
      text: 'Ask whether the principal decides if teachers may connect at all, and whether each teacher sees only their own classes. In SchoolingRoot teachers are off until the principal switches them on, and switching them off ends their connections at once.',
    },
    { type: 'heading', text: '7. How do you disconnect, and what is closed for good?' },
    {
      type: 'paragraph',
      text: 'There should be one button to disconnect a person and one switch for the whole school, effective on the next question. Ask which actions an assistant can never take. Ours cannot send messages to parents, take or refund payments, mark the day’s attendance, or change logins or consent.',
    },
    {
      type: 'list',
      items: [
        'Sign-in: one per person, with the role checked on every question.',
        'What leaves: a real answer as the assistant sees it.',
        'Names: replaced by codes; contact details and ID numbers left out.',
        'Size: a row and size limit per answer.',
        'Changes: approved by a person inside the school system, then checked again.',
        'Teachers: off until the principal allows it; own classes only.',
        'Disconnect: per person and per school, on the next question.',
      ],
    },
    {
      type: 'paragraph',
      text: `Each assistant’s maker decides which of its plans can add a custom connector; ${CLAUDE}’s help centre, for example, lists custom connectors on its Free plan with a limit of one. Check your own plan before choosing. Our [AI assistant page](/features/connect-ai-assistant) shows how connecting works in SchoolingRoot, and the [data ownership checklist](/blog/school-erp-data-ownership-pre-contract-checklist) covers the wider questions to ask any school software vendor.`,
    },
  ],
  faqs: [
    {
      question: 'What is MCP?',
      answer: 'The Model Context Protocol is an open standard that lets an AI assistant call tools in another system, such as school software, after the person signs in and approves.',
    },
    {
      question: `Is it safe to connect ${GPT} or ${CLAUDE} to student records?`,
      answer: 'It depends on the connector: who signs in, what leaves the school, and who approves changes. Use the seven questions above and ask to see a real answer as the assistant receives it.',
    },
    {
      question: 'Can a teacher connect an assistant too?',
      answer: 'That should be the principal’s choice. Ask whether teachers are off until the principal allows them, and whether each teacher then sees only their own classes.',
    },
    {
      question: 'Does the assistant learn from our school’s data?',
      answer: 'That is decided by the assistant’s maker and your plan’s settings, not by the school software. Check the maker’s data settings for your account.',
    },
  ],
  sources: [
    { label: 'Model Context Protocol: authorization specification', url: 'https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization', checkedOn: '2026-12-15' },
    { label: `${CLAUDE} Help Center: custom connectors using remote MCP`, url: 'https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp', checkedOn: '2026-12-15' },
  ],
  caseStudy: null,
};
