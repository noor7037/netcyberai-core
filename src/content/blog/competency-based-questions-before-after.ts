import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'competency-based-questions-before-after',
  title: 'Competency-Based Questions: Before and After Examples',
  description:
    'What competency-based questions are, and how to turn an ordinary question into one: six before and after pairs, a full marking scheme and a quick check.',
  line: 'Six ordinary questions, rewritten, with one marked in full.',
  keyword: 'competency based questions CBSE',
  topic: 'exams',
  audience: 'teachers who set papers, Classes 3 to 12',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '50%', label: 'of a CBSE paper, Classes 9 to 12' },
  answerFirst:
    'A competency-based question gives the child a situation and asks for a decision, so remembering the book is not enough. To make one, keep your chapter and your answer, add a real situation with two or three facts, then ask “which one, and why”. CBSE gives such questions half the marks in Classes 9 to 12.',
  atAGlance: [
    { label: 'What it tests', value: 'Using an idea in a situation the child has not seen' },
    { label: 'Share of the paper', value: '50% in Classes 9 and 10, and in Classes 11 and 12[^1]' },
    { label: 'This session', value: 'CBSE says the paper design for Classes 10 and 12 is unchanged[^2]' },
    { label: 'Forms it takes', value: 'MCQ, case-based, source-based, or any other form[^1]' },
    { label: 'The quickest test', value: 'Cover the situation. If the question still has an answer, it is not one' },
  ],
  body: [
    { type: 'heading', text: 'What does the change look like?' },
    {
      type: 'table',
      caption: 'Six questions, before and after',
      columns: ['Class and topic', 'Before', 'After'],
      rows: [
        ['Class 4, time', 'Write 6:35 in words.', 'The school bus comes at 7:20. You need 35 minutes to get ready and 10 minutes to walk to the stop. What is the latest time you can get up?'],
        ['Class 7, percentage', 'Find 15% of ₹800.', 'A bag costs ₹800. One shop takes off 15%. Another takes off ₹100. You have ₹700. Where will you buy it, and what will be left?'],
        ['Class 7, acids and bases', 'What is neutralisation?', 'Soil from a field turns blue litmus red. The farmer has one sack of lime and one of compost. Which should go on the field first, and why?'],
        ['Class 10, federalism', 'Write three features of federalism.', 'A village wants a street light, a post office and a new state bus route. Which government should it write to for each? Give one reason.'],
        ['English, any story', 'Give the meaning of “reluctant”.', 'Which character in the story is reluctant? Copy the line that shows it, and say what the person does, not only what the person says.'],
        ['हिंदी, कक्षा 5', 'मेले पर दस वाक्य लिखिए।', 'मेले में आपका छोटा भाई बिछड़ गया है। लाउडस्पीकर पर पढ़ी जाने वाली चार लाइन की सूचना लिखिए।'],
      ],
      note: 'The questions are ours, free for you to use. Answers to the first four: 6:35; the first shop, with ₹20 left; lime, because the soil is acidic and lime is a base;[^3] panchayat, Union and state.',
    },
    { type: 'heading', text: 'How do you turn an ordinary question into one?' },
    {
      type: 'flow',
      title: 'Three moves, same chapter',
      steps: [
        { title: 'Keep the answer', text: 'Write down what a child must know. Here: lime cures acidic soil.' },
        { title: 'Add a situation', text: 'Two or three facts a child can picture. A field, a litmus test, two sacks.' },
        { title: 'Ask for a decision', text: '“Which one, and why?” Without the “why”, half the class will guess right.' },
      ],
      note: 'A simple test: if a child can answer after covering the situation with a hand, the situation is only decoration.',
    },
    {
      type: 'callout',
      kind: 'limits',
      title: 'A long story is not a competency question',
      text: '“A boy went to the market with his grandmother on a sunny day. Define acid.” That is the old question with a walk attached. CBSE’s handbook asks for a situation that is complete in itself and carries no extra detail.[^4]',
    },
    { type: 'heading', text: 'How do you mark it fairly?' },
    {
      type: 'paragraph',
      text: 'Write the marking scheme in the same sitting as the question. If you cannot split the marks, the question is not clear yet.',
    },
    {
      type: 'example',
      title: 'The soil question, for 3 marks',
      given: [
        { label: 'Fact 1', value: 'Blue litmus turned red' },
        { label: 'Fact 2', value: 'One sack of lime, one of compost' },
        { label: 'Asked', value: 'Which one first, and why' },
      ],
      lines: [
        { text: 'Reads the test: the soil is acidic', sum: '1 mark' },
        { text: 'Chooses lime', sum: '1 mark' },
        { text: 'Gives the reason: lime is a base and neutralises the acid', sum: '1 mark' },
      ],
      result: 'A child who writes only “lime” gets 1 out of 3.',
      note: 'The science is from NCERT’s Class 7 book, which also uses manure for soil that is too basic.[^3] So “compost” is a real mistake, not a silly one.',
    },
    {
      type: 'paragraph',
      text: 'The same question works as an MCQ. Then every wrong option should catch one real mistake. CBSE’s practice books are built this way, so that a wrong answer tells the teacher what the child has misunderstood.[^5]',
    },
    {
      type: 'table',
      caption: 'The soil question as an MCQ',
      columns: ['Option', 'What it tells you if the child picks it'],
      rows: [
        ['A. Compost, because it is natural', 'Knows manure is used on soil, but has not read the litmus test'],
        ['B. Lime, because it is a base', 'Right, and for the right reason'],
        ['C. Lime, because it is an acid', 'Remembers the answer from the book without the idea'],
        ['D. Neither, because the soil is neutral', 'Has the litmus colours mixed up'],
      ],
      note: 'The handbook’s advice on options: similar in length, believable, taken from common errors, and never “all of the above”.[^4]',
    },
    { type: 'heading', text: 'How many does a CBSE paper have?' },
    {
      type: 'bars',
      title: 'A year-end paper in Classes 9 to 12, by type of question',
      points: [
        { label: 'Competency-focused', value: 50, display: '50%', highlight: true },
        { label: 'Short and long answers', value: 30, display: '30%' },
        { label: 'Other MCQs', value: 20, display: '20%' },
      ],
      note: 'From CBSE’s circular of April 2024, which raised Classes 11 and 12 from 40% to 50%.[^1] For 2026-27 CBSE says the design for Classes 10 and 12 has not changed from last year.[^2] For Class 9 check this year’s own subject document.',
    },
    { type: 'heading', text: 'Is the question ready?' },
    {
      type: 'checklist',
      title: 'Six checks before it goes into the paper',
      items: [
        'Cover the situation. The question can no longer be answered.',
        'Every fact in the situation is needed. Nothing is there to fill space.',
        'A child from a village and a child from a city can both picture it.',
        'The reading is easier than the thinking. Short sentences, no rare words.',
        'It asks for one decision and a reason, not five things at once.',
        'Another teacher, reading your marking scheme, would give the same marks.',
      ],
    },
    { type: 'heading', text: 'Where do you start with 40 old questions?' },
    {
      type: 'paragraph',
      text: 'Do not rewrite the bank. Take your last unit test, mark the five questions every child got right, and convert only those. They are the ones that tested memory. Next month, five more. In one session you will have fifty of your own, and your children will have met each of them in class before the board does it.',
    },
    {
      type: 'product',
      status: 'works today',
      text: 'SchoolingRoot makes a question paper from the chapters your class was taught: your own question bank first, then drafts by AI with an answer key. A teacher edits and keeps every question before it prints.',
      href: '/features/question-paper-generator',
      label: 'See question papers',
    },
  ],
  hindiSummary: [
    'योग्यता आधारित सवाल में एक स्थिति दी जाती है और बच्चे से फ़ैसला पूछा जाता है, सिर्फ़ याद की हुई बात नहीं।',
    'पुराना सवाल बदलने के तीन कदम: उत्तर वही रखें, असली स्थिति जोड़ें, फिर पूछें “कौन सा, और क्यों”।',
    'CBSE के पेपर में कक्षा 9 से 12 में आधे अंक ऐसे सवालों के हैं।',
    'लंबी कहानी जोड़ देने से सवाल योग्यता आधारित नहीं बनता। स्थिति को हाथ से ढक दें: अगर फिर भी उत्तर आ जाए तो सवाल दोबारा लिखें।',
  ],
  faqs: [
    {
      question: 'Are case-based questions and competency-based questions the same?',
      answer: 'A case-based question is one form. CBSE also counts MCQs, source-based questions and others, as long as they ask the child to use an idea. A case followed by three recall questions is not one.',
    },
    {
      question: 'Do these questions suit Classes 3 to 5?',
      answer: 'Yes, and they are easier to write there, because the situations are nearby: a bus, a shop, a tiffin box. Keep it to two sentences and let children answer aloud before they write.',
    },
  ],
  sources: [
    { label: 'Circular Acad-30/2024: question paper composition (PDF)', publisher: 'CBSE, April 2024', url: 'https://www.cbseacademic.nic.in/web_material/Circulars/2024/30_Circular_2024.pdf', checkedOn: '2027-01-01' },
    { label: 'Question papers for practice and marking schemes, Classes 10 and 12, 2026-27 (notification 132, PDF)', publisher: 'CBSE', url: 'https://cbseacademic.nic.in/web_material/Notifications/2026/132_Notification_2026.pdf', checkedOn: '2027-01-01' },
    { label: 'Curiosity, Class 7, Chapter 2: Acidic, Basic, and Neutral (PDF)', publisher: 'NCERT', url: 'https://ncert.nic.in/textbook/pdf/gecu102.pdf', checkedOn: '2027-01-01' },
    { label: 'Handbook of assessment and evaluation (PDF)', publisher: 'CBSE', url: 'https://cbseacademic.nic.in/web_material/Manuals/Assessment-Evaluation_handbook.pdf', checkedOn: '2027-01-01' },
    { label: 'Competency-focused practice questions, Science, Class 10 (PDF)', publisher: 'CBSE and Educational Initiatives', url: 'https://cbseacademic.nic.in/web_material/Manuals/CFPQ_Science10.pdf', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'See which questions your class missed',
    text: 'Paste your last test with one column for each question. The averages show which questions were missed, and which topic to teach again.',
    href: '/free-tools/exam-marks-analyzer',
    label: 'Open the marks analyser',
  },
};
