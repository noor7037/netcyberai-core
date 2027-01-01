import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'is-free-school-software-enough',
  title: 'Is Free School Software Enough for a Small School?',
  description:
    'Free school software can be enough for a small school. See the four kinds of free, where each one stops, a no-cost setup for 120 students and a weekly backup.',
  line: 'The four kinds of free, where each stops, and a no-cost setup that works.',
  keyword: 'free school management software',
  topic: 'operations',
  audience: 'owners of small schools',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '₹0', label: 'and the hours it still costs' },
  answerFirst:
    'Free school software is enough when you have up to about 150 students, one careful person in the office, and no need for teachers and parents to use it. Beyond that, a free plan usually stops at a student limit, at messages or at support. Check that you can download your data before you enter the first name.',
  atAGlance: [
    { label: 'Good enough for', value: 'One office person, one computer, fees and certificates' },
    { label: 'Usual first wall', value: 'The student limit. Some “free forever” plans ask for money beyond 50 or 100 students[^1]' },
    { label: 'Second wall', value: 'Limited SMS or email messages to parents[^1]' },
    { label: 'Never accept', value: 'A plan where you cannot download your student and fee lists yourself' },
    { label: 'Not free even then', value: 'The hours, the backup, and your duty to protect children’s data' },
  ],
  body: [
    { type: 'heading', text: 'What does “free” mean here?' },
    { type: 'paragraph', text: 'Four different things are sold under one word. Know which one is in front of you before you type a hundred names into it.' },
    {
      type: 'comparison',
      title: 'Four kinds of free',
      options: [
        {
          name: 'Free plan',
          bestFor: 'trying one product slowly, with few students',
          good: ['Nothing to install', 'You can move up later without typing again'],
          watch: ['The student limit', 'What the company earns from, if not from you'],
        },
        {
          name: 'Free trial',
          bestFor: 'deciding in a month',
          good: ['Everything is open', 'You see the real product'],
          watch: ['It ends. Note the date', 'Ask what happens to your data on the last day'],
        },
        {
          name: 'Open-source software',
          bestFor: 'schools with a technical person on staff',
          good: ['No licence fee', 'Your data stays on your server'],
          watch: ['Someone must install, update and repair it', 'The server costs money every month'],
        },
        {
          name: 'Spreadsheet and free tools',
          bestFor: 'schools under about 150 students',
          good: ['You already know how', 'No company in between'],
          watch: ['Two people cannot safely edit at once', 'One wrong sort can mix up every row'],
        },
      ],
    },
    {
      type: 'paragraph',
      text: 'Open source deserves one honest number. A 2026 price guide puts the server for one well-known free school system at ₹5,000 to ₹15,000 a month.[^2] That is a seller’s figure, and a small school may manage with less, but it is not zero.',
    },
    { type: 'heading', text: 'What can a school of 120 run at no cost?' },
    {
      type: 'table',
      caption: 'A no-cost setup, job by job',
      columns: ['Job', 'How', 'Works until'],
      rows: [
        ['Student list', 'One spreadsheet: one row a child, one person who edits it', 'Two people need to edit it every day'],
        ['Fees', 'A second sheet with receipt number, date, child, amount and mode', 'You cannot tell the balance within a minute'],
        ['Receipts', '[Fee receipt generator](/free-tools/fee-receipt-generator), printed or saved as PDF', 'More than about 20 receipts a day'],
        ['Transfer certificate', '[TC generator](/free-tools/transfer-certificate-generator), with a hand-kept serial register', 'Serial numbers are missed or repeated'],
        ['Report cards', '[Report card generator](/free-tools/report-card-generator)', 'Five teachers must enter marks for the same class'],
        ['Attendance', 'The paper register, totals typed once a month', 'Parents ask the same day'],
        ['Messages', 'The WhatsApp Business app on the office phone', 'You write to hundreds of parents each week'],
      ],
      note: 'The limits in the last column are our view, not a rule. The linked tools are ours. They work in the browser without an account. They do not keep a register for you, so the serial numbers and the office copy stay your job.',
    },
    { type: 'heading', text: 'Where does free become costly?' },
    {
      type: 'paragraph',
      text: 'The bill arrives in hours. Here is the sum for one clerk. Put in your own numbers before you decide.',
    },
    {
      type: 'example',
      title: 'Example: one clerk, 300 students',
      given: [
        { label: 'Matching the fee register with the bank', value: '5 hours a week' },
        { label: 'Writing reminders one by one', value: '3 hours a week' },
        { label: 'Typing the same names for exams and certificates', value: '2 hours a week' },
        { label: 'Salary', value: '₹15,000 a month for 200 hours' },
      ],
      lines: [
        { text: 'Hours a month', sum: '(5 + 3 + 2) × 4 = 40 hours' },
        { text: 'Cost of an hour', sum: '₹15,000 ÷ 200 = ₹75' },
        { text: 'Cost a month', sum: '40 × ₹75 = ₹3,000' },
        { text: 'For 300 students', sum: '₹3,000 ÷ 300 = ₹10 a student a month' },
      ],
      result: 'If paid software costs less than ₹10 a student a month and removes most of these hours, it is cheaper than free.',
      note: 'The hours and salary are an example. To compare, one 2026 guide gives ₹50 to ₹600 a student a year for paid products, which is about ₹4 to ₹50 a month.[^2] Our own begin at ₹15 a month.[^3]',
    },
    {
      type: 'paragraph',
      text: 'Notice what this says about us. At 300 students our smallest plan costs more than this clerk’s lost hours. It is worth paying only if it also brings in fees that are being missed, or gives teachers and parents something they do not have now. If it does not, stay with free.',
    },
    { type: 'heading', text: 'What should you check in a free plan?' },
    {
      type: 'checklist',
      title: 'Seven checks, ten minutes',
      items: [
        'The exact number of students allowed, and the price of the next step.',
        'How many messages a month are free, and the rate after that.',
        'Enter two children, then download the list. Did you get a file that opens in Excel?',
        'Can you give the clerk and the principal separate logins?',
        'Is there a phone number or only an email? Send a question and time the answer.',
        'Does it put the company’s name or advertisements on your receipts, or show them to parents?',
        'What do the terms say about using your data for other purposes?',
      ],
    },
    {
      type: 'callout',
      kind: 'limits',
      title: 'Free does not change your duty',
      text: 'Under the data protection Act the school stays responsible for the student data it collects, whoever stores it.[^4] So leave out what you do not need. A fee list needs no Aadhaar number, no religion and no photo.',
    },
    { type: 'heading', text: 'How do you keep a free setup safe?' },
    {
      type: 'steps',
      title: 'Friday, fifteen minutes',
      items: [
        { title: 'Save a copy with the date', text: 'Name it “students-2027-01-08”. Do not save over last week’s file.' },
        { title: 'Put it in a second place', text: 'A pen drive locked in the principal’s room, or the school’s own online drive with a password.' },
        { title: 'Count two numbers', text: 'Total students and total fees received. Write both on paper, with your signature.' },
        { title: 'Open last week’s copy', text: 'A backup that has never been opened is only a hope.' },
      ],
    },
    { type: 'heading', text: 'When is it time to pay?' },
    {
      type: 'list',
      items: [
        'Three or more people must enter data on the same day.',
        'A parent was asked for a fee they had already paid, twice in one term.',
        'You cannot say on the 10th of the month who still owes.',
        'Teachers keep their own lists, and the lists disagree.',
        'The one person who understands the sheet has given notice.',
      ],
    },
    {
      type: 'paragraph',
      text: 'If two of these are true, shortlist three products and use the [eight-task demo test](/blog/how-to-choose-school-management-software-india). A clean spreadsheet will make the change easy, so the free months were not wasted.',
    },
    {
      type: 'product',
      status: 'works today',
      text: 'We do not have a free version of the full SchoolingRoot. What is free is the set of tools, with no account and no time limit, and the first month of any plan.',
      href: '/pricing',
      label: 'See what is free and what is not',
    },
  ],
  hindiSummary: [
    'करीब 150 बच्चों तक और दफ़्तर में एक सावधान व्यक्ति हो, तो मुफ़्त तरीके से काम चल सकता है।',
    '“फ्री” चार तरह का होता है: फ्री प्लान, फ्री ट्रायल, ओपन सोर्स, और Excel के साथ मुफ़्त टूल।',
    'नाम भरने से पहले देख लीजिए कि बच्चों की और फीस की सूची खुद डाउनलोड होती है या नहीं।',
    'मुफ़्त का खर्च घंटों में आता है। क्लर्क के कितने घंटे जाते हैं, यह जोड़कर ही फ़ैसला कीजिए।',
    'हर शुक्रवार तारीख डालकर एक कॉपी दूसरी जगह रखिए।',
  ],
  faqs: [
    {
      question: 'Is UDISE+ not already a free school software?',
      answer: 'No. UDISE+ is the government’s record of schools, teachers and students. It does not collect your fees, print your receipts or send messages. You still need your own record, and a clean one makes the UDISE+ entry quicker.',
    },
    {
      question: 'Can we use a free plan only for fees and keep the rest on paper?',
      answer: 'Yes, and it is a sensible way to start. Fees give the quickest benefit. Keep the admission register on paper in any case, because it is the school’s original record.',
    },
  ],
  sources: [
    { label: 'Free school management software: listings and buying guide', publisher: 'SoftwareSuggest', url: 'https://www.softwaresuggest.com/school-management-software/free', checkedOn: '2027-01-01' },
    { label: 'School management software cost in India 2026 (a seller’s guide)', publisher: 'CodingClave', url: 'https://codingclave.com/guides/school-management-software-cost-india-2026', checkedOn: '2027-01-01' },
    { label: 'Pricing', publisher: 'SchoolingRoot', url: 'https://www.schoolingroot.com/pricing', checkedOn: '2027-01-01' },
    { label: 'Section 8, Digital Personal Data Protection Act, 2023', publisher: 'dpdpa.com, text of the Act', url: 'https://dpdpa.com/dpdpa2023/chapter-2/section8.html', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Start with the job that hurts most',
    text: 'Receipts, certificates, fee plans, timetables and more. Open one, use it and close the tab.',
    href: '/free-tools',
    label: 'See all free tools',
  },
};
