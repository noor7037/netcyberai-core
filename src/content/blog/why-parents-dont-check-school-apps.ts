import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'why-parents-dont-check-school-apps',
  title: 'Why Parents Don’t Open the School App, and What Works',
  description:
    'Why parents do not open the school app, what a study of 6,976 parents found about sign-up, which news belongs where, and a fair four-week test for your school.',
  line: 'What one large study found, and a four-week test for your own school.',
  keyword: 'why parents do not use the school app',
  topic: 'parents',
  audience: 'principals and school owners',
  language: 'en',
  publishedOn: '2026-09-16',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '1 in 100', label: 'parents signed up on their own' },
  answerFirst:
    'Parents do not open a school app because signing up is work, and nothing in it is needed today. In one study of 6,976 parents, only about 1 in 100 joined school alerts when left to do it alone. Send urgent news where parents already look, and keep the app for things they come to do.',
  atAGlance: [
    { label: 'Joined when left to do it alone', value: 'About 1% of parents[^1]' },
    { label: 'Joined when sign-up was made simple', value: 'About 11%[^1]' },
    { label: 'Homes in India with a smartphone', value: '85.5%, so the phone is rarely the problem[^2]' },
    { label: 'What to use for urgent news', value: 'A message or a call, never only the app' },
    { label: 'Who wrote this', value: 'SchoolingRoot. We make school software and a family app, so test our advice too' },
  ],
  body: [
    { type: 'heading', text: 'Is it the parents, or the sign-up?' },
    {
      type: 'paragraph',
      text: 'Most schools explain it by the parents: too busy, not interested, not good with phones. A study from the United States tested something simpler. All 6,976 parents were offered the same free weekly alerts about their child. Only the way of joining was different.[^1]',
    },
    {
      type: 'bars',
      title: 'Parents who joined, by how they had to join',
      points: [
        { label: 'Ordinary sign-up, left to the parent', value: 1, display: '1%' },
        { label: 'Simplified sign-up', value: 11, display: '11%' },
        { label: 'Enrolled by the school, free to leave', value: 95, display: '95%', highlight: true },
      ],
      note: 'Same school system, same alerts. Bergman, Lasky-Fink and Rogers, 2020.[^1] These were American parents, so take the pattern, not the exact numbers.',
    },
    {
      type: 'paragraph',
      text: 'The same paper asked education officials to guess the figure for the ordinary sign-up. They were too hopeful by about 40 percentage points.[^1] That is the lesson for anyone about to announce a new app at the annual function: we badly overestimate how many people will take one small extra step.',
    },
    {
      type: 'callout',
      kind: 'legal',
      title: 'Do not copy the third bar as it is',
      text: 'India’s data protection law asks for consent that is free, informed and given by a clear action. That part starts in May 2027.[^3] So you cannot quietly enrol everyone. What you can do is make the yes easy: one question on the admission form, or one tick at the PTM table with a teacher helping.',
    },
    { type: 'heading', text: 'What goes wrong after the first week?' },
    {
      type: 'table',
      caption: 'Five reasons an installed app goes quiet',
      columns: ['What the parent meets', 'What they do', 'What helps'],
      rows: [
        ['A login made by the office, forgotten by Tuesday', 'Wait for someone to reset it', 'Sign in with the phone number and a code'],
        ['One phone for the family, with the father at work', 'Hear about the notice at night', 'Ask whose number should get messages, and accept two'],
        ['English only', 'Close it', 'Hindi, or the language the family chose'],
        ['The same news in the class group an hour earlier', 'Stop opening the app', 'One place for each kind of news'],
        ['Nothing new for eight days', 'Remove it when storage is full', 'Put in the app only what parents come back for'],
      ],
      note: 'This list is our own view, not a survey. Ask ten of your parents which row is theirs.',
    },
    { type: 'heading', text: 'Which news belongs where?' },
    {
      type: 'paragraph',
      text: 'The useful question is not “WhatsApp or app?” It is “Does this come to the parent, or does the parent come to it?” News must travel. Records can wait to be visited.',
    },
    {
      type: 'comparison',
      title: 'Give each place one job',
      options: [
        { name: 'A message or a call', bestFor: 'Anything that matters today', good: ['Absent child, early closing, fee due, PTM slot', 'Reaches people who never installed anything'], watch: ['Too many, and the chat is muted', 'Never for one family’s matter in a group'] },
        { name: 'An app or a login', bestFor: 'Things a parent or child comes to do', good: ['Report card, receipts, homework with a file, a chapter to study', 'Everything in one place, months later'], watch: ['Nobody sees it on the day unless a message points to it'] },
        { name: 'Paper', bestFor: 'Signatures, and families with no smartphone', good: ['Works with no battery', 'Good for forms and fee cards'], watch: ['It travels in a child’s bag'] },
      ],
    },
    {
      type: 'paragraph',
      text: 'We try to follow this ourselves. School news is meant to go by message, and [TopperRoot](/topperroot), our family app, is for studying. A child has a reason to open it again tomorrow. A notice board does not.',
    },
    { type: 'heading', text: 'Is it worth the trouble to reach parents at all?' },
    {
      type: 'paragraph',
      text: 'Yes, when the message is about their own child. In 22 schools in West Virginia, parents got automatic texts about missed classes and missed assignments. Their children attended 12% more classes and failed 27% fewer courses than the children of parents who got none.[^4] General news about the school was not what was tested. “Your child missed maths today” was.',
    },
    { type: 'heading', text: 'How do you find out what works in your school?' },
    {
      type: 'steps',
      title: 'A four-week test with two classes',
      items: [
        { title: 'Choose two classes of the same age', text: 'Say 6A and 6B. Tell the parents that you are trying two ways and that they may write to you about either.' },
        { title: 'Send the same four notices', text: 'In 6A by message. In 6B in the app. Same words, same hour.' },
        { title: 'Ask for one small reply each time', text: '“Reply 1 if you have read this.” A reply is better proof than a blue tick, which many people switch off.' },
        { title: 'Count by class, on Friday', text: 'Write the number of replies out of the number of families. Nothing else.' },
        { title: 'Ignore the first week', text: 'Anything new gets opened once. Weeks three and four tell you what will stay.' },
      ],
    },
    {
      type: 'example',
      title: 'Example: reading the result',
      given: [
        { label: 'Families in each class', value: '40' },
        { label: '6A, by message, week 1 and week 4', value: '34 and 30 replied' },
        { label: '6B, in the app, week 1 and week 4', value: '25 and 9 replied' },
      ],
      lines: [
        { text: '6A lost over the month', sum: '34 − 30 = 4 families' },
        { text: '6B lost over the month', sum: '25 − 9 = 16 families' },
        { text: 'Not reached in 6A even by message', sum: '40 − 30 = 10 families' },
      ],
      result: 'Use messages for news. Then spend your effort on those 10 families, by phone.',
      note: 'The numbers are made up to show the method. Yours will differ.',
    },
    {
      type: 'callout',
      kind: 'tip',
      title: 'Count the class, never rank the parents',
      text: 'A list of “parents who do not respond” will hold night-shift workers, single parents and homes with one shared phone. Use the names only to call and ask what would suit them. Do not read them out in a staff meeting or hold them against a child.',
    },
    { type: 'heading', text: 'What should you ask parents before you buy anything?' },
    {
      type: 'message',
      title: 'Three questions to every family',
      when: 'At the next PTM, or by message to one parent at a time.',
      en: 'Dear [parent’s name],\nWe want to send you less, and only what you need. Please reply with three answers:\n\n1. Whose number should get school messages?\n2. Hindi or English?\n3. What do you want to hear about the same day? (absence, homework, fees, marks, anything else)\n\nThank you.\n[School name]',
      hi: 'आदरणीय [अभिभावक का नाम] जी,\nहम आपको कम मैसेज भेजना चाहते हैं, सिर्फ़ काम के। कृपया तीन बातें लिखकर भेज दें:\n\n1. स्कूल के मैसेज किसके नंबर पर आएँ?\n2. हिंदी में या अंग्रेज़ी में?\n3. कौन-सी बात आपको उसी दिन पता चलनी चाहिए? (गैरहाज़िरी, होमवर्क, फीस, नंबर, या कुछ और)\n\nधन्यवाद।\n[स्कूल का नाम]',
    },
    {
      type: 'product',
      status: 'planned',
      text: 'SchoolingRoot is built to send each family its own message and show if it was delivered and read, with no groups. Parents start to receive them once the school’s WhatsApp number is approved by Meta. Until then the school sees everything in the app.',
      href: '/products/parent-engagement',
      label: 'See how parents are reached',
    },
  ],
  hindiSummary: [
    'ऐप न खुलने की बड़ी वजह अभिभावक नहीं, उसमें जुड़ने की मेहनत है। एक अध्ययन में अपने-आप सिर्फ़ 1% अभिभावक जुड़े।',
    'जो बात आज ज़रूरी है, वह मैसेज या फ़ोन से भेजिए। रिपोर्ट कार्ड, रसीद और पढ़ाई ऐप में रखिए।',
    'दो क्लास में चार हफ़्ते का टेस्ट कीजिए और जवाब गिनिए। पहले हफ़्ते की गिनती पर भरोसा मत कीजिए।',
    'जो परिवार जवाब नहीं देते, उनकी सूची बनाकर शर्मिंदा मत कीजिए। फ़ोन करके पूछिए कि उन्हें क्या ठीक रहेगा।',
  ],
  faqs: [
    {
      question: 'Should we drop the app we have already paid for?',
      answer: 'Not before the test. Keep it for report cards, receipts and files, and send a short message whenever something new is put there. Decide at renewal, with your own numbers.',
    },
    {
      question: 'What about parents who are not on WhatsApp?',
      answer: 'Ask at admission how they want to hear from you, and keep a short list for SMS, a call or paper. It will usually be a few families in each class, and they are the easiest to forget.',
    },
  ],
  sources: [
    { label: 'Simplification and defaults affect adoption and impact of technology, but decision makers do not realize it', publisher: 'Harvard Kennedy School, 2020', url: 'https://www.hks.harvard.edu/publications/simplification-and-defaults-affect-adoption-and-impact-technology-decision-makers-do-0', checkedOn: '2027-01-01' },
    { label: 'Comprehensive Modular Survey: Telecom, 2025 (press note, PDF)', publisher: 'Ministry of Statistics and Programme Implementation, May 2025', url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/may/doc2025529560001.pdf', checkedOn: '2027-01-01' },
    { label: 'Section 6, Digital Personal Data Protection Act, 2023: consent', publisher: 'dpdpa.com, text of the Act', url: 'https://dpdpa.com/dpdpa2023/chapter-2/section6.html', checkedOn: '2027-01-01' },
    { label: 'Automated text messages to parents in West Virginia (study summary)', publisher: 'Abdul Latif Jameel Poverty Action Lab', url: 'https://www.povertyactionlab.org/print/pdf/node/2353?lang=en', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Write notices parents finish reading',
    text: 'Once the message reaches them, the words decide the rest. Six notices to copy, with a shorter version for WhatsApp.',
    href: '/blog/school-notice-to-parents-format',
    label: 'See the six notices',
  },
};
