import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'school-erp-vs-app-vs-ecosystem',
  title: 'ERP, School App or Ecosystem: What Is the Difference?',
  description:
    'A school ERP, a school app and a school ecosystem do different jobs. See one ordinary school day in all three, where each stops, and which your school needs.',
  line: 'One ordinary school day in all three, and which one you need.',
  keyword: 'school ERP vs school management software',
  topic: 'operations',
  audience: 'school owners and principals',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '3', label: 'kinds, one ordinary school day' },
  answerFirst:
    'An ERP runs the school’s back office from one database: accounts, payroll, fees and records. A school app does one or two jobs, such as messages or homework. An ecosystem joins the office, the classroom and the home, so one entry by one person helps the next. Choose by where your school’s work gets stuck.',
  atAGlance: [
    { label: 'ERP', value: 'Built around the office. The term dates from 1990 and factories, not schools[^1]' },
    { label: 'School app', value: 'Built around one job, such as messages, fees or homework' },
    { label: 'Ecosystem', value: 'Built around the child: office, teacher and family use one record' },
    { label: 'The word to question', value: '“Ecosystem”. There is no standard for it, so ask to see it work' },
    { label: 'Who wrote this', value: 'SchoolingRoot, which calls itself an ecosystem. We list our gaps below' },
  ],
  body: [
    { type: 'heading', text: 'What happens on one ordinary Tuesday?' },
    {
      type: 'paragraph',
      text: 'Definitions all sound alike. So follow one child, Class 7, through one day in the three kinds of software. This is how each kind usually works. A good product can do more than its name suggests.',
    },
    {
      type: 'table',
      caption: 'The same Tuesday, three ways',
      columns: ['What happens', 'In an ERP', 'In a school app', 'In an ecosystem'],
      rows: [
        ['9:00, the child is absent', 'Entered by the office, or by the teacher on a computer', 'The teacher marks it, and a message goes', 'The teacher marks it once. The office sees it, and the parent can be told'],
        ['11:00, fractions are taught', 'Not recorded. It is not office work', 'The teacher may type a note', 'The teacher taps what was taught. It becomes the day’s update, and practice for home'],
        ['1:00, the father pays ₹2,000 of ₹5,000', 'Entered at the counter, with a receipt and a ledger entry', 'Often a different app', 'Entered at the counter. The family sees ₹3,000 left'],
        ['7:00 pm, the child is stuck on a sum', 'The school’s software is closed', 'The homework can be seen', 'The child asks the study tutor at home, and today’s topic is ready'],
        ['Month end, the trust wants accounts', 'This is what it does best', 'Export and do it elsewhere', 'Fees are ready. Full accounts still need accounting software'],
      ],
      note: 'The amounts are an example. The description of an ERP follows the two definitions in the sources.[^1][^2]',
      wide: true,
    },
    { type: 'paragraph', text: 'Look at the 11:00 and 7:00 pm rows. An ERP has nothing there, and it was never meant to. Look at the last row. That is where an ERP is strongest, and where a family app is no help at all.' },
    { type: 'heading', text: 'What exactly is an ERP?' },
    {
      type: 'paragraph',
      text: 'ERP means enterprise resource planning. It grew out of software that told factories how much material to order, and analysts gave it the name by 1990.[^1] The idea is a good one: every department works from one central database, so the same number is not typed twice.[^1] A school ERP brings admissions, attendance, fees, payroll, library, hostel, transport and accounts into that one database.[^2]',
    },
    {
      type: 'paragraph',
      text: 'Is “school management software” something else? One glossary draws the line at the back office. A school management system covers admissions, attendance, marks, fees and parents, and an ERP adds the general ledger, purchases, payroll and assets.[^2] In Indian shops and brochures the two names are used for the same product, so ask what is inside and ignore the name on the box.',
    },
    { type: 'heading', text: 'And what makes something an ecosystem?' },
    {
      type: 'paragraph',
      text: 'The business use of the word is usually traced to James Moore, who wrote in 1993 about companies and people who depend on each other.[^3] For a school we use it in a simple sense: **the person who enters something is not the only one who gains from it.**',
    },
    {
      type: 'flow',
      title: 'One entry, four people helped',
      steps: [
        { title: 'Teacher', text: 'Marks “fractions, taught today” in a few seconds.' },
        { title: 'Principal', text: 'Sees which classes are behind the plan.' },
        { title: 'Parent', text: 'Learns what was done, and what to ask at dinner.' },
        { title: 'Child', text: 'Practises the same topic that evening.' },
      ],
      note: 'In a set of separate apps, each of these is typed again or not done at all.',
    },
    { type: 'paragraph', text: 'Three logins sold by one company are not an ecosystem. Neither is a parent app that only shows fees. The test is whether work done in one place saves work, or helps a child, in another.' },
    { type: 'heading', text: 'How do you check the claim in a demo?' },
    {
      type: 'checklist',
      title: 'Five things to ask anyone who says “ecosystem”',
      items: [
        '**Change one thing and follow it.** Correct a child’s name in the office, then look at the report card and the family’s screen.',
        '**Mark a child absent** on a teacher’s phone, and ask where it appears next, and for whom.',
        '**Ask what the child gets,** not only the parent. Many products stop at messages.',
        '**Ask what stays private.** Can the school read a child’s private study chats? Can one parent see another’s number?',
        '**Ask what is not built yet.** A straight answer here is worth more than any slide.',
      ],
    },
    { type: 'heading', text: 'Which one does your school need?' },
    {
      type: 'comparison',
      title: 'Three honest choices',
      options: [
        {
          name: 'An ERP',
          bestFor: 'large schools and groups with an accounts team, hostel, buses and stores',
          good: ['Full accounts, purchases and assets', 'Strong for audit and many branches'],
          watch: ['Teachers may open it only when told to', 'Setting it up takes longer'],
        },
        {
          name: 'One or two apps',
          bestFor: 'small schools with one clear problem today',
          good: ['Quick and cheap to start', 'Easy to leave'],
          watch: ['Each app has its own student list', 'The third app is where the mess begins'],
        },
        {
          name: 'An ecosystem',
          bestFor: 'schools whose work gets stuck between office, class and home',
          good: ['A record is typed once', 'Something useful for teachers and children every day'],
          watch: ['It needs teachers to take part', 'Back-office depth may be less than an ERP'],
        },
      ],
    },
    {
      type: 'paragraph',
      text: 'A quick way to decide: ask where the last three complaints came from. If they were about accounts, buses or stores, look at an ERP. If they were “nobody told me” or “I do not know how my child is doing”, more back-office software will not cure them.',
    },
    { type: 'heading', text: 'Where does SchoolingRoot stand?' },
    {
      type: 'paragraph',
      text: 'We are an ecosystem in the sense above, and not a complete one. SchoolingRoot is for the school, TeacherRoot for teachers, and [TopperRoot](/features/study-chapters-labs) for children and parents. A family can use TopperRoot without the school, and [School Link](/features/school-link) joins the two when both agree.',
    },
    {
      type: 'table',
      caption: 'What you can use today, and what you cannot',
      columns: ['Part', 'Today'],
      rows: [
        ['Student records, attendance, fees with receipts, exams and report cards', 'Works'],
        ['Teacher’s day on a phone: attendance, homework, “taught today”', 'Works'],
        ['Study chapters, tutor and spoken English for a child at home', 'Works, with or without a school'],
        ['School Link: the family sees attendance, homework, notices and results', 'Works, with a one-time code from the school'],
        ['Messages to parents on WhatsApp', 'Built. They start after Meta approves the school’s own number'],
        ['Payroll', 'Partly. Monthly salary and payslips work, statutory returns do not'],
        ['General ledger and purchases', 'No. Keep your accounting software'],
        ['Transport, library and hostel', 'No'],
      ],
      note: 'As on 1 January 2027. If the last two rows are your main need, an ERP will serve you better today.',
    },
    {
      type: 'product',
      status: 'works today',
      text: 'The product tour shows each part on a real screen and marks what is live, partly live or still planned.',
      href: '/product-tour',
      label: 'Take the tour',
    },
  ],
  hindiSummary: [
    'ERP दफ़्तर का काम सँभालता है: खाता-बही, वेतन, फीस और रिकॉर्ड, सब एक जगह।',
    'स्कूल ऐप एक-दो काम करता है, जैसे मैसेज या होमवर्क।',
    'इकोसिस्टम में दफ़्तर, क्लास और घर एक ही रिकॉर्ड से जुड़े होते हैं। टीचर एक बार भरे तो प्रिंसिपल, अभिभावक और बच्चे, सबके काम आए।',
    'नाम पर मत जाइए। डेमो में एक बदलाव करवाइए और देखिए कि वह कहाँ-कहाँ पहुँचता है।',
    'बस, लाइब्रेरी, हॉस्टल और पूरा खाता सबसे ज़रूरी हो तो आज के लिए ERP बेहतर रहेगा।',
  ],
  faqs: [
    {
      question: 'Can a school use an ERP and a learning app together?',
      answer: 'Yes, many could. The cost is a second student list. Before you add the second product, ask whether it can take your list from a file, and who will update it when a child leaves.',
    },
    {
      question: 'Is an ecosystem more expensive?',
      answer: 'Not by rule. Compare the total of all the separate apps you pay for now, along with the hours spent typing the same names, against one bill.',
    },
    {
      question: 'Do parents need another app?',
      answer: 'They should not have to. School messages can go to WhatsApp, which most parents already open. A family app makes sense when it gives the child something to study, not only notices to read.',
    },
  ],
  sources: [
    { label: 'What is ERP (enterprise resource planning)?', publisher: 'TechTarget', url: 'https://www.techtarget.com/enterprise-software/definition/ERP-enterprise-resource-planning', checkedOn: '2027-01-01' },
    { label: 'What is school ERP?', publisher: 'OpenEduCat glossary', url: 'https://openeducat.org/glossary/what-is-school-erp/', checkedOn: '2027-01-01' },
    { label: 'Business ecosystem', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Business_ecosystem', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Not sure which one fits?',
    text: 'Our buying guide has eight tasks to try in any demo, and a score sheet you can copy.',
    href: '/blog/how-to-choose-school-management-software-india',
    label: 'Read how to choose',
  },
};
