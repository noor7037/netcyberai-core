import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'how-to-choose-school-management-software-india',
  title: 'How to Choose School Management Software in India',
  description:
    'Choose school management software by testing it on your own work: a message for vendors, eight demo tasks, a filled score sheet and the lines to get in writing.',
  line: 'Eight demo tasks, a score sheet and the lines to get in writing.',
  keyword: 'school management software India',
  topic: 'operations',
  audience: 'school owners and principals',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '8', label: 'tasks to test in every demo' },
  answerFirst:
    'Choose school management software by making it do your work, not by counting features. Write down your three biggest problems, shortlist three products, and give each the same 8 tasks using your own class list. Score them, drop any that cannot return your data, and get the full price and exit terms in writing.',
  atAGlance: [
    { label: 'Products to shortlist', value: 'Three. More than that and the demos blur together' },
    { label: 'Who sits in the demo', value: 'The fee clerk, two teachers and the principal, not only the owner' },
    { label: 'Who answers for student data', value: 'The school, even when a vendor stores it[^1]' },
    { label: 'Best time to change', value: 'Decide by the end of February, run a trial in March, begin on 1 April' },
    { label: 'Who wrote this', value: 'SchoolingRoot, and we sell school software. Use the same test on us' },
  ],
  body: [
    { type: 'heading', text: 'What should you write down before you call anyone?' },
    {
      type: 'paragraph',
      text: 'It is easy to buy from the best demo. The demo is the vendor’s best day, with the vendor’s own tidy data. So begin with your worst day. Ask the office, two teachers and the fee counter one question each: **what did you do twice last week?** Listen for answers like these.',
    },
    {
      type: 'list',
      items: [
        'The same child’s name is written in the admission register, the fee register, the attendance sheet and the report card.',
        'Nobody can say by 11 am which children are absent and whose parents have been told.',
        'The fee total in the register and the total in the bank never match on the first try.',
      ],
    },
    { type: 'paragraph', text: 'Pick three. These are the only features that matter in the first month. Everything else is a good thing to have later.' },
    { type: 'heading', text: 'What message should you send to each vendor?' },
    {
      type: 'paragraph',
      text: 'Ask all of them the same thing in writing, before the demo. In one software directory we read, many school products show no price at all, only “available on request”.[^2] A written question gets you a written answer.',
    },
    {
      type: 'message',
      title: 'First message to a vendor',
      when: 'Send the same words to all three, by email or WhatsApp.',
      en: 'Hello,\nWe are a [board] school in [town] with [number] students and [number] staff. We want to start in [month].\n\nOur three problems are:\n1. [problem]\n2. [problem]\n3. [problem]\n\nBefore a demo, please send in writing:\n1. The full cost for year 1 and year 2 for our number of students, with tax, setup, training and every module we would need.\n2. What is charged later: messages, payment gateway, new modules, support.\n3. Which of our records we can download ourselves, and in what format.\n4. What happens to our data if we leave.\n\nIn the demo we will ask you to do eight tasks with our own class list. Please keep 45 minutes.\n[Name, designation, school]',
    },
    { type: 'heading', text: 'Which tasks should they do in front of you?' },
    {
      type: 'paragraph',
      text: 'Take one real class list with you. Change the names and phone numbers first, because nobody outside the school needs your children’s details to give a demo. Then ask for these, in this order, and watch how many screens each one takes.',
    },
    {
      type: 'table',
      caption: 'The eight-task demo test',
      columns: ['Ask them to', 'It passes if', 'Worry if'],
      rows: [
        ['Load a class list of 40 from Excel', 'Wrong rows are listed with the reason', '“Our team will do it later”'],
        ['Mark attendance on a teacher’s own phone', 'A class takes about a minute', 'It works only on the office computer'],
        ['Take ₹2,000 against a fee of ₹5,000', 'The balance shows ₹3,000 and the receipt has a number', 'The fee turns to “paid”'],
        ['Cancel that receipt', 'It stays on record as cancelled, with a name and reason', 'It can simply be deleted'],
        ['Give a sibling discount', 'Someone approves it and the reason is kept', 'Anyone can change the amount'],
        ['Make one report card for Class 9', 'It uses your grading, and marks are typed only once', 'Marks are typed again in another screen'],
        ['Log in as a teacher and look for fees or salaries', 'The teacher cannot see them', 'Everyone sees everything'],
        ['Download all students and all dues', 'You get an Excel or CSV file in front of you', '“Please raise a request”'],
      ],
      note: 'The amounts are an example. CBSE sent schools a circular on the Class 9 scheme of studies, with a grade scale, on 29 October 2026, so ask to see this session’s format.[^3]',
    },
    {
      type: 'callout',
      kind: 'tip',
      title: 'Let the quietest person hold the phone',
      text: 'Ask the teacher who is least happy with computers to mark attendance without help. If that teacher manages in two tries, the school will manage. No list of features tells you this.',
    },
    { type: 'heading', text: 'How do you compare three products fairly?' },
    {
      type: 'paragraph',
      text: 'Give each part a weight before the demos, so that a beautiful screen cannot change your mind afterwards. Score from 1 to 5, multiply, and add. Here are two products scored by one school.',
    },
    {
      type: 'table',
      caption: 'Example score sheet (weights add up to 100)',
      columns: ['What you judge', 'Weight', 'Product A', 'Product B'],
      rows: [
        ['Fees and receipts', '30', '4, so 120', '4, so 120'],
        ['Daily use by teachers', '25', '5, so 125', '3, so 75'],
        ['Your data, privacy and leaving', '20', '2, so 40', '5, so 100'],
        ['What parents receive', '15', '3, so 45', '4, so 60'],
        ['Training and support', '10', '4, so 40', '3, so 30'],
        ['**Total out of 500**', '100', '**370**', '**385**'],
      ],
      note: 'An example, not two real products. Change the weights to fit your three problems, but fix them before the first demo.',
    },
    {
      type: 'paragraph',
      text: 'Product A had the better demo. Product B still wins, because A would not let the school take its data out. Keep one more rule: **a score of 1 or 2 on data ends the matter**, whatever the total says. You can live with a slow screen for a year. You cannot rebuild ten years of records.',
    },
    { type: 'heading', text: 'What does the new data law change in this choice?' },
    {
      type: 'paragraph',
      text: 'Under the Digital Personal Data Protection Act the school remains responsible for student data, including what a vendor does with it for the school, and it may use a vendor only under a valid contract.[^1] The Rules add that the contract must have suitable lines on security.[^4] They were notified on 14 November 2025 with eighteen months to comply, so most duties begin in May 2027, inside your first year with any product you buy now.[^5]',
    },
    {
      type: 'callout',
      kind: 'legal',
      title: 'Show the agreement to a lawyer',
      text: 'We are not lawyers and this is not legal advice. Before you sign for more than a year, ask one to read three things: who is responsible if data leaks, how you leave, and how the price can change.',
    },
    { type: 'heading', text: 'What should be in writing before you pay?' },
    {
      type: 'checklist',
      title: 'Nine lines for the quote or agreement',
      items: [
        'Total for year 1 and year 2, with tax, for our exact number of students',
        'What happens to the price if students increase or decrease',
        'Setup, training and data entry: free, or how much',
        'Which modules are ready today, and which are still being built, with the date promised',
        'Which records we can download ourselves, at any time, in Excel or CSV',
        'The country and city where the data is stored',
        'Who can open our data at the vendor’s side, and how a leak will be reported to us',
        'How to leave: notice period, final export, and the date our data is deleted',
        'Support: the number to call, the hours, and the language',
      ],
    },
    {
      type: 'paragraph',
      text: 'For line 5 to line 8, our [data ownership checklist](/blog/school-erp-data-ownership-pre-contract-checklist) has the follow-up questions. For lines 1 to 3, read [how to read a software quote](/blog/school-management-software-cost-india) before you compare prices.',
    },
    { type: 'heading', text: 'When should you say no to all of them?' },
    {
      type: 'list',
      items: [
        '**You have up to about 150 students and one person who keeps good registers.** [Free software or a tidy spreadsheet](/blog/is-free-school-software-enough) may be enough for now.',
        '**No one in the school will own it.** Software without one named person becomes a second register.',
        '**It is April or the week before exams.** Wait. Starting badly costs more than starting late.',
      ],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'SchoolingRoot is a school ecosystem with the office, teachers and families on one record. Fees, attendance, exams and CSV downloads work today. WhatsApp messages start after Meta approves the school’s own number. There is no transport, library or hostel module.',
      href: '/products/school-management',
      label: 'See what it covers',
    },
  ],
  hindiSummary: [
    'पहले अपनी तीन सबसे बड़ी दिक्कतें लिखिए। फ़ीचर की लंबी सूची से नहीं, इन्हीं से चुनाव कीजिए।',
    'तीन कंपनियाँ चुनिए और हर डेमो में वही आठ काम अपनी एक क्लास की सूची पर करवाइए।',
    'नंबर देने का तरीका डेमो से पहले तय कीजिए। जो कंपनी आपका डेटा वापस न दे, उसे छोड़ दीजिए।',
    'पूरा खर्च, टैक्स, ट्रेनिंग और छोड़ने की शर्तें लिखित में लीजिए।',
    'सॉफ्टवेयर किसी का भी हो, बच्चों के डेटा की ज़िम्मेदारी स्कूल की ही रहती है।',
  ],
  faqs: [
    {
      question: 'Is online software better than one installed on the school computer?',
      answer:
        'Online software lets teachers use their own phones, and a broken office computer does not take the records with it. An installed one works without internet. If your net fails often, ask the vendor to switch off the Wi-Fi during the demo and show what still works.',
    },
    {
      question: 'Should we get one made for our school?',
      answer: 'Rarely. Someone must then repair it, change it when CBSE or the state changes a format, and keep it safe for years. Ask who will do that in the third year, when the person who built it may have moved on.',
    },
    {
      question: 'How long should the first agreement be?',
      answer: 'One year, or monthly if offered. Take a longer one only after a full session, when you have seen admissions, fees, exams and promotion once.',
    },
  ],
  sources: [
    { label: 'Section 8, Digital Personal Data Protection Act, 2023: general obligations', publisher: 'dpdpa.com, text of the Act', url: 'https://dpdpa.com/dpdpa2023/chapter-2/section8.html', checkedOn: '2027-01-01' },
    { label: 'School management software in India: listings', publisher: 'SoftwareSuggest', url: 'https://www.softwaresuggest.com/school-management-software/india', checkedOn: '2027-01-01' },
    { label: 'Scheme of Studies for Class IX 2026-27, Circular Acad-70/2026 (PDF)', publisher: 'CBSE, 29 October 2026', url: 'https://cbseacademic.nic.in/web_material/Circulars/2026/70_Circular_2026.pdf', checkedOn: '2027-01-01' },
    { label: 'Digital Personal Data Protection Rules, 2025 (English, PDF)', publisher: 'dpdpa.com, text of the Gazette', url: 'https://dpdpa.com/DPDP_Rules_2025_English_only.pdf', checkedOn: '2027-01-01' },
    { label: 'DPDP Rules, 2025 notified', publisher: 'Press Information Bureau', url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2190655', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Give us the same eight tasks',
    text: 'Bring one class list and your three problems. We will do the tasks in front of you and tell you plainly what we do not do.',
    href: '/book-demo',
    label: 'Book a demo',
  },
};
