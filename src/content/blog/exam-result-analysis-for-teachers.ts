import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'exam-result-analysis-for-teachers',
  title: 'Exam Result Analysis: From Mark Sheet to Three Lists',
  description:
    'Exam result analysis with one class worked out in full: subject averages, how to count an absent child, the quiet fall a pass list hides, and a page to fill.',
  line: 'One small class worked out, and a page to fill for your own.',
  keyword: 'exam result analysis format',
  topic: 'exams',
  audience: 'class teachers, subject teachers and exam in-charges',
  language: 'en',
  publishedOn: '2026-09-27',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '3 lists', label: 'and one page for the meeting' },
  answerFirst:
    'Exam result analysis turns a mark sheet into three short lists: subjects where many children are below the pass mark, children who failed or came close to it, and children who fell sharply since their last exam. Work out each subject’s average and the number below pass first. Count absent children separately, never as zero.',
  atAGlance: [
    { label: 'List one', value: 'Subjects with many below the pass mark. Talk to the teacher' },
    { label: 'List two', value: 'Children below the pass mark, or just above it' },
    { label: 'List three', value: 'Children ten or more points below their own last exam' },
    { label: 'CBSE pass mark, Classes 9 and 10', value: '33% in each subject, exam and internal marks together[^2][^3]' },
    { label: 'Time', value: 'One free period for a class of 40, once the marks are typed' },
  ],
  body: [
    { type: 'heading', text: 'What does a finished analysis look like?' },
    {
      type: 'paragraph',
      text: 'Here is a small class of eight, with the marks as they came. The pass mark is 33 out of 100. Read the table once and write down who worries you. Then see if the three lists agree.',
    },
    {
      type: 'table',
      caption: 'Example: half-yearly marks',
      columns: ['Roll', 'English', 'Hindi', 'Maths', 'Science', 'Social Sc.', 'Total', 'Per cent', 'Last exam'],
      rows: [
        ['1', '72', '68', '81', '76', '70', '367', '73.4', '74'],
        ['2', '55', '61', '34', '42', '50', '242', '48.4', '60.5'],
        ['3', '88', '79', '92', '90', '85', '434', '86.8', '85'],
        ['4', '46', '52', '**24**', '**31**', '38', '191', '38.2', '41'],
        ['5', '64', '70', '58', 'AB', '62', '254/400', '63.5', '66'],
        ['6', '39', '45', '**28**', '40', '36', '188', '37.6', '39.5'],
        ['7', '81', '74', '66', '71', '77', '369', '73.8', '74'],
        ['8', '58', '66', '**30**', '47', '52', '253', '50.6', '51'],
      ],
      note: 'Made-up marks, each subject out of 100. Bold is below the pass mark. AB is absent.',
      wide: true,
    },
    {
      type: 'table',
      caption: 'The same class, by subject',
      columns: ['Subject', 'Average', 'Highest', 'Lowest', 'Below pass'],
      rows: [
        ['English', '62.9', '88', '39', '0 of 8'],
        ['Hindi', '64.4', '79', '45', '0 of 8'],
        ['Maths', '51.6', '92', '24', '**3 of 8**'],
        ['Science', '56.7', '90', '31', '1 of 7'],
        ['Social Science', '58.8', '85', '36', '0 of 8'],
      ],
      wide: true,
    },
    {
      type: 'list',
      items: [
        '**List one, subjects:** maths. Three children out of eight are below the pass mark while one has 92. A class average of 51.6 hides both.',
        '**List two, children near the line:** rolls 4, 6 and 8 failed a subject. Roll 2 passed maths by a single mark, so roll 2 belongs here too.',
        '**List three, a sharp fall:** roll 2 again. From 60.5 to 48.4 is twelve points down.',
      ],
    },
    {
      type: 'paragraph',
      text: 'Did you have roll 2 on your own list? It is easy to miss. The child passed every subject, so no failed list carries the name. That fall is the most useful thing on the whole sheet, and only a comparison with the child’s own last exam shows it.',
    },
    { type: 'heading', text: 'How do you count a child who was absent?' },
    {
      type: 'paragraph',
      text: 'Roll 5 missed the science paper. There are three ways to write the result, and they give three different children.',
    },
    {
      type: 'example',
      title: 'Example: roll 5, absent in science',
      given: [
        { label: 'Marks in four subjects', value: '254 out of 400' },
        { label: 'Science', value: 'Absent' },
      ],
      lines: [
        { text: 'On the papers written', sum: '254 ÷ 400 × 100 = 63.5' },
        { text: 'If absent is counted as zero', sum: '254 ÷ 500 × 100 = 50.8' },
        { text: 'On the report card', sum: 'Result incomplete, science to be written' },
      ],
      result: 'Write 63.5 with the word incomplete. Zero would say the child knew nothing, which nobody knows.',
      note: 'Marks are an example.',
    },
    {
      type: 'paragraph',
      text: 'For the whole class the same care is needed. Four of the eight passed everything. Is that four of eight on roll, or four of seven with full results? Both are true. Print both, with the words, and no one can say the school polished its result by leaving a child out.',
    },
    { type: 'heading', text: 'Which pass mark and grades should you use in CBSE?' },
    {
      type: 'paragraph',
      text: 'For Classes 9 and 10 most subjects have 80 marks for the annual or board exam and 20 for internal assessment.[^1] The pass mark is 33% of the two together. CBSE confirmed this for Class 10 in late September 2026, after its curriculum had spoken of separate minimums.[^3] Its October circular says the same for the board exam that this year’s Class 9 will write in 2027-28: 33% in each of five subjects, which are two languages, Maths, Science and Social Science.[^2] In Class 9, A1 begins at 91 and the last band is D, 33 to 40.[^1]',
    },
    {
      type: 'paragraph',
      text: 'So a half-yearly paper out of 80 is only part of the picture. Analyse the paper alone to see what was learnt, and add internal marks only for the result. The full scale is in our guide to [the Class 9 report card](/blog/cbse-grading-scale-class-9-report-card).',
    },
    { type: 'heading', text: 'What do you do with each list?' },
    {
      type: 'table',
      caption: 'From a list to something that happens',
      columns: ['List', 'Who meets', 'First question', 'What to decide'],
      rows: [
        ['A subject with many below pass', 'Subject teacher and coordinator', 'Which two questions did most children leave or get wrong?', 'One chapter to teach again, in which periods, by which date'],
        ['Children below or near the line', 'Class teacher with the subject teacher', 'Is it one subject, or all of them?', 'A small group twice a week, or a talk at home'],
        ['Children who fell sharply', 'Class teacher, alone with the child', 'What was different this term?', 'Listen first. Attendance, health, a new seat, trouble at home'],
      ],
    },
    {
      type: 'paragraph',
      text: 'Keep the first row kind. A weak subject average is a question about a chapter, a paper or a term with many holidays. It is not a verdict on a teacher. The person who sets that tone is the one who runs the meeting.',
    },
    { type: 'heading', text: 'Which page do you take to the meeting?' },
    {
      type: 'notice',
      title: 'One-page result analysis',
      subject: 'Class [class], [exam], [month and year]',
      body: [
        'On roll [number]. Wrote every paper [number]. Passed every subject [number]. Incomplete [number].',
        'Subjects to look at: [subject], average [number], below pass [number]. The questions most children missed: [question numbers].',
        'Children to support first: [roll numbers], with the subject beside each.',
        'Children who fell ten or more points since [last exam]: [roll numbers].',
        'Decided today: [chapter] again by [teacher] before [date]. Parents of [roll numbers] to be called by [teacher] before [date]. We look at these names again on [date].',
      ],
      signoff: ['[Class teacher]', '[Coordinator]'],
    },
    {
      type: 'tool',
      slug: 'exam-marks-analyzer',
      text: 'Paste the mark sheet from Excel, with AB for absent. It gives the subject table, the grades on your own scale and the children who need support first, each with the reason. Add last exam’s per cent to see who fell.',
    },
    { type: 'heading', text: 'What do you tell the parents?' },
    {
      type: 'message',
      title: 'To the parents of a child who needs help',
      when: 'Privately, before the report card goes home.',
      en: 'Dear parent, [child’s name] did well in [subject] this time. In [subject] the marks are lower than before, mainly in [chapter]. We will take [chapter] again on [days]. At home, please ask for ten minutes to explain one solved question to you. Can you meet me on [day] at [time]? [Teacher’s name]',
      hi: 'प्रिय अभिभावक, [बच्चे का नाम] ने इस बार [विषय] में अच्छा किया है। [विषय] में अंक पहले से कम हैं, खासकर [अध्याय] में। हम [दिन] को [अध्याय] दोबारा पढ़ाएँगे। घर पर रोज़ दस मिनट निकालें और बच्चे से कहें कि वह एक हल किया हुआ सवाल आपको समझाए। क्या आप [दिन] को [समय] पर मुझसे मिल सकते हैं? [टीचर का नाम]',
    },
    {
      type: 'paragraph',
      text: 'The class table stays in the staff room. A parent needs their own child’s marks, one thing that went well and one next step, not where the child stands among forty.',
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot teachers enter marks on the phone, and the class result comes out in roll order with no rank. Each child is compared only with their own earlier exams.',
      href: '/products/academics',
      label: 'See exams and report cards',
    },
  ],
  hindiSummary: [
    'रिज़ल्ट से तीन सूचियाँ बनाएँ: किस विषय में ज़्यादा बच्चे पास अंक से नीचे हैं, कौन से बच्चे फ़ेल हैं या किनारे पर हैं, और कौन अपने पिछले रिज़ल्ट से बहुत नीचे आया है।',
    'अनुपस्थित बच्चे को शून्य न दें। रिज़ल्ट अधूरा लिखें।',
    'जो बच्चा पास है पर दस अंक नीचे आया है, वह फ़ेल की सूची में नहीं दिखता। उसे सबसे पहले देखें।',
    'पूरी क्लास की सूची स्टाफ़ रूम में रहे। अभिभावक को सिर्फ़ उनके बच्चे का रिज़ल्ट बताएँ।',
  ],
  faqs: [
    {
      question: 'How do I get a subject average in Excel without counting absent children?',
      answer: 'Type AB instead of a number. The AVERAGE formula skips words, so it divides only by the children who wrote the paper. To count those below pass, use =COUNTIF(D2:D41,"<33") for marks in D2 to D41.',
    },
    {
      question: 'Is it fair to compare two sections of the same class?',
      answer: 'Only if both wrote the same paper, checked to the same marking scheme. Even then, look at the chapter that went wrong in each, not at which section is better.',
    },
    {
      question: 'How many children should be on the support list?',
      answer: 'As many as somebody will really help. If the list has half the class, the trouble is the teaching plan or the paper, so go back to the subject table.',
    },
  ],
  sources: [
    {
      label: 'Secondary curriculum 2026-27, part 1: scheme of assessment (PDF)',
      publisher: 'CBSE',
      url: 'https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/Curriculum_SecP1_2026-27.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Circular Acad-70/2026: scheme of studies for Class 9, 2026-27 (PDF)',
      publisher: 'CBSE, October 2026',
      url: 'https://cbseacademic.nic.in/web_material/Circulars/2026/70_Circular_2026.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'CBSE confirms no change in Class 10 passing criteria for 2026-27',
      publisher: 'The CSR Journal, 3 October 2026',
      url: 'https://thecsrjournal.in/cbse-confirms-no-change-in-class-10-passing-criteria-for-2026-27',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Analyse your class now',
    text: 'Paste the mark sheet and print the page for the meeting. The marks stay on your computer.',
    href: '/free-tools/exam-marks-analyzer',
    label: 'Open the marks analyser',
  },
};
