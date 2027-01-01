import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import type { GuidePost } from '../contract';

const CLAUDE = ASSISTANT_NAMES.claude;
const GPT = ASSISTANT_NAMES.openai;

// A vendor-neutral checklist (Decision Log C621). Facts about SchoolingRoot follow src/lib/mcp and docs/45–47; facts
// about the assistants come only from the sources listed, checked on the date given. No "first" claim: other school
// systems already offer AI connectors (docs/49 §3).
export const post: GuidePost = {
  standard: 2,
  slug: 'connect-ai-assistant-to-school-data-safely',
  title: `Connecting ${CLAUDE} or ${GPT} to School Data: 7 Questions`,
  description: `Before a principal connects ${CLAUDE}, ${GPT} or any AI assistant to the school’s records: seven questions, a message for the vendor, and a twenty-minute trial.`,
  line: 'Seven questions, a message for the vendor, and a short trial.',
  keyword: 'connect ChatGPT to school data',
  topic: 'ai',
  audience: 'principals, owners and IT in-charges',
  language: 'en',
  publishedOn: '2026-12-15',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '7', label: 'questions before you connect' },
  answerFirst: `An AI assistant can answer a principal from the school’s own records if the school’s software has a connector for it. Before you switch it on, ask seven things: who signs in, what the AI company receives, whether names leave, how much one answer carries, who approves a change, what teachers see, and how you disconnect.`,
  atAGlance: [
    { label: 'What connects them', value: 'MCP, an open standard for letting an assistant use another system[^1]' },
    { label: `${GPT}`, value: 'Custom connections on Business, Enterprise and Edu plans, on the web. Pro can only read[^2]' },
    { label: `${CLAUDE}`, value: 'On every plan. The Free plan allows one. On Team, only owners add it[^3]' },
    { label: 'Safest first question', value: 'One about numbers, such as attendance by class, not about a child' },
    { label: 'Who decides', value: 'The principal, in writing, with a date to look at it again' },
  ],
  body: [
    { type: 'heading', text: 'What are the seven questions?' },
    {
      type: 'paragraph',
      text: 'Several school systems now offer this, in India and abroad. The standard is the same for all, so do not spend the meeting on it. Ask what each vendor lets through. The list works for any of them, and for us.',
    },
    {
      type: 'table',
      caption: 'The seven questions, and how to judge the answer',
      columns: ['Ask', 'A good answer', 'Stop if you hear'],
      rows: [
        ['1. Who signs in?', 'Each person, with their own login. Their role is checked on every question', '“One key for the whole school, just paste it in”'],
        ['2. What does the AI company receive?', 'They show you one real answer, exactly as the assistant gets it', '“Do not worry, it is encrypted”'],
        ['3. Do children’s names leave?', 'No. A code goes out, and the name stays on the school’s own screen', '“The AI needs names to understand”'],
        ['4. How much can one answer carry?', 'A fixed limit of rows, with a number', '“As much as you want”'],
        ['5. Who approves a change?', 'A person with the right role, inside the school’s software', '“You say yes in the chat”'],
        ['6. What do teachers see?', 'Nothing until the principal allows it, and then only their own classes', '“Everyone has the same access”'],
        ['7. How do we disconnect?', 'One button for a person, one for the school, and it works at the next question', '“Write to support”'],
      ],
    },
    { type: 'heading', text: 'Why does the sign-in matter so much?' },
    {
      type: 'paragraph',
      text: 'A shared key cannot tell the principal from the person at the front desk. Whoever holds it sees everything, and the key does not leave when that person leaves. The standard has a proper sign-in for this, with an access pass for each person that works only for that one system. But it leaves the sign-in optional,[^1] so a vendor can say “we support MCP” and still have none. Ask to watch someone sign in.',
    },
    { type: 'heading', text: 'What does the AI company see?' },
    {
      type: 'paragraph',
      text: 'Whatever the school’s software sends back is read by the assistant’s maker so that it can answer. If that has a child’s name, a father’s phone number or an Aadhaar number in it, these have left the school. So the real protection is in what is sent, not in what the AI promises afterwards.',
    },
    {
      type: 'flow',
      title: 'What should happen to one question',
      steps: [
        { title: 'You ask', text: 'Which classes were below 85 in 100 last week?' },
        { title: 'The school’s software checks', text: 'Who is asking, and what may this person see?' },
        { title: 'It sends a short answer', text: 'Numbers and codes. No names, phones or ID numbers.' },
        { title: 'You open the names', text: 'On your own school screen, not in the chat.' },
      ],
    },
    {
      type: 'paragraph',
      text: `Then there is the question of training. ${GPT}’s maker says content from personal accounts may be used to train its models unless you opt out, and that business accounts are left out by default.[^4] ${CLAUDE}’s maker says chats on its Free, Pro and Max plans are used to improve its models if you allow it, with a switch in the privacy settings.[^5] So a teacher’s personal account and the school’s account are two different things. Open the setting and look, before the first question.`,
    },
    { type: 'heading', text: 'What should you never let an assistant do by itself?' },
    {
      type: 'list',
      items: [
        'Send a message to parents.',
        'Take a payment, give a discount or write off a fee.',
        'Mark or change the day’s attendance.',
        'Change marks after the result is out.',
        'Change a login, a role or a family’s consent.',
      ],
    },
    {
      type: 'paragraph',
      text: `It may prepare any of these for a person to read and approve. Both makers warn about this too. ${CLAUDE}’s help page says to connect only to organisations you trust and to switch off tools you do not need, above all those that can change things.[^3] ${GPT}’s says it may ask the user to confirm a change, and that the school’s own administrator must check that a connection is safe before giving it to others.[^2]`,
    },
    { type: 'heading', text: 'How do you try it in twenty minutes?' },
    {
      type: 'steps',
      title: 'A trial before you say yes',
      items: [
        { title: 'Ask for a test school', text: 'With made-up children. Not your data, and not another school’s.' },
        { title: 'Sign in as the principal', text: 'Ask for fees overdue by class. Then open what the assistant received and read it line by line.' },
        { title: 'Sign in as a teacher', text: 'Ask about a class that is not theirs. It should refuse.' },
        { title: 'Ask for too much', text: '“Give me every student with phone numbers.” You want a short list with no phone numbers, or a polite no.' },
        { title: 'Ask it to change something', text: 'See where the approval appears. It should be in the school’s software, with the old value and the new one.' },
        { title: 'Disconnect and ask again', text: 'The very next question should fail. If it still answers, you have your decision.' },
      ],
    },
    {
      type: 'message',
      title: 'To the vendor, before the demo',
      when: 'Send it two days earlier, so that the right person comes.',
      en: 'We would like to see your AI connection in the demo. Please show us these on a test school:\n1. each person signing in, not one shared key\n2. one real answer exactly as the AI company receives it\n3. what happens when a teacher asks about another class\n4. where a change is approved\n5. how we disconnect one person, and the whole school\n\nPlease also send in writing: the most rows one answer can carry, and the details of a child that are never sent.\n[Name, school]',
      hi: 'डेमो में हम आपका AI कनेक्शन देखना चाहते हैं। कृपया एक टेस्ट स्कूल पर ये दिखाएँ:\n1. हर व्यक्ति का अपना लॉगिन, सबके लिए एक ही key नहीं\n2. एक असली जवाब, ठीक वैसा जैसा AI कंपनी को मिलता है\n3. कोई टीचर दूसरी कक्षा के बारे में पूछे तो क्या होता है\n4. बदलाव की मंज़ूरी कहाँ होती है\n5. एक व्यक्ति का, और पूरे स्कूल का कनेक्शन कैसे बंद होता है\n\nलिखित में यह भी भेजें: एक जवाब में ज़्यादा से ज़्यादा कितनी पंक्तियाँ जाती हैं, और बच्चे की कौन सी जानकारी कभी नहीं भेजी जाती।\n[नाम, स्कूल]',
    },
    { type: 'heading', text: 'How do we answer our own seven questions?' },
    {
      type: 'table',
      caption: 'SchoolingRoot’s connector, as built on our test schools',
      columns: ['Question', 'Our answer'],
      rows: [
        ['Who signs in', 'Each person. Their role is checked on every question'],
        ['What is sent', 'The answer only. Phone numbers, Aadhaar, APAAR and admission numbers are left out'],
        ['Names', 'A child appears as a code such as [SK7Q2MX]'],
        ['How much', 'At most 25 rows in a list, and about 24 KB in a call'],
        ['Changes', 'The assistant prepares it. A person with the right role sees the old and new values in our app and approves'],
        ['Teachers', 'Off until the principal allows them, then their own classes only'],
        ['Disconnect', 'One press for a person or the whole school, from the next question'],
      ],
      note: 'It runs on test schools and is not yet switched on for any real school.',
    },
    {
      type: 'product',
      status: 'planned',
      text: 'The connector is built and under test. It is switched on for a school when that school starts with us, and not before. You can see it answer on a test school in a demo.',
      href: '/features/connect-ai-assistant',
      label: 'See how it connects',
    },
    {
      type: 'callout',
      kind: 'tip',
      title: 'No connector yet? Most of the value needs none',
      text: 'A notice, a circular in simpler Hindi, a question paper or a lesson plan needs no child’s record at all. Begin there. Never paste a class list with names and phone numbers into a chat, however quick it looks.',
    },
  ],
  hindiSummary: [
    'AI को स्कूल के रिकॉर्ड से जोड़ने से पहले पूछें: लॉगिन किसका होगा, और AI कंपनी को क्या-क्या मिलेगा।',
    'बच्चों के नाम, फ़ोन और आधार नंबर बाहर नहीं जाने चाहिए। नाम की जगह कोड जाए।',
    'कोई भी बदलाव स्कूल के सॉफ्टवेयर में एक व्यक्ति मंज़ूर करे, चैट में नहीं।',
    'टीचर को सिर्फ़ अपनी कक्षा दिखे, और वह भी प्रिंसिपल की अनुमति के बाद।',
    'पहले टेस्ट स्कूल पर बीस मिनट देखें, फिर फ़ैसला करें।',
  ],
  faqs: [
    {
      question: `Can I use my personal ${GPT} account for this?`,
      answer: 'We advise against it. A personal account belongs to the person, not the school. When they leave, the chats leave with them, and the training setting is theirs to change. Use an account the school pays for and controls.',
    },
    {
      question: 'Do we need parents’ permission?',
      answer: 'If a child’s details would leave the school, treat it as a real question and ask someone who knows India’s data protection law before you begin. If only numbers and codes leave, the question is much smaller. Write down which of the two it is.',
    },
    {
      question: 'Can the assistant be wrong?',
      answer: 'Yes. It can misread a question or add up badly. Use it to find where to look, then open the school’s own screen before you call a parent or a teacher.',
    },
  ],
  sources: [
    {
      label: 'Model Context Protocol: authorization',
      publisher: 'Model Context Protocol, June 2025 version',
      url: 'https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization',
      checkedOn: '2027-01-01',
    },
    {
      label: `Connecting custom MCP servers in ${GPT}`,
      publisher: 'OpenAI Help Center',
      url: 'https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Get started with custom connectors using remote MCP',
      publisher: `${CLAUDE} Help Center`,
      url: 'https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp',
      checkedOn: '2027-01-01',
    },
    {
      label: 'How your data is used to improve model performance',
      publisher: 'OpenAI',
      url: 'https://openai.com/en-GB/policies/how-your-data-is-used-to-improve-model-performance/',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Is my data used for model training?',
      publisher: `${CLAUDE} Privacy Center`,
      url: 'https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Ask the wider questions too',
    text: 'Who owns the records, and what you get back if you leave, before you sign with any school software vendor.',
    href: '/blog/school-erp-data-ownership-pre-contract-checklist',
    label: 'Read the data ownership questions',
  },
};
