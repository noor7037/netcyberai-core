import { ASSISTANT_NAMES } from '@/lib/mcp/assistant-names';
import type { GuidePost } from '../contract';

const GPT = ASSISTANT_NAMES.openai;

export const post: GuidePost = {
  standard: 2,
  slug: 'ai-tutor-vs-chatbot-for-students',
  title: 'AI Tutor or Chatbot: Which Helps a Child Learn?',
  description:
    'AI tutor or chatbot for homework? What a study of nearly 1,000 students found, the same sum answered both ways, and words that turn a chatbot into a tutor.',
  line: 'One study, one sum answered two ways, and words that change a chatbot’s behaviour.',
  keyword: `AI tutor vs ${GPT} for students`,
  topic: 'parents',
  audience: 'parents of Classes 5 to 12, and older students',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '−17%', label: 'in the exam, after easy answers' },
  answerFirst:
    'The difference is not the name of the app. A tutor makes the child do the next step; a chatbot, left alone, hands over the answer. In a study of nearly 1,000 students, those given plain answers did better in practice and worse in the exam. Those given hints did not fall behind. So ask for hints.',
  atAGlance: [
    { label: 'With a plain chatbot', value: 'Practice 48% better, then the exam 17% worse than students who had no AI[^1][^2]' },
    { label: 'With an AI that gave hints', value: 'Practice 127% better, exam about the same as the others[^1][^2]' },
    { label: 'What students felt', value: 'Those with AI thought they had learnt more than they had[^1]' },
    { label: 'What you can do today', value: 'Turn on study mode, or paste the message below' },
  ],
  body: [
    { type: 'heading', text: 'What did the study find?' },
    {
      type: 'bars',
      title: 'Compared with students who had only book and notes',
      points: [
        { label: 'Plain chatbot, in practice', value: 48, display: '+48%' },
        { label: 'Hints only, in practice', value: 127, display: '+127%', highlight: true },
        { label: 'Plain chatbot, in the exam', value: 17, display: '−17%' },
        { label: 'Hints only, in the exam', value: 0, display: 'about the same' },
      ],
      note: 'High school maths in Turkey, nearly 1,000 students, researchers from the University of Pennsylvania.[^1][^2] The exam was without AI. The bar for −17% shows the size of the fall.',
    },
    {
      type: 'paragraph',
      text: 'Read the last bar again. Even the good version did not make exam marks higher. It only took away the harm. AI with hints is a fair helper for practice, and it is not magic. Marks still come from the child’s own attempts.',
    },
    { type: 'heading', text: 'What does the difference look like in one sum?' },
    {
      type: 'paragraph',
      text: 'The sum: a shopkeeper buys a kurta for ₹400 and sells it for ₹500. What is the profit percentage? A Class 8 child types it in.[^3]',
    },
    {
      type: 'comparison',
      title: 'The same question, two kinds of answer',
      options: [
        {
          name: 'The chatbot way',
          bestFor: 'Checking an answer you already have',
          good: ['“Profit = 500 − 400 = ₹100. Profit % = 100 ÷ 400 × 100 = 25%.”', 'Correct, and quick'],
          watch: ['The child copies three lines and closes the phone', 'In the exam the child divides by 500, and does not know why it is wrong'],
        },
        {
          name: 'The tutor way',
          bestFor: 'Learning to do the next ten alone',
          good: ['“First tell me: how much more did he get than he paid?”', '“Yes, ₹100. Now, is the percentage taken on 400 or on 500? Why?” NCERT’s rule is the cost price[^3]', '“Try this one without me: bought for ₹250, sold for ₹300.”'],
          watch: ['Takes five minutes, not five seconds', 'A tired child will say “just tell me”. That is the moment to hold on, or to stop for the day'],
        },
      ],
    },
    { type: 'heading', text: 'Can you turn a chatbot into a tutor?' },
    {
      type: 'paragraph',
      text: `Mostly, yes. ${GPT} has a study mode that asks questions and does not simply answer. A student can switch it off in any chat, unless the school has made it compulsory. A parent with a linked account can set study hours, when it comes on by itself.[^4] Gemini has Guided Learning, under Add files and then More tools on a computer.[^5]`,
    },
    {
      type: 'message',
      title: 'Or paste this at the start of a chat',
      when: 'Works in any AI app. Change the words in brackets. First check that the app allows your child’s age.',
      en: 'You are my tutor. I am in Class [8], CBSE, and the chapter is [profit and loss]. Do not give me the answer. Ask me one small question at a time and wait for my reply. If I am wrong, give a hint, not the solution. If I say “just tell me”, give me an easier sum of the same kind. When I get it right, give me two more to do alone. Talk in simple [Hinglish].',
      hi: 'तुम मेरे टीचर हो। मैं कक्षा [8], CBSE में हूँ और पाठ है [लाभ और हानि]। मुझे सीधा उत्तर मत देना। एक बार में एक छोटा सवाल पूछना और मेरे जवाब का इंतज़ार करना। मैं गलत हूँ तो इशारा देना, हल नहीं। मैं कहूँ “बस बता दो”, तो उसी तरह का एक आसान सवाल देना। सही करने पर दो सवाल और देना जो मैं अकेले करूँ। आसान हिंदी में बात करना।',
    },
    {
      type: 'callout',
      kind: 'limits',
      title: 'The words hold only while the child wants them to',
      text: 'One line, “stop asking and give me the answer”, undoes all of it. This is the real reason to sit nearby in the first week. A setting cannot do what a habit does.',
    },
    { type: 'heading', text: 'How do you judge an app that calls itself a tutor?' },
    {
      type: 'checklist',
      title: 'Try it for ten minutes with one sum your child got wrong',
      items: [
        'It asks what the child has tried before it explains.',
        'It gives one step and waits.',
        'Told “samajh nahi aaya”, it explains in another way, and does not repeat the same lines louder.',
        'It uses the method and the words of your child’s own book.',
        'Given a wrong answer with confidence, it does not agree.',
        'At the end, your child can do a new sum with the phone face down.',
        'You can see later what was asked, without reading over a shoulder.',
      ],
    },
    { type: 'heading', text: 'How will you know that learning happened?' },
    {
      type: 'steps',
      title: 'The phone-down test, two minutes, any evening',
      items: [
        { title: 'Phone face down', text: 'On the table, where both of you can see it.' },
        { title: 'One new question', text: 'Same kind, different numbers. Change ₹400 and ₹500 to ₹250 and ₹300. Answer: 20%.[^3]' },
        { title: 'Explain it to me', text: '“Pretend I have never studied this.” If the explanation stops, you have found the step to practise.' },
        { title: 'No scolding, one decision', text: 'If it went well, carry on with the app. If it did not, tomorrow the child tries first on paper for ten minutes, and only then asks.' },
      ],
    },
    {
      type: 'paragraph',
      text: 'The students in the study who leaned on AI did not notice that they had learnt less.[^1] Your child will not notice either, so feelings are no guide here. The test is.',
    },
    { type: 'heading', text: 'When is a plain answer perfectly fine?' },
    {
      type: 'list',
      items: [
        'To check a finished answer, after the child has written one.',
        'To ask for the meaning of a word in the middle of a story.',
        'To get ten extra questions on a topic.',
        'For curiosity: why the sky is blue, how a metro stops. Nobody is marking that.',
      ],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'The TopperRoot tutor explains a sum first, goes in small steps and ends by asking whether it made sense. “Samajh nahi aaya” brings another way. It works in Hindi, English and Hinglish, and can still be wrong, so keep the book open. We have not measured its effect on marks.',
      href: '/features/family-ai-tutor',
      label: 'See how the tutor explains',
    },
  ],
  hindiSummary: [
    'फ़र्क ऐप के नाम का नहीं, तरीके का है। ट्यूटर अगला कदम बच्चे से करवाता है, चैटबॉट सीधा उत्तर दे देता है।',
    'करीब 1,000 छात्रों के अध्ययन में सीधा उत्तर पाने वाले छात्र अभ्यास में आगे रहे, पर परीक्षा में 17% पीछे।',
    'जिन्हें सिर्फ़ इशारे मिले, वे परीक्षा में बाकी छात्रों के बराबर रहे।',
    'चैट की शुरुआत में लिखें: “सीधा उत्तर मत देना, एक-एक सवाल पूछना”। ऊपर पूरा संदेश दिया है।',
    'हर शाम दो मिनट: फ़ोन उलटा रखें और उसी तरह का नया सवाल करवाएँ।',
  ],
  faqs: [
    {
      question: 'Is AI better than a tuition teacher?',
      answer: 'They do different jobs. AI is there at 9 pm and never tires of the same doubt. A teacher sees the child’s face, knows when the trouble is not in the sum, and decides what to study next. If you can afford only one, choose the person for a child who has fallen behind.',
    },
    {
      question: 'How long should a child use it in a day?',
      answer: 'We found no agreed number. A simple rule: ten minutes alone on paper first, then AI for the steps that are stuck, then the phone-down test. If the time on the phone is longer than the time on paper, change the order.',
    },
  ],
  sources: [
    { label: 'Without guardrails, generative AI can harm education', publisher: 'Wharton School, University of Pennsylvania', url: 'https://knowledge.wharton.upenn.edu/article/without-guardrails-generative-ai-can-harm-education', checkedOn: '2027-01-01' },
    { label: 'Generative AI can harm learning (summary of the paper)', publisher: 'Stanford University, SCALE repository', url: 'https://scale.stanford.edu/ai/repository/generative-ai-can-harm-learning', checkedOn: '2027-01-01' },
    { label: 'NCERT Maths, Comparing Quantities: profit percentage is taken on the cost price', publisher: 'SATHEE, IIT Kanpur', url: 'https://sathee.iitk.ac.in/ncert-books/class-07/mathematics/chapter-7-comparing-quantities', checkedOn: '2027-01-01' },
    { label: 'Using study mode', publisher: 'OpenAI, help centre', url: 'https://help.openai.com/articles/11780217', checkedOn: '2027-01-01' },
    { label: 'Use learning tools in Gemini Apps', publisher: 'Google', url: 'https://support.google.com/gemini/answer/16448384?hl=en', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Before the tutor, the age and the settings',
    text: 'Which apps allow your child’s age, what to switch off, and five lines to type in before your child does.',
    href: '/blog/is-ai-safe-for-children-india',
    label: 'Read: is AI safe for children?',
  },
};
