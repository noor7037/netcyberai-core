import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'timetable-clashes-and-substitution',
  title: 'Teacher Absent Today? A Fair Substitution Rule for Schools',
  description:
    'Who takes the class when a teacher is absent: a four-step rule with a worked case, a substitution slip, two Excel checks for clashes and a February cover plan.',
  line: 'A four-step rule, a slip to fill, and two Excel checks for clashes.',
  keyword: 'substitution timetable for absent teacher',
  topic: 'operations',
  audience: 'timetable in-charges, coordinators and principals',
  language: 'en',
  publishedOn: '2026-09-27',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '4', label: 'steps to a fair substitute' },
  answerFirst:
    'Choose the substitute in four steps. Take only teachers who are free in that period. Among them, first someone who teaches the same subject, then the one with the fewest periods that day, then the one with the fewest covers that week. Write the rule on the staff-room wall and follow the same order every morning.',
  atAGlance: [
    { label: 'Step 1', value: 'Free in that period, and not on leave' },
    { label: 'Step 2', value: 'Teaches the same subject' },
    { label: 'Step 3', value: 'Has the fewest periods that day, covers included' },
    { label: 'Step 4', value: 'Has taken the fewest covers that week' },
    { label: 'Busy weeks ahead', value: 'Board exams run from 16 February to 9 April 2027[^1]' },
  ],
  body: [
    { type: 'heading', text: 'How does the rule work on a real morning?' },
    {
      type: 'paragraph',
      text: 'It is Tuesday, 7:40. The maths teacher of 7 B has rung to say she has fever. Period 4 is hers. Five names come to mind, and the easiest is the one who never says no. Here is what the rule says instead.',
    },
    {
      type: 'table',
      caption: 'Example: who takes period 4?',
      columns: ['Teacher', 'Free?', 'Maths?', 'Periods today', 'Covers this week', 'Place'],
      rows: [
        ['P', 'Yes', 'Yes', '6', '1', 'Second'],
        ['Q', 'Yes', 'Yes', '4', '2', '**First**'],
        ['R', 'Yes', 'No', '3', '0', 'Third'],
        ['S', 'No', 'Yes', '5', '0', 'Out'],
        ['T', 'On leave', 'No', '0', '0', 'Out'],
      ],
      note: '7 B maths, Tuesday. S is teaching 9 A in that period. P and Q both teach maths, so they come before R, who has the lighter day. Q has fewer periods today than P, so Q goes. Covers this week would decide only if P and Q were equal on periods.',
      wide: true,
    },
    {
      type: 'paragraph',
      text: 'Nobody has to like the answer, because nobody chose it. That is the point of a written rule. If Q has a good reason to refuse today, take P, and write the reason on the slip.',
    },
    { type: 'heading', text: 'What goes on the substitution slip?' },
    {
      type: 'notice',
      title: 'Substitution slip for the staff room',
      subject: 'Substitution, [day and date]',
      to: 'Absent: [names]',
      body: [
        'Period [1] · Class [7 B] · [Maths] · [Teacher Q] · Work: [exercise and page]',
        'Period [3] · Class [6 A] · [Maths] · [Teacher P] · Work: [worksheet in the folder]',
        'Period [6] · Class [8 A] · [Maths] · [Teacher R] · Work: [reading, library book]',
        'Chosen in this order: free in the period, same subject, fewest periods today, fewest covers this week. To exchange a period, tell the in-charge before the assembly.',
      ],
      signoff: ['[Name], timetable in-charge', 'Put up at [time]'],
    },
    {
      type: 'message',
      title: 'Message to the substitute',
      when: 'To the one teacher, as soon as the slip is ready.',
      en: 'Good morning [name]. Please take [class], period [number], today in place of [absent teacher]. Work for the class: [exercise, page or worksheet]. You have [number] periods today with this one. If there is a problem, tell me before the assembly. Thank you.',
      hi: 'नमस्ते [नाम] जी। आज [अनुपस्थित टीचर] की जगह [कक्षा] में पीरियड [नंबर] ले लीजिए। बच्चों के लिए काम: [अभ्यास, पेज या वर्कशीट]। इसे मिलाकर आज आपके [संख्या] पीरियड हैं। कोई दिक्कत हो तो प्रार्थना सभा से पहले बता दें। धन्यवाद।',
    },
    {
      type: 'paragraph',
      text: 'The line about work matters more than the name. Ask every teacher to keep one folder in the staff room with three worksheets for each class. A substitute with a worksheet teaches. A substitute without one watches forty children for forty minutes.',
    },
    { type: 'heading', text: 'How do you find clashes in an Excel timetable?' },
    {
      type: 'paragraph',
      text: 'A clash is one teacher in two rooms in the same period, or one class with two lessons. In a coloured grid you will miss it. Make a plain list with five columns: A day, B period, C class, D subject, E teacher. One row for every period. Then add two formulas and copy them down.',
    },
    {
      type: 'table',
      caption: 'Two formulas to paste in row 2',
      columns: ['Cell', 'Formula', 'What a number above 1 means'],
      rows: [
        ['F2', '=COUNTIFS(A:A,A2,B:B,B2,E:E,E2)', 'This teacher is in two places in this period'],
        ['G2', '=COUNTIFS(A:A,A2,B:B,B2,C:C,C2)', 'This class has two lessons in this period'],
      ],
      note: 'Write each teacher’s name in one way only. “Anita” and “Mrs Anita” are two people to Excel. Joint periods, such as games for two sections together, will also show a 2. Leave those.',
    },
    {
      type: 'tool',
      slug: 'timetable-clash-checker',
      text: 'Paste the grid as it is, with no formulas. It lists every clash, shows who is free in each period, and names a substitute for each period of the teachers who are absent today.',
    },
    {
      type: 'paragraph',
      text: 'If the same clash comes back every week, the timetable itself is the trouble. Our guide to [making a timetable from teachers’ periods](/blog/how-to-make-school-timetable-from-teachers-periods) starts from the count, before anything is placed.',
    },
    { type: 'heading', text: 'Do two teachers with 30 periods do the same work?' },
    {
      type: 'paragraph',
      text: 'No, and quarrels about covers often start here. Periods are the part everyone can see. Notebooks are not.',
    },
    {
      type: 'table',
      caption: 'Example: the same 30 periods of 40 minutes',
      columns: ['In one week', 'Science, 6 sections', 'Games, 6 sections'],
      rows: [
        ['Teaching', '20 hours', '20 hours'],
        ['Notebooks, 240 children at 2 minutes', '8 hours', 'None'],
        ['Preparation', '5 hours', '2 hours'],
        ['Meetings and duties', '2 hours', '4 hours'],
        ['**Total**', '**35 hours**', '**26 hours**'],
      ],
      note: 'The hours are an example. Ask each teacher to write one ordinary week, and use those figures. For Classes 1 to 8 the Right to Education Act counts a teacher’s week as at least 45 hours, with preparation inside it.[^2]',
    },
    {
      type: 'paragraph',
      text: 'So set two limits, not one: the most periods in a day, and the most covers in a week. Six and three are fair figures to begin with. When the rule points at someone who has reached a limit, go to the next name. Do not turn the hours into a score, and do not put up a list of who covered most. The list helps the in-charge share the load. It says nothing about who teaches well.',
    },
    { type: 'heading', text: 'Why should you plan February’s covers now?' },
    {
      type: 'paragraph',
      text: 'CBSE’s 2027 exams for Classes 10 and 12 begin on 16 February. Class 10 ends on 9 March and Class 12 on 9 April.[^1] After that come the answer books. Last year CBSE wanted evaluators relieved full time for all days of their subject, expected each subject to take 8 to 10 days, and said a school that held its teachers back would not get its result.[^3] We have not seen the instructions for 2027 yet.',
    },
    {
      type: 'steps',
      title: 'Half an hour in January',
      items: [
        { title: 'List who may be called', text: 'Teachers of Classes 10 and 12 with their subjects, and those likely to be sent as invigilators.' },
        { title: 'Count their periods in Classes 6 to 9 and 11', text: 'These are the periods that will be empty. A maths teacher with 18 of them leaves 36 empty in two weeks.' },
        { title: 'Join or stretch', text: 'Join two sections for games or library, or give a second teacher of the subject a longer block for two weeks.' },
        { title: 'Put the worksheets in the folder', text: 'Two weeks of work for each of these classes, before the first teacher leaves.' },
        { title: 'Tell the staff the plan', text: 'In one meeting, with the dates. Extra work that is announced is carried better than extra work that arrives at 7:40.' },
      ],
    },
    { type: 'heading', text: 'What should you look at on the last day of the month?' },
    {
      type: 'checklist',
      title: 'Ten minutes with the slips',
      items: [
        'Does one name appear far more often than the others? Find out why the rule keeps choosing it.',
        'Did one class lose the same subject again and again? It needs a proper extra period, not one more cover.',
        'How many slips had no work written on them?',
        'Is there a day, such as Saturday, when four people are away? That is a leave question, not a timetable one.',
      ],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot, when a teacher’s leave is approved, the app lists the empty periods and the free teachers in this same order, and the office picks one with a tap. The substitute sees it in the app. No message is sent yet.',
      href: '/products/attendance-safety',
      label: 'See leave and cover',
    },
  ],
  hindiSummary: [
    'टीचर न आए तो उसी को भेजें जो उस पीरियड में खाली हो। पहले वही विषय पढ़ाने वाला, फिर जिसके उस दिन सबसे कम पीरियड हों, फिर जिसने उस हफ़्ते सबसे कम बार जगह ली हो।',
    'यह नियम स्टाफ़ रूम में लिखकर लगाएँ और रोज़ उसी क्रम से चलें।',
    'हर पर्ची पर काम भी लिखें। स्टाफ़ रूम में हर कक्षा की तीन वर्कशीट का फ़ोल्डर रखें।',
    'बोर्ड परीक्षाएँ 16 फ़रवरी 2027 से हैं। कॉपी जाँचने वाले टीचर बाहर होंगे, इसलिए जनवरी में ही योजना बना लें।',
  ],
  faqs: [
    {
      question: 'Can a teacher refuse a substitution period?',
      answer: 'That depends on your school’s service rules. In practice a fair order, a limit on covers in a week and a chance to exchange before the assembly leave very few refusals.',
    },
    {
      question: 'What if nobody is free in that period?',
      answer: 'Join the class with another section for reading, games or the library, with one teacher in charge of both. Do not leave a class alone, and do not pull a teacher out of their own lesson.',
    },
    {
      question: 'Should a teacher on half-day leave be counted as absent?',
      answer: 'Only for the periods they miss. Mark those periods on the slip, and keep them out of the list of free teachers for the whole day.',
    },
  ],
  sources: [
    {
      label: 'CBSE releases 2027 board exam date sheet',
      publisher: 'All India Radio News',
      url: 'https://newsonair.gov.in/cbse-releases-2027-board-exam-date-sheet-exams-begin-16th-february/',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Right of Children to Free and Compulsory Education Act, 2009, Schedule (PDF)',
      publisher: 'India Code',
      url: 'https://indiacode.nic.in/bitstream/123456789/2086/5/a2009-35.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'CBSE directs schools to relieve teachers for evaluation of the 2026 board exams',
      publisher: 'Careers360, 10 February 2026',
      url: 'https://news.careers360.com/cbse-board-exams-2026-schools-relieve-teachers-for-evaluation-answer-scripts-on-screen-marking-question-paper-zero-error-12th-10th/amp',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Plan today’s covers in two minutes',
    text: 'Paste the week’s timetable, name who is absent, and print the list for the staff room.',
    href: '/free-tools/timetable-clash-checker',
    label: 'Open the timetable checker',
  },
};
