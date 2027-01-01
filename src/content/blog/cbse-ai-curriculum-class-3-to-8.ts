import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'cbse-ai-curriculum-class-3-to-8',
  title: 'CBSE AI Curriculum for Classes 3 to 8, in Plain Words',
  description:
    'The CBSE AI curriculum for Classes 3 to 8: what each class learns, the hours, who teaches it, whether you need computers, and a note to send to parents.',
  line: 'What each class learns, who teaches it, and why you need not buy a kit.',
  keyword: 'CBSE AI curriculum class 3 to 8',
  topic: 'ai',
  audience: 'principals, teachers and parents in CBSE schools',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '3 to 5', label: 'puzzles. AI begins in Class 6' },
  answerFirst:
    'From 2026-27, CBSE has a curriculum for Classes 3 to 8. Classes 3 to 5 learn computational thinking, which means puzzles, patterns and step-by-step rules, with no AI and no extra period. AI itself begins in Class 6 with 20 hours a year, next to thinking skills and projects. It needs no textbook purchase and very little computer time.',
  atAGlance: [
    { label: 'Started', value: 'Session 2026-27, by CBSE’s circular of 1 April 2026[^1]' },
    { label: 'Classes 3 to 5', value: '50 hours a year, inside Maths and The World Around Us[^2]' },
    { label: 'Classes 6 to 8', value: '100 hours a year, of which 20 are AI[^3]' },
    { label: 'Computers needed', value: 'Mostly not. It runs on paper, puzzles and talk[^2]' },
    { label: 'Is it compulsory?', value: 'The circular says schools are “advised” to put it in place[^1]' },
  ],
  body: [
    { type: 'heading', text: 'What does each class learn?' },
    {
      type: 'table',
      caption: 'Class by class',
      columns: ['Class', 'Thinking skills', 'AI'],
      rows: [
        ['3', 'Looking at shapes from different sides, simple patterns, following rules step by step', 'None'],
        ['4', 'Mirror images, patterns with two changes, sorting by a condition', 'None'],
        ['5', 'Turning shapes, clues with several layers, growing patterns', 'None'],
        ['6', 'Scale, factors and multiples, finding which facts are needed and which are extra', 'AI around us, kinds of data, online safety'],
        ['7', 'Nets of solids, percentages, “if this, then that” reasoning', 'How a computer sorts and predicts, charts, unfair results'],
        ['8', 'Number systems such as binary, conditions, finding the best way', 'One AI project from problem to result, fairness, responsibility'],
      ],
      note: 'In our words, from CBSE’s curriculum document.[^3] The document has the full list.',
    },
    {
      type: 'bars',
      title: 'The 100 hours in Classes 6 to 8',
      points: [
        { label: 'Thinking skills, in all subjects', value: 40, display: '40 hours' },
        { label: 'Two projects across subjects', value: 40, display: '40 hours' },
        { label: 'AI', value: 20, display: '20 hours', highlight: true },
      ],
      note: 'CBSE calls these hours indicative, so a school can adjust them.[^2][^3]',
    },
    { type: 'heading', text: 'Who teaches it, and when?' },
    {
      type: 'paragraph',
      text: 'In Classes 3 to 5, the Maths teacher and The World Around Us teacher, in their own periods. In Classes 6 to 8, the Maths, Science and Social Science teachers take the thinking skills, and the computer teacher takes AI and the projects. CBSE’s slides say no new timetable is needed.[^2]',
    },
    {
      type: 'example',
      title: 'Example: what 50 hours means in a Class 4 week',
      given: [
        { label: 'Hours in the year', value: '50' },
        { label: 'Teaching weeks (our assumption)', value: '36' },
        { label: 'One period', value: '40 minutes' },
      ],
      lines: [
        { text: 'Hours to minutes', sum: '50 × 60 = 3,000 minutes' },
        { text: 'For each week', sum: '3,000 ÷ 36 = about 83 minutes' },
        { text: 'In periods', sum: '83 ÷ 40 = about 2 periods' },
      ],
      result: 'About one period in Maths and one in The World Around Us, every week.',
      note: 'The 50 hours are CBSE’s.[^2] The handbook follows the order of the Maths book, so the puzzle sits beside that week’s chapter.',
    },
    { type: 'heading', text: 'What does a lesson look like without a computer?' },
    {
      type: 'paragraph',
      text: 'The Class 3 handbook has 14 chapters that run with the Maths book. In the first one children make a code wheel from two paper circles and a toothpick, move the letters by 3, and send a friend a secret message.[^4] That is an algorithm and a key, learnt with scissors. You can do two more tomorrow:',
    },
    {
      type: 'steps',
      title: 'Two activities of our own',
      items: [
        { title: 'Class 3 to 5: the robot and the matka', text: 'One child is a robot who does only what is said, word for word. The class gives orders to pour a glass of water. “Pour water” fails, because no one said “lift the glass”. Write the orders again until the robot succeeds. Ten minutes.' },
        { title: 'Class 6 to 8: teach a computer to sort fruit', text: 'Groups write three yes or no questions that separate mango, lemon, banana and guava. Exchange papers and try them on a raw green mango. Where the questions fail, talk about why a computer also fails when it has seen too few examples. Twenty minutes.' },
      ],
    },
    { type: 'heading', text: 'How is it marked?' },
    {
      type: 'list',
      items: [
        '**Classes 3 to 5:** puzzles in written tests, group games such as a treasure hunt, and the teacher’s observation notes.[^3]',
        '**Classes 6 to 8:** the same, with practical work, a project and a discussion. Projects end in a presentation, not in a written exam.[^2][^3]',
        '**What is not asked:** writing a program, learning definitions by heart, or sitting at a computer for the test.[^2]',
        '**Marks:** the curriculum prints no marks or percentages, so the school decides how it shows on the report card.[^3]',
      ],
    },
    { type: 'heading', text: 'What should a principal do before April?' },
    {
      type: 'checklist',
      title: 'Six jobs, and no large bill',
      items: [
        'Download the curriculum and the teacher and student handbooks from CBSE’s academic site. They are free.',
        'Name two people: one for Classes 3 to 5, and the computer teacher for 6 to 8.',
        'Let each Maths teacher try one handbook chapter in class and tell the staff room what happened.',
        'Mark in the timetable which weekly period carries it, so that it does not disappear in exam months.',
        'Choose the two projects for each of Classes 6, 7 and 8 from your own surroundings: water, traffic, mid-day meals, the school garden.',
        'Before you buy any “AI lab” or kit, ask the seller which page of CBSE’s curriculum needs it.',
      ],
    },
    {
      type: 'callout',
      kind: 'limits',
      title: 'Learning about AI is not the same as using a chatbot',
      text: 'Nothing here asks a child of 9 to open an AI app, and most apps do not allow it. The age each one sets is in [is AI safe for children](/blog/is-ai-safe-for-children-india).',
    },
    {
      type: 'message',
      title: 'Note to parents',
      when: 'At the start of the session.',
      en: 'Dear parents,\nThis year Classes 3 to 8 learn computational thinking, as CBSE has asked. In Classes 3 to 5 this means puzzles, patterns and giving clear steps. It happens inside Maths and The World Around Us. In Classes 6 to 8 children also learn what AI is, where it goes wrong and how to stay safe.\n\nYou do not need to buy a laptop, a kit or a coding class. At home, let your child explain a recipe or the way to the market, one step at a time.\n[School name]',
      hi: 'प्रिय अभिभावक,\nइस साल CBSE के कहने पर कक्षा 3 से 8 के बच्चे “सोचने का तरीका” सीखेंगे। कक्षा 3 से 5 में इसका मतलब है पहेलियाँ, पैटर्न और काम को सही क्रम में बताना। यह गणित और हमारे आस-पास की दुनिया वाले पीरियड में ही होगा। कक्षा 6 से 8 में बच्चे यह भी जानेंगे कि AI क्या है, कहाँ गलती करता है और सुरक्षित कैसे रहें।\n\nइसके लिए लैपटॉप, किट या कोडिंग क्लास खरीदने की ज़रूरत नहीं है। घर पर बच्चे से कहिए कि चाय बनाने या बाज़ार जाने का तरीका एक-एक कदम करके समझाए।\n[स्कूल का नाम]',
    },
    {
      type: 'tool',
      slug: 'lesson-plan-worksheet-maker',
      text: 'Type a puzzle and its answer, set the minutes, and print the plan with a worksheet and a separate answer key.',
    },
  ],
  hindiSummary: [
    'सत्र 2026-27 से कक्षा 3 से 8 के लिए CBSE का नया पाठ्यक्रम है: कंप्यूटेशनल थिंकिंग और AI।',
    'कक्षा 3 से 5 में AI नहीं है, सिर्फ़ पहेलियाँ, पैटर्न और कदम-दर-कदम सोचना। यह गणित के पीरियड में ही होता है।',
    'AI कक्षा 6 से शुरू होता है, साल में 20 घंटे।',
    'कंप्यूटर लगभग ज़रूरी नहीं है। हैंडबुक CBSE की साइट पर मुफ़्त हैं।',
    'किट या कोडिंग क्लास खरीदने से पहले पूछें कि CBSE के किस पेज पर उसकी ज़रूरत लिखी है।',
  ],
  faqs: [
    {
      question: 'Does my child need a coding class for this?',
      answer: 'No. CBSE says the assessment does not ask children to write programs. Chess, recipes, jigsaw puzzles, rangoli patterns and card games train the same skill.',
    },
    {
      question: 'What about Classes 9 to 12?',
      answer: 'They are outside this curriculum. Artificial Intelligence exists there as a subject that a school may offer. Ask your school whether it does, and check that subject’s own document on CBSE’s academic site.',
    },
  ],
  sources: [
    { label: 'Circular Acad-15/2026: curriculum for Classes 3 to 8 (PDF)', publisher: 'CBSE, 1 April 2026', url: 'https://cbseacademic.nic.in/web_material/Circulars/2026/15_Circular_2026.pdf', checkedOn: '2027-01-01' },
    { label: 'Webinar slides: vision and design (PDF)', publisher: 'CBSE, 2026-27', url: 'https://cbseacademic.nic.in/web_material/CurriculumMain27/CTAI_WebinarPPT_2026-27.pdf', checkedOn: '2027-01-01' },
    { label: 'Curriculum: Computational Thinking and AI, Classes 3 to 8 (PDF)', publisher: 'CBSE, 2026-27', url: 'https://cbseacademic.nic.in/web_material/CurriculumMain27/CTAI_Pri_2026-27.pdf', checkedOn: '2027-01-01' },
    { label: 'Student handbook, Class 3 (PDF)', publisher: 'CBSE, 2026-27', url: 'https://cbseacademic.nic.in/web_material/CurriculumMain27/CTAI_Pri3SH_2026-27.pdf', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Put one puzzle period on paper',
    text: 'Plan the robot game for Class 4 with minutes and a worksheet, and print it for tomorrow.',
    href: '/free-tools/lesson-plan-worksheet-maker',
    label: 'Open the lesson plan maker',
  },
};
