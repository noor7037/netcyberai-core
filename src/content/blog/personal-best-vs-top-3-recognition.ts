import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'personal-best-vs-top-3-recognition',
  title: 'Student Recognition Ideas: Personal Best, Not Only Top 3',
  description:
    'Ten student recognition ideas most of a class can earn, what research says about ranks and awards, a class worked out as an example and words for the message.',
  line: 'Ten awards most of a class can earn, and what research says about ranks.',
  keyword: 'student recognition ideas for school assembly',
  topic: 'exams',
  audience: 'class teachers and principals',
  language: 'en',
  publishedOn: '2026-09-16',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '10', label: 'ways to recognise a child' },
  answerFirst:
    'Recognise a child for beating their own last result, not only for beating the class. A top 3 list has room for three children, however hard the others work. A personal best has room for everyone. Tell the class beforehand what will be noticed, be exact about what the child did, and tell the family.',
  atAGlance: [
    { label: 'Top 3 in a class of 40', value: '37 children hear nothing, every time' },
    { label: 'Does rank matter to a child?', value: 'Yes. A study of English pupils found that primary rank affects later confidence and results[^1]' },
    { label: 'Goals against oneself', value: 'Linked with more perseverance in a study of 61,879 students[^2]' },
    { label: 'Do attendance prizes work?', value: 'In one large experiment they did not, and surprise prizes did harm[^3]' },
    { label: 'Time it takes', value: 'About ten minutes a month for one class' },
  ],
  body: [
    { type: 'heading', text: 'What does a rank tell the other children?' },
    {
      type: 'paragraph',
      text: 'Every assembly has the same three names. The class claps, and the rest learn where they stand. Two economists followed this through the records of pupils across England. Two children of equal ability, who happened to sit in classes where they ranked differently, did not grow the same way. The one with the higher rank in primary school did better years later, among new classmates who had never seen that rank.[^1] They found that rank works on confidence. A child starts to believe “I am a maths person”, or “I am not”.',
    },
    {
      type: 'paragraph',
      text: 'So a rank is not a harmless label. You may still need one, for a scholarship or a record. You do not need to read it out.',
    },
    { type: 'heading', text: 'What can you recognise instead?' },
    {
      type: 'table',
      caption: 'Ten awards, and the proof for each',
      columns: ['Award', 'Who can earn it', 'Where the proof is'],
      rows: [
        ['Personal best', 'Anyone above their own last result in a subject', 'Two result sheets side by side'],
        ['Steady hand', 'Same good level three tests in a row', 'Result sheets'],
        ['Best comeback', 'Lowest point to a clear pass', 'Result sheets, and the teacher’s note'],
        ['Good question', 'A question that made the class think', 'Written on the board with the name'],
        ['Helped a classmate', 'Explained something until the other child got it', 'The child who was helped tells you'],
        ['Finished what was hard', 'Redid wrong homework without being told', 'The notebook'],
        ['Reader of the month', 'Any child who finishes a book and talks about it', 'Two minutes of talk with the teacher'],
        ['Kept a duty', 'Watered plants, locked the lab, ran the line', 'The duty chart'],
        ['Brave try', 'Spoke on stage or went to the board for the first time', 'The teacher saw it'],
        ['Spoke up kindly', 'Stopped a quarrel or sat with a lonely child', 'Told quietly, praised quietly'],
      ],
      note: 'Three or four of these a month is enough. Ten at once becomes a list nobody listens to.',
    },
    { type: 'heading', text: 'How many children would hear their name?' },
    {
      type: 'table',
      caption: 'Example: six children, two tests in maths, marks out of 100',
      columns: ['Child', 'Last test', 'This test', 'Change', 'In the top 3?', 'Personal best?'],
      rows: [
        ['Child A', '92', '91', '−1', 'Yes', 'No'],
        ['Child B', '85', '90', '+5', 'Yes', 'Yes'],
        ['Child C', '78', '79', '+1', 'Yes', 'Too small to say'],
        ['Child D', '61', '68', '+7', 'No', 'Yes'],
        ['Child E', '40', '55', '+15', 'No', 'Yes'],
        ['Child F', '33', '30', '−3', 'No', 'No. Talk to the child'],
      ],
      note: 'Made-up marks. The top 3 list leaves out Child E, who did the most this term. It praises Child A, who slipped.',
    },
    {
      type: 'paragraph',
      text: 'Choose a smallest step that counts, such as 3 marks in 100, so that luck in one question is not called progress. Compare like with like too: a unit test with a unit test, never with the annual paper.',
    },
    { type: 'heading', text: 'Why not use a formula for “most improved”?' },
    {
      type: 'paragraph',
      text: 'Some result sheets divide the gain by the marks that were left to win. It sounds fair and it is not. Look at two children from the table.',
    },
    {
      type: 'example',
      title: 'The same formula on two children',
      given: [
        { label: 'Child B', value: '85 to 90' },
        { label: 'Child E', value: '40 to 55' },
        { label: 'Formula', value: 'Marks gained ÷ marks that were left' },
      ],
      lines: [
        { text: 'Child B gained 5 of the 15 that were left', sum: '5/15 = 33.3%' },
        { text: 'Child E gained 15 of the 60 that were left', sum: '15/60 = 25%' },
      ],
      result: 'The formula calls Child B more improved. A teacher would not.',
      note: 'Say the plain thing instead: “15 marks more than last time.” Every child and grandparent understands it.',
    },
    { type: 'heading', text: 'What does research say about prizes?' },
    {
      type: 'list',
      items: [
        '**Goals against oneself look good.** Students in New South Wales who set such goals were more persevering, and those with low marks or from poorer homes had better attendance. The study shows a link, not proof that the goals caused it.[^2]',
        '**Surprise prizes can backfire.** In California 15,239 students with a month of perfect attendance were put into groups by lot. Those who were sent an unexpected award then missed 8.3% more days than those who got nothing. Those promised a prize did no better either.[^3]',
        '**Why would a prize do harm?** The researchers think it told children that they had done more than others, and more than the school expected.[^3] So do not give a prize for what should be normal. Thank the class for it.',
      ],
    },
    { type: 'heading', text: 'What words should you use?' },
    {
      type: 'paragraph',
      text: 'Name the act, then the difference it made. “Good boy” is over in a second. “You redid all eight sums on Sunday, and today you got seven right” is remembered at forty.',
    },
    {
      type: 'message',
      title: 'Message home for a personal best',
      when: 'The same day, to that child’s parent only. No other child’s name, no class average.',
      en: 'Dear [parent’s name],\nGood news about [child’s name]. In [subject], [child’s name] went from [old marks] to [new marks] out of [total].\n\nWhat made the difference: [one thing the teacher saw].\n\nPlease tell [child’s name] that you heard from us.\n[Teacher’s name], [school name]',
      hi: 'आदरणीय [अभिभावक का नाम] जी,\n[बच्चे का नाम] के बारे में अच्छी ख़बर है। [विषय] में इस बार [कुल] में से [नए अंक] आए हैं, पिछली बार [पुराने अंक] थे।\n\nफ़र्क इससे पड़ा: [एक बात जो शिक्षक ने देखी]।\n\nघर पर [बच्चे का नाम] को ज़रूर बताइए कि स्कूल से मैसेज आया था।\n[शिक्षक का नाम], [स्कूल का नाम]',
    },
    {
      type: 'checklist',
      title: 'Six rules to agree in the staff room',
      items: [
        'The class knows on day one what will be noticed this month.',
        'Every award has a proof a child could check.',
        'A list of who has been named is kept, and by December nobody’s line is empty.',
        'A child absent for most of the month is not put on a list of falling marks. Find out why first.',
        'Marks of weak children are never read out, even to praise them. Ask the child first.',
        'Top marks still get a handshake, in private, and a harder problem to solve.',
      ],
    },
    {
      type: 'tool',
      slug: 'achievement-certificate-generator',
      text: 'Makes a certificate with your school’s name, the child’s name and the exact reason. Print one or a whole class.',
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot a report card can show Personal Best and Most Improved, where the school’s plan includes them. Each child is compared only with their own earlier exams. There is no class rank in the result.',
      href: '/products/academics',
      label: 'See exams and report cards',
    },
  ],
  hindiSummary: [
    'टॉप 3 की सूची में सिर्फ़ तीन बच्चों की जगह है। अपने पिछले नतीजे से आगे निकलने वाले सबकी तारीफ़ हो सकती है।',
    'क्लास को पहले से बताइए कि इस महीने किस बात पर ध्यान दिया जाएगा।',
    '“शाबाश” की जगह बताइए कि बच्चे ने क्या किया: “रविवार को आठों सवाल दोबारा किए।”',
    'हाज़िरी जैसी सामान्य बात पर अचानक इनाम मत दीजिए। एक बड़े प्रयोग में इससे हाज़िरी घटी।',
    'घर पर मैसेज सिर्फ़ उसी बच्चे के अभिभावक को भेजिए, किसी और का नाम या औसत लिखे बिना।',
  ],
  faqs: [
    {
      question: 'Parents ask for the rank. What should we say?',
      answer: 'Tell them their own child’s marks, the change from last time and the one thing to work on. If your school does keep ranks, give the child’s own rank in private and never send the list.',
    },
    {
      question: 'Will toppers lose interest if there is no top 3?',
      answer: 'A topper can also have a personal best, and needs a harder question more than a fourth medal. Keep one yearly prize for the highest marks if your school values it, and do not make it monthly.',
    },
  ],
  sources: [
    { label: 'Top of the class: the importance of ordinal rank (Murphy and Weinhardt, 2020)', publisher: 'Centre for Economic Performance, London School of Economics', url: 'https://cep.lse.ac.uk/_new/publications/abstract.asp?index=7406', checkedOn: '2027-01-01' },
    { label: 'Setting “personal best” goals helps students, especially those academically at risk', publisher: 'UNSW Sydney, July 2021', url: 'https://www.unsw.edu.au/newsroom/news/2021/07/setting--personal-best--goals-helps-students---especially-those-', checkedOn: '2027-01-01' },
    { label: 'How attendance awards backfire', publisher: 'Harvard Graduate School of Education, July 2019', url: 'https://www.gse.harvard.edu/ideas/usable-knowledge/19/07/how-attendance-awards-backfire', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Find this month’s personal bests',
    text: 'Paste the marks of one test and see who needs help first. Then compare with the last sheet and pick the names.',
    href: '/free-tools/exam-marks-analyzer',
    label: 'Open the marks analyser',
  },
};
