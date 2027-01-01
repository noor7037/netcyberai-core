import type { ModuleId } from '@/demo-fixture/principal-dashboard';
import type { Tone } from '@/lib/semantic';
import type { IconName } from '@/components/visual/Icons';
import type { PictureKey } from '@/components/catalog/pictures';
import { companyName } from '@/lib/site-config';

// Single source for the product and solution pages: the menus, the /products and /solutions hubs, every detail page and
// the llms files read from here. src/content/catalog.test.ts holds each page to the site's SEO rules and to the truth
// rules below, so a copy edit cannot quietly break either.
//
// Truth rules:
//   - `today` is what a school can use now. `whatsapp` is built, and starts when Meta approves the school's own number.
//     `notYet` is what is not built. A page whose module is not fully live must fill one of the last two.
//   - No customer names, results, statistics or certifications. A board or a law is named for what the product does,
//     never as an approval.
//   - Prices are never typed here: `price` names the plans, and the page reads src/content/pricing.ts.

export interface Faq {
  question: string;
  answer: string;
}

export type PaidPlan = 'starter' | 'growth' | 'compass';

export interface CatalogPage {
  slug: string;
  // The same page in Hindi, under /hi (C659): linked from the top of the page, in Hindi.
  hindiPage?: string;
  name: string;
  tone: Tone;
  icon: IconName;
  iconSrc?: string;
  // A product for families, not schools (C603): family wording, and TopperRoot as the next step.
  audience?: 'family';
  // The group on /products.
  group?: 'school' | 'teachers' | 'families';
  // The modules the page is about, for the test that holds `today` to src/content/module-status.ts.
  modules: ModuleId[];
  menuBlurb: string;
  title: string;
  description: string;
  heroTitle: string;
  // What the person gets in their own day, in one or two sentences.
  heroLead: string;
  picture: PictureKey;
  today: string[];
  whatsapp?: string[];
  notYet?: string[];
  facts: { title: string; detail: string }[];
  price: { plan: PaidPlan; covers: string }[];
  // A free tool or page that goes with this one.
  next?: { label: string; href: string };
  // Paths of pages that go with this one.
  related: string[];
  faqs: Faq[];
}

export const products: CatalogPage[] = [
  {
    slug: 'school-management',
    hindiPage: '/hi/school-management-software',
    name: 'School records',
    tone: 'trust',
    icon: 'school',
    group: 'school',
    modules: ['students', 'parents', 'documents'],
    menuBlurb: 'Students, families, ID cards and certificates from one record.',
    title: 'School management software in India',
    description:
      'School management software where a child’s details are typed once: student records, families, ID cards, certificates, fees and attendance on a single record.',
    heroTitle: 'Type a child’s details once. Every page has them.',
    heroLead:
      'In SchoolingRoot, attendance, fees, report cards, ID cards and the transfer certificate all read the same student record, so your office never copies a name from one register to another.',
    picture: 'record',
    today: [
      'Student and guardian records, with brothers and sisters linked as one family',
      'Import from a CSV file, or from a photo of a page of your admission register',
      'ID cards with a QR code, five designs, printed for a whole class',
      'Transfer, bonafide, character and study certificates from the record',
      'Consent written down for each guardian and each purpose',
      'The main records as CSV files, whenever you want them',
    ],
    notYet: ['One file that holds everything, uploaded documents included'],
    facts: [
      { title: 'Your old register comes along', detail: 'Photograph a page of the admission register. The app reads the rows, you check each one beside the photo, and nothing is saved until you import.' },
      { title: 'A bad row never slips in', detail: 'The file is checked before anything is saved. Each row with a problem is listed, and the import saves every row or none.' },
      { title: 'One register of certificates', detail: 'Each certificate takes the next number, and a number is never used twice. If one was issued by mistake, it is withdrawn and its QR code says so.' },
      { title: 'A lost ID card stops working', detail: 'The QR code holds no personal details and opens only for your signed-in staff. Report a card lost and the old code is dead at once.' },
    ],
    price: [
      { plan: 'starter', covers: 'Records, import, ID cards and consent' },
      { plan: 'growth', covers: 'Certificates and admissions' },
    ],
    next: { label: 'Make a transfer certificate free', href: '/free-tools/transfer-certificate-generator' },
    related: ['/solutions/school-admin', '/products/fees-billing', '/solutions/admissions'],
    faqs: [
      { question: 'Our records are in paper registers. Can we still start?', answer: 'Yes. Photograph the register pages and check what the app read, or send them to us: we prepare and upload your data free.' },
      { question: 'Who can issue a transfer certificate?', answer: 'The school office, from the student record. Each certificate goes into the register with its number, the date and who issued it, and the principal can withdraw one.' },
      { question: 'Can we take our data out?', answer: 'Yes. The principal and the school admin download students, guardians, staff, attendance, homework, marks, fees and payments as CSV files, on every paid plan. One file holding everything is not built yet.' },
    ],
  },
  {
    slug: 'fees-billing',
    hindiPage: '/hi/school-fee-software',
    name: 'Fees',
    tone: 'action',
    icon: 'fees',
    group: 'school',
    modules: ['fees'],
    menuBlurb: 'Dues, UPI, receipts, reminders and the follow-up list.',
    title: 'School fee management software with UPI',
    description:
      'School fee management software: dues from your fee structure, UPI straight into the school’s own bank account, numbered receipts and a daily follow-up list.',
    heroTitle: 'See who has paid, who has not, and who promised',
    heroLead:
      'Each morning the accounts desk opens one list: payments to check against the bank, families past their date, and the promises due today. Parents pay by UPI straight into your school’s own account.',
    picture: 'fees',
    today: [
      'Fee heads and dated structures for each class, with dues raised from them',
      'Concessions a person approves, a sibling rule and RTE admissions',
      'Counter payments with numbered receipts, one receipt for the whole family',
      'UPI into the school’s own account, checked against your bank statement',
      'Reminders by email 3 days before, on the day and 7 days after',
      'A follow-up list with calls, promises to pay and hardship',
      'An RTE claim desk, with the state’s rate and evidence for each child',
    ],
    whatsapp: ['The same reminders and receipts on WhatsApp'],
    notYet: ['Paying online by card'],
    facts: [
      { title: 'We never touch the money', detail: 'Parents pay your school’s own UPI ID. The money does not pass through us, and we take no cut of it.' },
      { title: 'A screenshot is not a receipt', detail: 'A receipt goes out after the payment is found in the bank, one by one or from the statement you upload. The amount or the date alone is never enough.' },
      { title: 'A family that promised is left alone', detail: 'While a promise to pay or a hardship is open, no reminder goes to that family. When the date passes, they are back on your list.' },
      { title: 'A mistake is reversed, never rewritten', detail: 'A wrong receipt is reversed with a reason and its number is not used again, so the book always adds up.' },
      { title: 'The late fee is your choice', detail: 'It is off until you switch it on. You set the amount and the days of grace, and it never fines the past.' },
    ],
    price: [
      { plan: 'starter', covers: 'Dues, UPI, receipts, reminders and follow-up' },
      { plan: 'growth', covers: 'The RTE claim desk' },
    ],
    next: { label: 'Make a fee receipt free', href: '/free-tools/fee-receipt-generator' },
    related: ['/features/whatsapp-fee-recovery-upi', '/solutions/school-admin', '/products/reports-analytics'],
    faqs: [
      { question: 'Does it replace our accounting software?', answer: 'No. It runs fee dues, payments, receipts and follow-up. Your accountant can keep the books in the software they use today, with the CSV files.' },
      { question: 'Can one parent pay for two children together?', answer: 'Yes. Brothers and sisters can share one payment link and one receipt, and each child’s amount is shown.' },
      { question: 'Do reminders go on WhatsApp?', answer: 'They go by email today, when the school switches them on. WhatsApp reminders start when Meta approves your school’s own number.' },
    ],
  },
  {
    slug: 'attendance-safety',
    name: 'Attendance',
    tone: 'success',
    icon: 'attendance',
    group: 'school',
    modules: ['attendance', 'staff', 'early-warning'],
    menuBlurb: 'Marked once on a phone. Absent children seen the same morning.',
    title: 'School attendance app for teachers',
    description:
      'A school attendance app for teachers: everyone starts as present, tap only who is absent, works without internet, and the office sees every class by morning.',
    heroTitle: 'Attendance done before the first lesson starts',
    heroLead:
      'Every child starts as present. The teacher taps only those who are absent, late or on leave and presses submit, even with no internet. The office sees which classes are still to be marked.',
    picture: 'attendance',
    today: [
      'Class attendance on any phone, kept on the phone when the internet is down',
      'Absent, late and on leave, each with its own count',
      'Corrections with who made them and why',
      'Flags for children whose absence is building up',
      'Staff leave, staff check-in at the school, and cover for an absent teacher',
    ],
    whatsapp: ['A message to the parents of an absent child, the same morning'],
    notYet: ['Cover duties sent to a teacher as a message: today they see them in the app'],
    facts: [
      { title: 'The first mark is safe', detail: 'If two people mark the same class, the first marks stay and the second is offered as a correction. Nothing is quietly overwritten.' },
      { title: 'Past days are locked', detail: 'A teacher cannot change yesterday. The office can, with a reason, for as many days back as the school allows.' },
      { title: 'Cover in one tap', detail: 'When a teacher’s leave is approved, their periods are listed with the free teachers for each, and why each is offered. A person chooses.' },
      { title: 'Staff check-in keeps no location', detail: 'Staff check in with one tap at the school. Only the distance and the time are kept, never where the person was. The principal switches it on.' },
    ],
    price: [
      { plan: 'starter', covers: 'Class attendance and alerts' },
      { plan: 'growth', covers: 'Staff leave and teacher cover' },
      { plan: 'compass', covers: 'Early Warning flags' },
    ],
    next: { label: 'Plan how a child can recover attendance', href: '/free-tools/attendance-recovery-planner' },
    related: ['/solutions/teacher', '/products/parent-engagement', '/solutions/principal'],
    faqs: [
      { question: 'What happens when there is no internet?', answer: 'The marks stay on the phone and go up when the internet is back. Marks that arrive after the day has ended wait for the office to apply them.' },
      { question: 'Is every absence sent to the parent?', answer: 'Only to a guardian who agreed to these messages, outside the school’s quiet hours, and once the school’s WhatsApp number is approved.' },
      { question: 'Does it need a biometric machine?', answer: 'No. Teachers and staff use the phones they have.' },
    ],
  },
  {
    slug: 'academics',
    name: 'Exams and report cards',
    tone: 'product',
    icon: 'academics',
    group: 'school',
    modules: ['exams', 'timetable', 'homework', 'academics'],
    menuBlurb: 'Marks, AI-checked answer sheets, results and report card PDFs.',
    title: 'Exam and report card software for schools',
    description:
      'Exam and report card software for CBSE, CISCE and state board schools: marks by phone, answer sheets checked with AI and approved by teachers, report card PDFs.',
    heroTitle: 'From the last exam to report cards, without copying marks',
    heroLead:
      'Teachers enter marks on a phone, or photograph the answer sheets and approve what the AI suggests. The result follows your grading scheme, and the whole class’s report cards come out in one PDF.',
    picture: 'results',
    today: [
      'Exams, papers and marks entry in roll order, with absent and exempt',
      'Your own grading scheme, or the CBSE or CISCE preset copied from the board’s document',
      'Answer sheets read and marked by AI, approved by the teacher before any mark counts',
      'Question papers made from the chapters that were taught',
      'Bubble sheets read by a phone, and online tests',
      'Report cards and the Holistic Progress Card as PDFs',
      'Homework with a photo or PDF, and who has done it',
    ],
    notYet: ['Report cards sent to parents on WhatsApp: today they are printed or handed over'],
    facts: [
      { title: 'The AI suggests, the teacher decides', detail: 'The app says which answers it was not sure of. The teacher looks at those, approves the rest, and can change any mark until the result is published.' },
      { title: 'A published result is frozen', detail: 'Marks and the grading scheme are kept together. To correct one, the principal reopens it with a reason and publishes again.' },
      { title: 'No rank, anywhere', detail: 'Results are in roll order. A child is compared only with their own earlier exams.' },
      { title: 'A grade is never guessed', detail: 'If a percent falls in no band of your scheme, the card shows no grade instead of the nearest one.' },
    ],
    price: [
      { plan: 'starter', covers: 'Exams, AI checking of 500 pages a month, and report cards' },
      { plan: 'growth', covers: 'The timetable generator' },
    ],
    next: { label: 'Make a report card free', href: '/free-tools/report-card-generator' },
    related: ['/features/ai-answer-sheet-marking', '/features/report-cards-hpc', '/solutions/cbse'],
    faqs: [
      { question: 'Can we keep our own grading scheme?', answer: 'Yes. Set your bands, pass marks, components and terms, or start from the CBSE or CISCE preset. For a state board we add the preset from the board’s circular when your school joins.' },
      { question: 'Does the AI give the final marks?', answer: 'No. Nothing counts until the teacher has approved it.' },
      { question: 'Do we need a scanner?', answer: 'No. A phone camera is enough. A PDF from a scanner works too.' },
    ],
  },
  {
    slug: 'parent-engagement',
    name: 'Parent updates',
    tone: 'communication',
    icon: 'parent',
    group: 'school',
    modules: ['pulse', 'communication', 'ptm', 'events', 'complaints'],
    menuBlurb: 'What was taught today, notices and replies, one parent at a time.',
    title: 'WhatsApp updates for school parents',
    description:
      'Parent updates for schools: what was taught today and the homework, sent one parent at a time on WhatsApp with consent, and replies that reach the teacher.',
    heroTitle: 'Parents know what was taught today',
    heroLead:
      'The teacher taps what was taught. The message to parents is written from it, in English and Hindi, with the homework. A parent answers with one digit, and “needs help” reaches the teacher.',
    picture: 'pulse',
    today: [
      'The day’s message written from what the teacher recorded, ready to read and change',
      'Notices written by staff and approved by the principal',
      'Parent meetings with time slots, events, and complaints with an owner and a due time',
      'Consent for each purpose, quiet hours, and a log of every message',
    ],
    whatsapp: [
      'The daily message, notices, meeting invitations and reminders on the parent’s phone',
      'Replies: “understood”, “needs help”, a meeting time, or STOP',
    ],
    notYet: ['Photos with an event, and an events calendar'],
    facts: [
      { title: 'One parent at a time', detail: 'There is no class group. No parent sees another parent’s number or reply.' },
      { title: 'Parents are never told a lesson happened when it did not', detail: 'A lesson marked “not taught” makes no message at all.' },
      { title: 'Consent comes first', detail: 'Before a message goes, the app checks that this guardian agreed to this kind of message. STOP is respected.' },
      { title: 'Nothing leaves at night', detail: 'You set the quiet hours. A message written at 10 pm waits for the morning.' },
      { title: 'You know it arrived', detail: 'A notice shows how many guardians it was delivered to and how many read it.' },
    ],
    price: [
      { plan: 'starter', covers: 'The daily message, notices and replies' },
      { plan: 'growth', covers: 'Parent meetings, events and complaints' },
    ],
    related: ['/features/daily-learning-pulse-hinglish', '/features/school-link', '/products/attendance-safety'],
    faqs: [
      { question: 'When does WhatsApp start for our school?', answer: 'When Meta approves your school’s own WhatsApp number. We set it up with you. Until then the messages are prepared and kept in the app, and none reaches a parent.' },
      { question: 'What does WhatsApp cost?', answer: 'Meta charges for each message at its own rate, separate from our price. You set a monthly budget, and messages stop when it is reached.' },
      { question: 'Do parents have to install an app?', answer: 'No. School updates come on WhatsApp. A family that also wants the tutor and the chapters can use TopperRoot.' },
    ],
  },
  {
    slug: 'compliance-security',
    name: 'Compliance and student data',
    tone: 'trust',
    icon: 'shield',
    group: 'school',
    modules: ['compliance'],
    menuBlurb: 'APAAR data check, TET register, disclosure, Form 6 and consent.',
    title: 'School compliance and student data',
    description:
      'For school compliance work: APAAR and UDISE+ data check, teacher TET register, public disclosure, Haryana Form 6 fee data, SQAAF evidence and DPDP consent.',
    heroTitle: 'When the inspector or the portal asks, the file is ready',
    heroLead:
      'Names that do not match Aadhaar, TET certificates, the disclosure your board wants, Form 6 fee data and parents’ consent are kept in one place, with the date and the source of each.',
    picture: 'compliance',
    today: [
      'Student data check for UDISE+ and APAAR: every name, date of birth and gender that does not match',
      'Teacher qualification and TET register, with what ends soon listed first',
      'Mandatory public disclosure items, ready to print',
      'Haryana Form 6 fee data worked out from your fee structures',
      'SQAAF evidence tagged to CBSE’s own standards',
      'Consent for each guardian and purpose, and parents’ data requests followed to the end',
    ],
    whatsapp: ['Asking a family which spelling or date is right, and keeping the answer'],
    notYet: ['A direct connection to the UDISE+ or APAAR portals: you enter the corrected details there yourself'],
    facts: [
      { title: 'Never the Aadhaar number', detail: 'You type the name, date of birth and gender as printed. A 12-digit Aadhaar number is refused wherever it is typed.' },
      { title: 'Nothing is assumed', detail: 'For Form 6, the consumer price index and the deadline are typed by you with the web address of the official source and the day you read it.' },
      { title: 'No other school can see your data', detail: 'Each school’s records are kept apart inside the database itself, not only by the screens.' },
      { title: 'Nobody can quietly change a record', detail: 'Each change is written down with who, what and when. Staff cannot edit or delete that list.' },
    ],
    price: [
      { plan: 'starter', covers: 'The student data check and consent' },
      { plan: 'growth', covers: 'The compliance desk' },
    ],
    next: { label: 'Check your student list for APAAR free', href: '/free-tools/student-data-check' },
    related: ['/security/data-ownership', '/blog/haryana-form-6-fee-hike-compliance-guide', '/solutions/cbse'],
    faqs: [
      { question: 'Does it file anything for us?', answer: 'No. It gets the details right and ready. You file them on the state’s or the board’s own portal.' },
      { question: 'Are you certified for the DPDP Act?', answer: 'We claim no certificate. The app records consent, follows data requests and lets parents withdraw. Your own adviser decides what the law needs from your school.' },
      { question: 'Where is our data kept?', answer: 'The database is in Mumbai. The services that run AI and send messages may process data in other countries. The data ownership page says which.' },
    ],
  },
  {
    slug: 'reports-analytics',
    name: 'Reports',
    tone: 'intelligence',
    icon: 'reports',
    group: 'school',
    modules: ['reports', 'school-auditor'],
    menuBlurb: 'Daily collection, attendance by class, dues and more as tables.',
    title: 'School reports: fees, attendance, results',
    description:
      'School reports for principals and accounts: daily collection, dues, attendance by class, absentees and homework, for any dates, each one with its CSV file.',
    heroTitle: 'The report you were going to ask someone for',
    heroLead:
      'Choose a report and the dates. You get one table with a total and a CSV file of exactly those rows, counted from the same record the school works in all day.',
    picture: 'reports',
    today: [
      'A fixed list for each role: fees for accounts, attendance and homework for the coordinator, all of them for the principal',
      'Today, 7 days, 30 days or any two dates, up to a year',
      'A total row, and “Why this?” under each table',
      'A CSV file with exactly the rows on the screen',
      'A weekly check-up of the school: twelve checks, each passing or needing attention',
    ],
    notYet: ['Building your own report, a report sent on a schedule, and PDF reports'],
    facts: [
      { title: 'Every number opens', detail: 'On the dashboard, a number opens the rows behind it: the classes not marked, the fees overdue, the children absent.' },
      { title: 'No mystery score', detail: 'The check-up counts how many of its twelve checks pass. It gives the school no score, grade or percentage.' },
      { title: 'Nobody is ranked', detail: 'Rows come in the order of a date or a name, never from best to worst.' },
      { title: 'Downloads are written down', detail: 'The school can see who downloaded which report, and when.' },
    ],
    price: [
      { plan: 'starter', covers: 'Reports and CSV files' },
      { plan: 'growth', covers: 'The principal’s dashboard' },
      { plan: 'compass', covers: 'The school check-up' },
    ],
    related: ['/solutions/principal', '/products/fees-billing', '/products/academics'],
    faqs: [
      { question: 'Can we make our own report?', answer: 'Not yet. The list is fixed today. Each report downloads as a CSV file that opens in Excel, where you can arrange it as you like.' },
      { question: 'Who can see the fee reports?', answer: 'The principal, the school admin and the accountant. Teachers do not see fees.' },
    ],
  },
  {
    slug: 'ai-insights',
    name: 'AI for teachers',
    tone: 'intelligence',
    icon: 'sparkle',
    group: 'teachers',
    modules: ['early-warning', 'teacher-copilot', 'learning-genome', 'curriculum-gap', 'exams'],
    menuBlurb: 'Answer sheets checked, lesson drafts, and children who need a look.',
    title: 'AI tools for school teachers',
    description:
      'AI tools for school teachers: handwritten answer sheets checked, lesson plans and worksheets drafted, and the children who need help listed with the reason.',
    heroTitle: 'The checking pile gets smaller. The quiet child gets noticed.',
    heroLead:
      'AI reads the answer sheets and drafts tomorrow’s worksheet. Plain rules, not AI, list the children who need a look and say why. In both, a teacher decides what happens next.',
    picture: 'flags',
    today: [
      'Handwritten answer sheets read and marked against your answer key, for the teacher to approve',
      'Teacher Copilot: a lesson plan, a worksheet or the day’s message from the topic you taught',
      'Early Warning: children flagged from attendance, homework, “needs help” replies and marks',
      'Personal Best and Most Improved, each child against their own past',
      'Learning Genome: a child’s own strengths and gaps, exam by exam',
      'Curriculum Gap: what was taught, what was tested and what was skipped',
    ],
    notYet: ['AI answers to a parent’s question “what can I do at home?”', 'A private feedback card for teachers'],
    facts: [
      { title: 'Each flag says why', detail: 'You see the days and the homework it rests on, and the rule. When the reasons are gone, the flag closes by itself.' },
      { title: 'No child’s name goes out with a lesson draft', detail: 'Copilot is sent only the class level, the subject and the topic. Nothing about a student, a parent or a teacher.' },
      { title: 'Nothing is kept until you approve', detail: 'A draft can be wrong. You change it, approve it, or throw it away.' },
      { title: 'Teachers are not scored', detail: 'There is no teacher score, no ranking and no leaderboard.' },
    ],
    price: [
      { plan: 'starter', covers: 'AI checking of 500 answer-sheet pages a month' },
      { plan: 'compass', covers: 'Early Warning, Personal Best, Learning Genome and Curriculum Gap' },
    ],
    related: ['/features/ai-answer-sheet-marking', '/features/question-paper-generator', '/features/connect-ai-assistant'],
    faqs: [
      { question: 'Can the AI change marks or records?', answer: 'No. It suggests. A mark counts when a teacher approves it, and a record changes when a person with the right role changes it.' },
      { question: 'Does the school see a list of weak students?', answer: 'It sees children who need a look, in the order of class and name, each with a reason. There is no ranking. Parents are sent nothing from this screen.' },
      { question: 'Can we connect our own AI assistant?', answer: 'The connection is built and runs on test schools. It is not switched on for real schools yet.' },
    ],
  },
  {
    slug: 'focus-lock',
    name: 'Focus Lock',
    tone: 'trust',
    icon: 'lock',
    iconSrc: '/brand/focuslock-icon.svg',
    audience: 'family',
    group: 'families',
    modules: [],
    menuBlurb: 'Learn First. Unlock Next. Games wait until today’s study is done.',
    title: 'Focus Lock: study first, then the phone',
    description:
      'Focus Lock, a product of NetCyberAI: an Android app that keeps games and videos closed until your child finishes today’s study in TopperRoot. You set it up.',
    heroTitle: 'Learn First. Unlock Next.',
    heroLead: `Focus Lock is an Android app by ${companyName} that keeps games, videos, social apps and browsers closed on a child’s phone until today’s study in TopperRoot is done. Calls and messages always work.`,
    picture: 'focus',
    today: [
      'You pick the apps to lock, the days and the times',
      'The lock opens by itself when today’s study in TopperRoot is done',
      'Phone calls, contacts and messages are never locked',
      'You choose whether WhatsApp stays open in study time',
      'Your PIN opens everything for a while, and the lock comes back after',
      'You are told if the lock is switched off or the phone’s clock is changed',
    ],
    notYet: ['An iPhone version: Focus Lock is for Android phones only'],
    facts: [
      { title: 'Study counts, not opening a page', detail: 'The lock opens from answers your child has checked, so leaving a chapter open does nothing.' },
      { title: 'The child knows what is left', detail: 'The lock screen lists what is still pending today, so there is no argument about it.' },
      { title: 'Ready with sensible times', detail: 'Games, videos, social apps and browsers are ticked to start, Monday to Friday, 4 pm to 9 pm. Change any of it.' },
      { title: 'App use stays on the phone', detail: 'Which apps are opened, and when, never leaves the phone. It reports only that the lock is on.' },
    ],
    price: [],
    related: ['/topperroot', '/features/parent-controls-progress', '/features/study-chapters-labs'],
    faqs: [
      { question: 'Does it need TopperRoot?', answer: 'Yes. The child studies in TopperRoot, and the lock opens when that day’s study is complete. You connect the two when you set it up.' },
      { question: 'Can my child get around it?', answer: 'No phone can be made impossible to tamper with. Changing the lock needs your PIN, and you are told if a permission is switched off or the clock is changed.' },
      { question: 'Does it work on iPhone?', answer: 'No. Focus Lock is for Android phones only.' },
    ],
  },
];

export const solutions: CatalogPage[] = [
  {
    slug: 'principal',
    name: 'For principals',
    tone: 'trust',
    icon: 'principal',
    modules: ['reports', 'early-warning', 'complaints'],
    menuBlurb: 'What needs you today, and the numbers behind it.',
    title: 'School dashboard for principals',
    description:
      'A school dashboard for principals: attendance, fees collected and overdue, homework, syllabus and what needs you today, each number opening the rows behind it.',
    heroTitle: 'Know how the school is doing before the first bell',
    heroLead:
      'Open one page and see how many children are here, what fees came in, which classes are not marked yet and what is waiting for your decision. Tap a number to see the names behind it.',
    picture: 'home',
    today: [
      'Six main numbers, then a tab each for today, learning, money, parents and staff',
      '“Needs your attention”, with one button to the place that fixes each thing',
      'Today, 7 days, 30 days or your own dates, compared with the days before',
      'Notices, results, leave and concessions waiting for your approval',
      'Complaints that passed their due time come to you by themselves',
      'Three what-ifs from your own records: a fee change, hiring, an attendance target',
    ],
    whatsapp: ['How many parents a notice was delivered to, and how many read it'],
    notYet: ['A report that reaches you by itself each week'],
    facts: [
      { title: 'A number you can question', detail: '“Why this?” under each number says how it is counted, from what, and when.' },
      { title: 'A missing number is never a zero', detail: 'If something is not set up yet, the page says so and tells you what to do first.' },
      { title: 'Ask in plain words', detail: 'Type “Make section C for Class 6”. The app prepares the change, shows what will be different, and waits for you to press “Go live”.' },
      { title: 'No public list of teachers', detail: 'You see classes and open work. There is no teacher score to defend.' },
    ],
    price: [
      { plan: 'growth', covers: 'The dashboard, leave, complaints and approvals' },
      { plan: 'compass', covers: 'Early Warning and the school check-up' },
    ],
    next: { label: 'Look at the dashboard in the tour', href: '/product-tour#dashboard' },
    related: ['/products/reports-analytics', '/products/compliance-security', '/solutions/teacher'],
    faqs: [
      { question: 'Do I need to install anything?', answer: 'No. It opens in the browser on a laptop or a phone. You can also put it on your phone’s home screen.' },
      { question: 'Can I see it from home?', answer: 'Yes. Sign in on your own phone. A new device asks for a code sent to your email, or your authenticator app.' },
    ],
  },
  {
    slug: 'school-admin',
    name: 'For the school office',
    tone: 'product',
    icon: 'admin',
    modules: ['students', 'documents', 'fees'],
    menuBlurb: 'The clerk’s day: admissions, TC, receipts and lists.',
    title: 'School office software for daily work',
    description:
      'For the school office: read an old register by photo, issue a transfer certificate in minutes, give fee receipts and print ID cards, all from a single record.',
    heroTitle: 'The office day, without writing it all twice',
    heroLead:
      'A parent wants a transfer certificate. Another wants last term’s receipt. The principal wants the list of Class 6. Each is a search and a print, because the record is already there.',
    picture: 'certificate',
    today: [
      'Morning: enquiries to call back, and payments to check in the bank',
      'At the counter: a fee payment and its numbered receipt in one press',
      'A certificate filled from the record, with the next number and a QR code',
      'A new admission that becomes a student record with its class fees',
      'ID cards for a class, several to an A4 sheet',
      'An old register page read from a photo, for you to check',
    ],
    whatsapp: ['Certificates and receipts sent to the family’s phone'],
    notYet: ['Payslips by email or WhatsApp: staff read them in the app today'],
    facts: [
      { title: 'A whole class in one go', detail: 'Issue bonafide certificates for a class as one PDF, a page for each child, in roll order.' },
      { title: 'Nothing is typed from memory', detail: 'The certificate takes the name, dates and class from the record. You type only the reason, the purpose or the remarks.' },
      { title: 'Two people, one record', detail: 'What the accountant takes at the counter, the office and the principal see at once.' },
      { title: 'A guide on each screen', detail: 'Press “Show me how” for the steps, in English and Hindi.' },
    ],
    price: [
      { plan: 'starter', covers: 'Records, fees, receipts and ID cards' },
      { plan: 'growth', covers: 'Certificates, admissions and leave' },
    ],
    next: { label: 'Try the free certificate tools', href: '/free-tools' },
    related: ['/products/school-management', '/features/digital-tc-character-bonafide-pipeline', '/solutions/admissions'],
    faqs: [
      { question: 'I am not good with computers. Will I manage?', answer: 'We train your office free, on the screens you will use. Help is on each page in English and Hindi, and a person answers on WhatsApp.' },
      { question: 'What if I make a mistake?', answer: 'A receipt is reversed, a certificate is withdrawn, a record is corrected. What was there before stays on record with the reason.' },
    ],
  },
  {
    slug: 'teacher',
    name: 'For teachers: TeacherRoot',
    tone: 'product',
    icon: 'teacher',
    modules: ['attendance', 'homework', 'teacher-copilot', 'exams'],
    menuBlurb: 'Attendance, today’s class, homework and copies on a phone.',
    title: 'TeacherRoot: the app for school teachers',
    description:
      'TeacherRoot, the phone app for school teachers: attendance, today’s class, homework, checking copies with AI and covers, with less writing after school hours.',
    heroTitle: 'Your day on one screen, finished before you go home',
    heroLead:
      'TeacherRoot opens on My Day: the class to mark, the lesson to write, the copies to check. Each card opens the right page in one tap, on the phone you already have.',
    picture: 'teacher',
    today: [
      'Attendance: tap only the children who are not there',
      'Today’s class: what you taught, the homework and the message to parents on one page',
      'Check copies: photograph them, look at what the AI was not sure of, approve the rest',
      'Homework copied to every section you teach, with a photo or PDF',
      'Your timetable, your covers, your leave and your payslip',
      'Lesson plans and worksheets drafted by Copilot for you to change',
    ],
    whatsapp: ['Parents’ “needs help” replies arriving in your follow-up list'],
    notYet: ['Workload across teachers, for a fairer timetable'],
    facts: [
      { title: 'It works in a room with no signal', detail: 'Attendance, what you taught and homework checks stay on the phone and go up later.' },
      { title: 'You see your own classes', detail: 'Not another teacher’s, and never a list that compares you.' },
      { title: 'Tomorrow’s topic is already there', detail: 'If your syllabus is filled in, one tap records the next topic as taught.' },
      { title: 'Parents get your words', detail: 'The message is written for you, but nothing goes until you have read it and pressed send.' },
    ],
    price: [{ plan: 'starter', covers: 'TeacherRoot for every teacher, at no extra price' }],
    next: { label: 'Put TeacherRoot on your phone', href: '/teacher-app' },
    related: ['/products/ai-insights', '/features/question-paper-generator', '/products/attendance-safety'],
    faqs: [
      { question: 'Does the principal see a score for me?', answer: 'No. There is no teacher score, no leaderboard and no comparison with another teacher.' },
      { question: 'Will parents get my phone number?', answer: 'No. Messages go from the school’s number, not yours.' },
      { question: 'Can I use it without my school?', answer: 'TeacherRoot needs a school on SchoolingRoot. The free tools for remarks, lesson plans and worksheets work for anyone.' },
    ],
  },
  {
    slug: 'admissions',
    name: 'For admissions',
    tone: 'action',
    icon: 'admissions',
    modules: ['admissions'],
    menuBlurb: 'Every enquiry with an owner, a stage and a next date.',
    title: 'School admission enquiry software',
    description:
      'School admission enquiry software: each family has an owner, a stage and a follow-up date, quiet ones are listed, and Admit makes the student record and fees.',
    heroTitle: 'No family that asked about a place is forgotten',
    heroLead:
      'Each morning the office opens “Follow up today” and knows whom to call. When the family says yes, one press makes the student record in the right class, with its fees.',
    picture: 'admissions',
    today: [
      'Enquiries from a walk-in, a phone call, WhatsApp, your website or a referral',
      'Stages: enquiry, visit booked, visited, form taken, form submitted, admitted',
      '“Follow up today”, the most overdue first',
      '“Gone quiet”: families nobody has contacted for the days you choose',
      'Admit: the student record and the class’s fee structure in one press',
    ],
    notYet: ['An offer letter', 'An enquiry that arrives by itself from WhatsApp'],
    facts: [
      { title: 'Every enquiry has a name on it', detail: 'Someone in the office owns it, with the next date. Hand it to a colleague when you are away.' },
      { title: 'You learn why families left', detail: '“Not joining” asks for the reason, so at the end of the season you know if it was the fee, the distance or a slow call back.' },
      { title: 'Consent before class', detail: 'An admitted child waits in the list until a guardian’s consent is recorded.' },
      { title: 'A family can ask you to forget them', detail: 'Type the phone number of a family that never joined, and their enquiries are deleted.' },
    ],
    price: [{ plan: 'growth', covers: 'Admissions, with certificates and the dashboard' }],
    next: { label: 'Try the free enquiry tracker', href: '/free-tools/school-admission-form-maker' },
    related: ['/solutions/school-admin', '/products/school-management', '/solutions/budget-private-schools'],
    faqs: [
      { question: 'Who can see the enquiries?', answer: 'Only the principal and the school admin. Teachers and the accountant do not.' },
      { question: 'Are parents messaged by themselves?', answer: 'No. A person calls or writes, and notes what happened.' },
    ],
  },
  {
    slug: 'cbse',
    name: 'For CBSE schools',
    tone: 'product',
    icon: 'academics',
    modules: ['exams', 'compliance'],
    menuBlurb: 'CBSE grading, progress card, disclosure and SQAAF evidence.',
    title: 'Software for CBSE schools',
    description:
      'Software for CBSE schools: the CBSE grading preset, the Holistic Progress Card, SQAAF evidence, mandatory public disclosure and a register of teacher training.',
    heroTitle: 'CBSE work that is ready when CBSE asks',
    heroLead:
      'Your grading scheme, the Holistic Progress Card, mandatory public disclosure, SQAAF evidence and teachers’ qualifications sit on the same record your school uses every day, not in a file made the night before.',
    picture: 'report-card',
    today: [
      'A CBSE grading preset copied from the board’s own document, with its link',
      'Report cards, and the Holistic Progress Card with co-scholastic grades',
      'SQAAF: evidence tagged to each standard in the board’s own words',
      'Mandatory public disclosure items, printed from one page',
      'Teacher qualifications and TET, and what is missing for each stage',
      'Name and date of birth checked before APAAR and board registration',
    ],
    notYet: ['A connection to any CBSE portal: you upload there yourself'],
    facts: [
      { title: 'The preset shows its source', detail: 'You can open the official document it was copied from. Change a band and your change is saved as a new version.' },
      { title: 'Evidence as the year goes', detail: 'Add a note, photo or PDF under a standard the day it happens. At year end, the empty ones are easy to see.' },
      { title: 'The progress card needs no retyping', detail: 'Marks, grades, attendance and the teacher’s remark come from the year’s record. The child and the parent add their part.' },
      { title: 'We are not approved by CBSE', detail: 'No software is made official by saying so. We show you the board’s document and the school decides.' },
    ],
    price: [
      { plan: 'starter', covers: 'Exams, grading and progress cards' },
      { plan: 'growth', covers: 'Disclosure, SQAAF and the teacher register' },
    ],
    next: { label: 'Check your student list for registration', href: '/free-tools/student-data-check' },
    related: ['/products/academics', '/products/compliance-security', '/features/report-cards-hpc'],
    faqs: [
      { question: 'Is SchoolingRoot approved by CBSE?', answer: 'No, and we make no such claim. It uses the board’s published documents and shows you where each came from.' },
      { question: 'Does it work for CISCE and state boards?', answer: 'Yes. CISCE has its own preset. For a state board, we add the preset from the board’s circular when your school joins.' },
      { question: 'Is our data sent to the board?', answer: 'No. We send your school’s records to no board and no government portal.' },
    ],
  },
  {
    slug: 'budget-private-schools',
    name: 'For small and growing schools',
    tone: 'achievement',
    icon: 'phone',
    modules: ['attendance', 'fees', 'pulse'],
    menuBlurb: 'A small monthly price, the phones you have, and a small office.',
    title: 'Low-cost software for small schools',
    description:
      'Low-cost software for small private schools: a small price for each student, the first month free, and it runs on the phones your teachers already have.',
    heroTitle: 'Made for a school with one office and many jobs',
    heroLead:
      'You pay a small amount for each student, with no setup fee and the first month free. Teachers use the phones they have, and parents need no new app.',
    picture: 'price',
    today: [
      'Attendance, homework, exams and report cards',
      'Fees with UPI into your own bank account, and numbered receipts',
      'Student records, ID cards and consent',
      'Free setup: we put your registers into the app for you',
      'Free training for the office and the teachers',
    ],
    whatsapp: ['Absence alerts, fee reminders and the day’s lesson on the parent’s phone'],
    notYet: ['A permanent free plan for the whole app: the free tools are free for good'],
    facts: [
      { title: 'The first month is free', detail: 'With everything switched on, counted from the day your school is set up.' },
      { title: 'Nothing to buy', detail: 'No server, no machine and no new phones. A teacher needs only a phone with a browser.' },
      { title: 'Built for a weak signal', detail: 'Attendance and homework checks are kept on the phone and sent when the internet is back.' },
      { title: 'Start with two classes', detail: 'Try it with a few classes first. Nothing goes to a parent until you are ready.' },
      { title: 'Leave when you like', detail: 'There is no lock-in, and your main records download as CSV files.' },
    ],
    price: [{ plan: 'starter', covers: 'Everything a small school needs each day' }],
    next: { label: 'Use the free tools, no login', href: '/free-tools' },
    related: ['/products/fees-billing', '/solutions/teacher', '/solutions/school-admin'],
    faqs: [
      { question: 'What will our school pay?', answer: 'The price is for each enrolled student each month, and it is on the pricing page with a calculator. Paying yearly gives you two months free. Meta’s charge for WhatsApp messages is separate.' },
      { question: 'Do messages come in Hindi?', answer: 'The day’s message is written in English and Hindi. Hindi goes to parents once its wording is approved on WhatsApp. The school app has a Hindi switch too.' },
      { question: 'We have no computer person. Is that a problem?', answer: 'No. We set it up with you, train your staff free, and answer on WhatsApp.' },
    ],
  },
  {
    slug: 'multi-school',
    name: 'For school groups',
    tone: 'trust',
    icon: 'school',
    modules: ['students', 'reports'],
    menuBlurb: 'One sign-in, each school kept apart.',
    title: 'Software for a group of schools',
    description:
      'For a trust or group with several schools: one sign-in to move between the schools you belong to, each with its own records, settings, fees and staff access.',
    heroTitle: 'One sign-in for the schools you run',
    heroLead:
      'Choose a school and you are in it, with its own students, fees and staff. Switch to the next without signing out. No school’s data is ever mixed with another’s.',
    picture: 'schools',
    today: [
      'One person belonging to several schools, with a role in each',
      'Switching schools without signing out',
      'Each school’s own settings, grading scheme, fee structures and quiet hours',
      'A price agreed for the group and written into the agreement',
    ],
    notYet: ['One page that compares the schools of a group side by side', 'One report across schools: today you run it in each school'],
    facts: [
      { title: 'Kept apart in the database', detail: 'A person who works in one school cannot open another’s records, even by changing the address.' },
      { title: 'Start with one campus', detail: 'Each school is set up by itself, so the others can wait and watch.' },
      { title: 'The same report in each school', detail: 'Reports and CSV files have the same columns in every school, so your accounts team can put them side by side.' },
    ],
    price: [{ plan: 'growth', covers: 'The usual choice for a group, at a price we agree with you' }],
    related: ['/solutions/principal', '/products/reports-analytics', '/security/data-ownership'],
    faqs: [
      { question: 'Can we see all our schools on one dashboard?', answer: 'Not yet. You open each school’s dashboard in turn. Tell us what you want to compare and we will show you what the CSV files can do today.' },
      { question: 'Do we get a group price?', answer: 'Yes. Larger schools and groups can agree a price, extra modules or a discount with us.' },
    ],
  },
];

export const productsIn = (group: NonNullable<CatalogPage['group']>) => products.filter((p) => p.group === group);

export function findProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function findSolution(slug: string) {
  return solutions.find((s) => s.slug === slug);
}

// The feature page with a layout of its own under /features (the rest are drawn from src/content/features).
export const featurePages: { href: string; name: string; blurb: string; tone: Tone; icon: IconName; module: ModuleId }[] = [
  { href: '/features/connect-ai-assistant', name: 'Connect an AI assistant', blurb: 'Ask your school in plain words', tone: 'intelligence', icon: 'link', module: 'automation' },
];
