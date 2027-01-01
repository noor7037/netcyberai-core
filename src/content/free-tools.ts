import type { IconName } from '@/components/visual/Icons';
import type { Tone } from '@/lib/semantic';
import { documentTools } from './free-tools/documents';

// Free tools on the public website (Decision Log C78). Each one settles a decision or produces a document a school
// office repeats every term, runs entirely in the visitor's browser, and ends in something printable or shareable.
// Nothing typed or uploaded is sent to SchoolingRoot. Tools that did the same job are one tool now; every old address
// redirects to the tool that does its work (REMOVED_TOOL_REDIRECTS, next.config.js).

export type FreeToolKind = 'decision' | 'certificate' | 'data' | 'compliance' | 'office' | 'teaching';

// The order the groups appear in in the menu.
export const KIND_ORDER: FreeToolKind[] = ['decision', 'certificate', 'data', 'compliance', 'office', 'teaching'];

// The office's own way of looking for a tool: by the job in hand.
export type ToolGroup = 'documents' | 'exams' | 'fees' | 'students' | 'staff';
export const TOOL_GROUPS: { id: ToolGroup; title: string; blurb: string }[] = [
  { id: 'documents', title: 'Certificates and documents', blurb: 'What a family asks for at the office window.' },
  { id: 'exams', title: 'Exams and marks', blurb: 'From the mark sheet to the report card.' },
  { id: 'fees', title: 'Fees and money', blurb: 'The fee page, the receipt and the follow-up in between.' },
  { id: 'students', title: 'Students and admissions', blurb: 'Seats, forms, attendance and clean records.' },
  { id: 'staff', title: 'Staff and timetable', blurb: 'Who teaches when, and what it costs.' },
];

export interface FreeTool {
  slug: string;
  kind: FreeToolKind;
  group: ToolGroup;
  // A page of its own that is one choice inside another tool, and is listed there.
  partOf?: string;
  // How much there is to fill before the result is the visitor's own.
  needs: string;
  related: [string, string];
  name: string;
  menuBlurb: string;
  icon: IconName;
  tone: Tone;
  title: string;
  description: string;
  heroLead: string;
  problem: string;
  steps: { name: string; text: string }[];
  faqs: { question: string; answer: string }[];
  // Target search phrases chosen for each page. Search volumes were not
  // measured (no keyword-volume data source is connected); see C78.
  keywords: string[];
  blogSlug?: string;
  product: { text: string; href: string; cta: string };
}

export const FREE_TOOLS_UPDATED = '1 January 2027';
export const FREE_TOOLS_UPDATED_ISO = '2027-01-01';

export const TRIAL_CTA = {
  text: 'SchoolingRoot can automate all these types of requests. Book your free 1-month trial session instantly to streamline your workflows.',
  href: '/book-demo',
  button: 'Book your free trial session',
};

export const KIND_LABELS: Record<FreeToolKind, { title: string; blurb: string }> = {
  decision: { title: 'Planning and decision tools', blurb: 'Fees, attendance, seats, timetables, marks and budgets.' },
  certificate: { title: 'Certificates, cards and receipts', blurb: 'Print-ready A4 documents with your logo. Nothing is uploaded.' },
  data: { title: 'Student data checks', blurb: 'Find the errors in a student list before they reach an import, UDISE+ or APAAR.' },
  compliance: { title: 'Compliance and claims', blurb: 'RTE reimbursement claims and the teacher qualification register.' },
  office: { title: 'Fees and admissions', blurb: 'The fee page, kind reminders, promises to pay and the admission form.' },
  teaching: { title: 'Teacher help', blurb: 'Report card remarks, lesson plans, worksheets and percentages.' },
};

// What schools open most often in a year, first on the page.
export const POPULAR_TOOLS = [
  'transfer-certificate-generator',
  'fee-receipt-generator',
  'report-card-generator',
  'bonafide-certificate-generator',
  'student-id-card-maker',
  'fee-reminder-message',
] as const;

const planningTools: FreeTool[] = [
  {
    slug: 'school-fee-planner',
    kind: 'decision',
    group: 'fees',
    needs: '4 boxes',
    related: ['school-fee-structure-maker', 'fee-leakage-calculator'],
    name: 'School fee planner',
    menuBlurb: 'Instalments, discounts and a collection forecast.',
    icon: 'fees',
    tone: 'action',
    title: 'School fee instalment planner and forecast',
    description:
      'Plan monthly, quarterly or term-wise fee instalments with sibling discounts, scholarships and late fees, and forecast collection and shortfall for the year.',
    heroLead:
      'Set the annual fee, the instalment plan, the down payment and your discounts, and see the full instalment schedule with due dates. Add how many families usually pay on time and the planner forecasts the year’s collection and the shortfall, with a printable schedule and a parent link.',
    problem:
      'Every session the office rebuilds the same fee schedule by hand, works out sibling and scholarship amounts separately, and only discovers the shortfall in the last quarter when it is too late to act.',
    steps: [
      { name: 'Type four things', text: 'The annual fee, the number of students, how often parents pay, and how many usually pay on time.' },
      { name: 'Add discounts if you give them', text: 'How many students get a sibling discount or a concession, and how much. They wait under More details.' },
      { name: 'Read the shortfall', text: 'The year’s collection, what comes in late, and what never comes unless someone follows up.' },
      { name: 'Give parents their part', text: 'Switch to “For parents” for a card with only the fee, the instalments and the due dates.' },
    ],
    faqs: [
      { question: 'How is the instalment amount worked out?', answer: 'The annual fee, after any discount, minus the down payment, divided by the number of instalments in whole rupees. The last instalment absorbs the rounding so the schedule adds up exactly.' },
      { question: 'What is the projected shortfall?', answer: 'The net fee billable after discounts, minus the down payments and the instalments you expect to be paid on time or late within the year.' },
      { question: 'Can a student get both a sibling discount and a scholarship?', answer: 'Not in this planner. The two groups are kept separate so each student gets one discount. If your policy stacks them, enter the combined discount as a concession.' },
      { question: 'What does the parent link show?', answer: 'Only the annual fee, the instalments, the due dates and the late fee. Your student numbers, discounts and collection forecast are never in the link, and no family’s details are asked for.' },
    ],
    keywords: ['school fee structure calculator', 'fee instalment plan for school', 'school fee collection forecast', 'sibling discount school fees'],
    blogSlug: 'school-fee-instalment-plan-and-collection-forecast',
    product: { text: 'In SchoolingRoot the fee plan becomes each family’s schedule, reminders go to one family at a time on WhatsApp, and collection is tracked against the forecast every week.', href: '/products/fees-billing', cta: 'See Fees & Billing' },
  },
  {
    slug: 'fee-leakage-calculator',
    kind: 'decision',
    group: 'fees',
    needs: '5 boxes',
    related: ['fee-reminder-message', 'fee-promise-tracker'],
    name: 'Fee leakage calculator',
    menuBlurb: 'Where fee money leaks and how much you can recover.',
    icon: 'alert',
    tone: 'action',
    title: 'Fee leakage and recovery calculator',
    description:
      'Estimate yearly fee leakage from overdue fees, failed online payments and unreceipted cash, what timely reminders can recover, and a monthly recovery target.',
    heroLead:
      'Enter students, the average fee and your honest estimates of overdue fees, failed online payments and cash taken without a receipt. The calculator shows the yearly leakage, where it comes from, what reminders and retry links can recover under three scenarios, a monthly recovery target and a practical action checklist.',
    problem:
      'Most schools know fees are slipping but not how much, or from where, so recovery becomes a year-end scramble rather than a weekly habit.',
    steps: [
      { name: 'Enter the basics', text: 'Students enrolled and the average annual fee.' },
      { name: 'Estimate the leaks', text: 'Overdue share, online share, failed payments and unreceipted cash.' },
      { name: 'Set a recovery scenario', text: 'How much overdue fee timely reminders recover, how many failed payments a retry link recovers, and over how many months.' },
      { name: 'Act on the checklist', text: 'Print the report and work through the actions with the accounts team.' },
    ],
    faqs: [
      { question: 'Is unreceipted cash really leakage?', answer: 'Yes. Cash without a numbered receipt cannot be matched to a family or a bank deposit. Receipting every payment the same day closes the leak.' },
      { question: 'Where do the recovery rates come from?', answer: 'From you. They are your estimates, and the three scenarios show how much the answer depends on them.' },
      { question: 'Which leak should a school close first?', answer: 'The biggest line on the report, unless it is cash without receipts. Close that one first whatever its size, because nobody can measure what was never written down.' },
      { question: 'Are concessions and RTE seats counted as leakage?', answer: 'No. A concession you agreed to is not a leak. Leave those students out of the count, or lower the average fee to what you really expect.' },
    ],
    keywords: ['school fee collection problems', 'fee recovery strategy for schools', 'how to reduce fee defaulters', 'fee leakage in schools'],
    blogSlug: 'automate-school-fee-reminders-whatsapp-upi-india',
    product: { text: 'SchoolingRoot is built so each family gets its own reminder and payment link on WhatsApp, receipts follow the payment, and the overdue list updates itself. Ask us which parts are live for your school today.', href: '/features/whatsapp-fee-recovery-upi', cta: 'See WhatsApp fee recovery' },
  },
  {
    slug: 'fee-promise-tracker',
    kind: 'office',
    group: 'fees',
    needs: '1 line a family',
    related: ['fee-reminder-message', 'fee-leakage-calculator'],
    name: 'Fee promise tracker',
    menuBlurb: 'Promises to pay, kept and broken, and hardship cases.',
    icon: 'fees',
    tone: 'alert',
    title: 'Fee follow-up register and promise tracker',
    description:
      'Record each family’s promise to pay overdue fees, see the promises due today and the broken ones, keep hardship requests with a named person and print the list.',
    heroLead:
      'Note each family that owes fees, the amount, the date they promised to pay and who is following up. The tracker shows promises due today, kept and broken, and the amount promised against the amount received, and keeps families who ask for help apart with a named staff member, never a reminder.',
    problem:
      'Promises made at the fee counter live in someone’s memory or on loose paper, so nobody follows up on the day, and families in genuine difficulty get the same reminders as everyone else.',
    steps: [
      { name: 'Add each promise', text: 'The student, class, amount due, the amount and date promised, and who is following up.' },
      { name: 'Work today’s list', text: 'Promises due today and broken ones come first. Record a payment, a new date or a request for help.' },
      { name: 'Handle hardship with care', text: 'Mark a family as needing help and name the person who will speak to them. They are kept off every reminder list.' },
      { name: 'Print the follow-up list', text: 'Download the list as a PDF or CSV with your school’s details, for the fee desk or the principal.' },
    ],
    faqs: [
      { question: 'When is a promise kept or broken?', answer: 'Kept when the amount promised is recorded as paid by the promised date. Broken when the date passes without it. A part payment shows as partly kept, with the balance still due.' },
      { question: 'How are hardship cases handled?', answer: 'They are kept apart, with a named staff member, and never appear in the reminder list. A person decides on extra time, instalments or a concession, as your school’s policy allows.' },
      { question: 'Does the tracker send messages to parents?', answer: 'No. It opens WhatsApp on your own phone with a short, polite message you can edit before sending, and never for a family marked as needing help.' },
      { question: 'Can two people work on the same follow-up list?', answer: 'One at a time. The list stays in this tab, or on this computer if you tick Keep on this device. To hand it over, save it as a CSV and let the other person open that file.' },
    ],
    keywords: ['school fee follow up register', 'fee defaulter list format', 'promise to pay tracker', 'school fee recovery follow up'],
    blogSlug: 'automate-school-fee-reminders-whatsapp-upi-india',
    product: { text: 'In SchoolingRoot a promise to pay is matched to the payment when it reaches the school’s bank, reminders go one family at a time, and hardship requests go to a named person.', href: '/features/whatsapp-fee-recovery-upi', cta: 'See WhatsApp fee recovery' },
  },
  {
    slug: 'student-data-check',
    kind: 'data',
    group: 'students',
    needs: 'Your class list, pasted',
    related: ['student-id-card-maker', 'school-admission-form-maker'],
    name: 'Student data check',
    menuBlurb: 'Errors in a student list, and Aadhaar mismatches.',
    icon: 'search',
    tone: 'success',
    title: 'UDISE+ and APAAR student data checker',
    description:
      'Paste your student list and find missing details, repeated admission numbers, wrong dates and the name mismatches that stop APAAR IDs, with letters to parents.',
    heroLead:
      'Paste your student list from Excel, or open the file. The check finds missing names, impossible dates, repeated admission numbers and wrong phone numbers, row by row. If the list also has the details as printed on Aadhaar, it lists every mismatch that can stop an APAAR ID and prints a correction letter for each family.',
    problem:
      'One wrong date or a spelling that differs from Aadhaar leaves a child without an APAAR ID, and one repeated admission number stops a whole import, usually in the last week before the deadline.',
    steps: [
      { name: 'Paste the list', text: 'With its heading row. Common headings in English and Hindi are understood, in any order, so there is no template to fill first.' },
      { name: 'Fix the red rows first', text: 'Each row says what is wrong with it: a missing name, a date that cannot be right, a number used twice.' },
      { name: 'Read the Aadhaar differences', text: 'Only when your list has both versions. Spacing, a likely spelling slip, names in another order and a real difference are told apart.' },
      { name: 'Print the letters, then save a clean file', text: 'A letter for each family to sign, a list to fix for the office, and a file ready to import once every row is right.' },
    ],
    faqs: [
      { question: 'Why do mismatches stop APAAR IDs?', answer: 'APAAR ID creation checks the name, date of birth and gender in the school’s UDISE+ record against Aadhaar. When they differ, the ID is not created until one of the two records is corrected.' },
      { question: 'Which record should be corrected?', answer: 'The one that is wrong. A school record error is corrected in UDISE+, which may need approval from the block or district office. An Aadhaar error is corrected by the family with UIDAI.' },
      { question: 'Should my list have Aadhaar numbers in it?', answer: 'No. The check needs only the name, date of birth and gender as printed on the card. If a column of Aadhaar numbers is found it is ignored and you are told to remove it.' },
      { question: 'Can it read my Excel file as it is?', answer: 'Usually. It reads .xlsx and .csv files and understands headings such as Student Name, DOB or Adm No. A very old .xls file needs to be saved again as .xlsx first.' },
      { question: 'What does the parent letter say?', answer: 'It names the student and class, shows the school’s and Aadhaar’s versions side by side, and asks the family to confirm the right one and bring proof. You print or share each letter yourself.' },
    ],
    keywords: ['apaar id name mismatch', 'udise plus student data correction', 'aadhaar name mismatch in school records', 'student data checker'],
    blogSlug: 'udise-plus-data-export-made-simple',
    product: { text: 'SchoolingRoot is built to check each student record as it is entered, list mismatches for the office with an owner, and ask families on WhatsApp to confirm corrections. Ask us which parts are live for your school today.', href: '/products/school-management', cta: 'See School Management' },
  },
  {
    slug: 'attendance-recovery-planner',
    kind: 'decision',
    group: 'students',
    needs: '4 boxes',
    related: ['report-card-generator', 'student-data-check'],
    name: 'Attendance recovery planner',
    menuBlurb: 'Days needed to reach the target, and what can still be missed.',
    icon: 'attendance',
    tone: 'product',
    title: 'Attendance calculator for exam eligibility',
    description:
      'Find how many of the remaining school days a student must attend to reach your attendance target, how many can still be missed, and when to warn about exams.',
    heroLead:
      'Enter the days present and absent so far, the working days left and your school’s target. The planner shows how many of the remaining days must be attended, the most that can still be missed, the best possible final attendance, and an early warning when exam eligibility is at risk.',
    problem:
      'Families usually learn a child is short of attendance when the admit card is held back. By then no amount of attendance can fix it, and the school has to handle an avoidable dispute.',
    steps: [
      { name: 'Enter attendance so far', text: 'Days present and days absent from the register.' },
      { name: 'Enter the days left', text: 'Working days remaining before attendance is checked for exams.' },
      { name: 'Set the rule', text: 'Your board’s or school’s target. It is not fixed at one number.' },
      { name: 'Check the what-if table', text: 'See the final attendance if the student misses 0, 2, 5 or 10 more days, then print the plan for the family.' },
    ],
    faqs: [
      { question: 'How are the days needed calculated?', answer: 'The planner finds the smallest number of remaining days that brings present days to the target share of all working days in the term, using exact whole-number arithmetic.' },
      { question: 'What if the target cannot be reached?', answer: 'It says so plainly and shows the best possible final attendance, so the family can speak to the school about medical certificates or any condonation rule the board allows.' },
      { question: 'Is 75 the rule for every board?', answer: 'Many boards use 75, but rules and exemptions differ and change. Enter the rule your board and school apply today.' },
      { question: 'Can I use it for a whole class?', answer: 'It plans one student at a time. SchoolingRoot tracks every student against the target automatically and flags those drifting towards it.' },
    ],
    keywords: ['attendance percentage calculator', '75 attendance calculator for students', 'how many days to attend to reach attendance', 'exam eligibility attendance'],
    blogSlug: 'attendance-recovery-plan-for-exam-eligibility',
    product: { text: 'In SchoolingRoot attendance is marked once by the class teacher, and students drifting towards the target line show up for the principal early, with an owner assigned.', href: '/products/attendance-safety', cta: 'See Attendance & Safety' },
  },
  {
    slug: 'school-capacity-planner',
    kind: 'decision',
    group: 'students',
    needs: '3 boxes and your classes',
    related: ['school-admission-form-maker', 'timetable-clash-checker'],
    name: 'Seats and sections planner',
    menuBlurb: 'Safe seats, sections, teachers and admission targets.',
    icon: 'school',
    tone: 'trust',
    title: 'Classroom capacity and section calculator',
    description:
      'Work out safe seats from your classrooms, the sections and teachers each class needs, how many admissions to aim for, and what the new seats bring in fees.',
    heroLead:
      'Enter how many classrooms you have, their size and the students in each class. The planner shows the safe seats in a room, the sections and teachers you need, and the seats left to fill. Add your enquiries and it tells you how many admissions to expect, and what those seats bring in.',
    problem:
      'Admissions are often promised before anyone checks whether there is a room and a teacher for another section. Overcrowded classrooms then become an inspection finding and a parent complaint.',
    steps: [
      { name: 'Measure one ordinary classroom', text: 'Multiply its length by its width, in feet or metres, and say how many rooms like it you use.' },
      { name: 'Add the students in each class', text: 'Those with you now and the new ones you expect. Paste the two columns from Excel if you have them.' },
      { name: 'Add the admission season, if it is on', text: 'Enquiries so far, how many in a hundred usually join, and the fees. They wait under More details.' },
      { name: 'Read the warnings before you promise a seat', text: 'Rooms short, classes too full and any figure below the norms shown beside it.' },
    ],
    faqs: [
      { question: 'What are the CBSE reference norms shown?', answer: 'The CBSE Affiliation Bye-Laws 2018 describe classrooms of at least 8 m by 6 m (about 500 sq ft), an optimum of 40 students per section and 1 sq m of floor area per student. They are shown for reference, not as legal advice.' },
      { question: 'Why are my seats per room lower than the section size?', answer: 'Because the room’s usable area, divided by the area per student, allows fewer students than the section limit. The smaller of the two decides.' },
      { question: 'How are teachers required worked out?', answer: 'Sections multiplied by weekly periods per section, divided by the periods one teacher takes a week, rounded up. Subject specialists can raise the real number.' },
      { question: 'How does it work out the admissions to expect?', answer: 'Enquiries multiplied by the share that usually join, from your own register last year. It is never more than the seats you have.' },
      { question: 'Does it replace a building or fire safety check?', answer: 'No. State and local building rules decide what is allowed. Use this to plan and to spot problems early.' },
    ],
    keywords: ['school classroom capacity calculator', 'cbse classroom size norms', 'how many sections does my school need', 'admission target for school'],
    blogSlug: 'school-capacity-and-section-planning',
    product: { text: 'SchoolingRoot keeps classes, sections and enrollment in one record, so the admissions team sees seats left per class before confirming a family.', href: '/solutions/admissions', cta: 'See Admissions' },
  },
  {
    slug: 'rte-claim-sheet-builder',
    kind: 'compliance',
    group: 'students',
    needs: '2 boxes and the children',
    related: ['student-data-check', 'fee-receipt-generator'],
    name: 'RTE claim sheet maker',
    menuBlurb: 'Claim per child, a document checklist and unpaid dues.',
    icon: 'compliance',
    tone: 'trust',
    title: 'RTE reimbursement claim format and sheet',
    description:
      'Build an RTE section 12(1)(c) reimbursement claim per child at the lower of the state rate and your fee, check each child’s documents, and track unpaid dues.',
    heroLead:
      'List the children admitted under RTE section 12(1)(c), the state’s per-child rate for the year and the fee your school charges. The builder claims the lower of the two for each child, as section 12(2) of the Act sets, checks every child’s documents, and shows how long each year’s claim has stayed unpaid.',
    problem:
      'RTE reimbursement claims are rebuilt from registers every year, one missing document holds up the whole claim, and dues from earlier years are forgotten once the new session starts.',
    steps: [
      { name: 'Enter the year’s rates', text: 'The state’s per-child rate from your state’s notification for the year, and the fee your school charges, by class if it differs.' },
      { name: 'Add the children', text: 'Type each child or open a CSV with the name, class and admission date. Download the template to start.' },
      { name: 'Tick the documents', text: 'Mark each document you hold for every child. Rename or add items to match your state’s portal.' },
      { name: 'Record claims and payments', text: 'For each year, the date the claim was filed and what has been received, so the oldest dues show first.' },
      { name: 'Print the claim sheet', text: 'Download the claim sheet and the missing-document list as a PDF or CSV, with your school’s details at the top.' },
    ],
    faqs: [
      { question: 'How is the amount per child worked out?', answer: 'Section 12(2) of the RTE Act reimburses the lower of the state’s per-child expenditure and the amount the school actually charges. The builder applies that rule to the two figures you enter for each child.' },
      { question: 'Where do I find the state rate?', answer: 'In your state’s RTE reimbursement notification for the year, or from the block or district education office. Rates differ by state and change each year, so the builder never fills one in for you.' },
      { question: 'Does it file the claim on the state portal?', answer: 'No. It prepares the figures, the document checklist and a printable claim sheet. Filing is done on your state’s RTE portal or with the education office.' },
      { question: 'What does the ageing show?', answer: 'For each academic year, the amount claimed, the amount received, what is still due and the days since the claim was filed, so the oldest dues are followed up first.' },
      { question: 'Is any child’s data stored?', answer: 'No. The children’s details stay in this browser tab only. Save the list as a CSV file on your computer to continue later. The rates and document list you set are remembered in this browser.' },
    ],
    keywords: ['rte reimbursement claim format', 'rte 12(1)(c) reimbursement calculation', 'rte fee reimbursement for private schools', 'rte claim documents checklist'],
    product: { text: 'SchoolingRoot is built to keep each RTE child’s documents on the student record, fill the claim from enrolment and fee records, and track every unpaid claim by age. Ask us which parts are live for your school today.', href: '/products/fees-billing', cta: 'See Fees & Billing' },
  },
  {
    slug: 'exam-marks-analyzer',
    kind: 'decision',
    group: 'exams',
    needs: 'Your mark sheet, pasted',
    related: ['report-card-generator', 'report-card-remarks-builder'],
    name: 'Exam marks analyser',
    menuBlurb: 'Averages, grades, pass or fail and at-risk students.',
    icon: 'exams',
    tone: 'alert',
    title: 'Class result analysis format and tool',
    description:
      'Enter or import a class’s marks to get subject averages, percentages, grades on your own scale, pass or fail, missing marks, improvement and at-risk students.',
    heroLead:
      'Type marks into the grid or import a CSV, set maximum and pass marks for each subject, and choose your grade scale. The analyzer gives each student’s total, percentage, grade and result, the class distribution, subject averages, missing marks, improvement since the last exam and a list of students who need support first.',
    problem:
      'Result day means hours of spreadsheet formulas, and the students who most need help are found by memory rather than by the numbers.',
    steps: [
      { name: 'Paste the mark sheet', text: 'Straight from Excel: one row for each student, one column for each subject. Write AB for absent.' },
      { name: 'Set the maximum and pass marks', text: 'Once for each subject. A scale of eight grades is filled in and you can change it.' },
      { name: 'Start with the names at the bottom', text: 'The students who need support come first in the list, with the reason beside each.' },
      { name: 'Take the page to the staff meeting', text: 'Print the class report, or save it as a sheet for next term’s comparison.' },
    ],
    faqs: [
      { question: 'Which grade scale does it use?', answer: 'The one you enter. A common eight-band scale is filled in to start; change it to match your board or school.' },
      { question: 'How are absent or missing marks treated?', answer: 'They make the result incomplete, never zero, and are counted separately so you can chase them before results go out.' },
      { question: 'Who is marked at risk?', answer: 'Students below your at-risk percentage, below the pass mark in any subject, or down ten or more points since the previous exam.' },
      { question: 'Can I compare two exams?', answer: 'Yes. Add a Previous % column with each student’s last result, and the report shows who rose, who fell and by how much.' },
    ],
    keywords: ['marks analysis excel for teachers', 'result analysis of class', 'grade calculator cbse', 'exam result analysis format'],
    blogSlug: 'exam-result-analysis-for-teachers',
    product: { text: 'In SchoolingRoot marks are entered once, report cards and parent updates come from the same record, and at-risk students reach the class teacher’s list automatically.', href: '/products/academics', cta: 'See Academics' },
  },
  {
    slug: 'report-card-remarks-builder',
    kind: 'teaching',
    group: 'exams',
    needs: '4 boxes a child',
    related: ['report-card-generator', 'achievement-certificate-generator'],
    name: 'Report card remarks maker',
    menuBlurb: 'Specific, kind remarks drafted for the teacher to edit.',
    icon: 'academics',
    tone: 'achievement',
    title: 'Report card remarks for students',
    description:
      'Draft specific, kind report card remarks for a whole class from marks, attendance and one strength and one next step per child, then edit each before you print.',
    heroLead:
      'Add each student’s overall percentage, attendance, one strength and one thing to work on. The builder drafts a specific, encouraging remark for every child from a bank of teacher-written phrases, varies the wording across the class, and leaves every draft for you to edit before you copy or print it.',
    problem:
      'Writing forty different remarks at the end of term takes teachers whole evenings, and tired remarks turn vague or repeated, which parents notice.',
    steps: [
      { name: 'Add the class', text: 'Each student’s name, overall percentage and attendance, typed or opened from a CSV.' },
      { name: 'Pick a strength and a next step', text: 'Choose one of each per child from the lists, such as neat work or reading aloud, or type your own.' },
      { name: 'Edit the drafts', text: 'Every remark is a draft. Change any word, or draft one again for different wording.' },
      { name: 'Copy or print', text: 'Copy the remarks into your report cards, download a CSV, or print the class list with your school’s details.' },
    ],
    faqs: [
      { question: 'Is this written by AI?', answer: 'No. Remarks are built from a fixed bank of phrases written for teachers, chosen by the student’s marks, attendance and the strength and next step you pick. The same inputs always give the same choices.' },
      { question: 'Will two students get the same remark?', answer: 'The builder varies the opening and the phrasing across the class, so remarks do not repeat word for word. Read each one and edit it so it sounds like you.' },
      { question: 'Does it label children?', answer: 'No. Phrases describe effort, habits and the next step, never fixed labels such as weak or slow. Low marks lead to a specific, encouraging next step.' },
      { question: 'Is student data saved?', answer: 'No. The class stays in this tab and is cleared when you close it. Download a CSV to keep your remarks on your own computer.' },
    ],
    keywords: ['report card remarks for students', 'teacher remarks for report card', 'positive remarks for students', 'progress report comments for teachers'],
    product: { text: 'SchoolingRoot is built to draft remarks from the marks and attendance already in the system, for the teacher to edit and approve. Ask us which parts are live for your school today.', href: '/solutions/teacher', cta: 'See SchoolingRoot for teachers' },
  },
  {
    slug: 'lesson-plan-worksheet-maker',
    kind: 'teaching',
    group: 'exams',
    needs: '1 topic and its questions',
    related: ['exam-marks-analyzer', 'timetable-clash-checker'],
    name: 'Lesson plan and worksheet maker',
    menuBlurb: 'A timed lesson plan and a printable worksheet, together.',
    icon: 'homework',
    tone: 'intelligence',
    title: 'Lesson plan format and worksheet maker',
    description:
      'Lay out a timed lesson plan with objectives, activities and checks for understanding and turn your questions into a printable worksheet with your school header.',
    heroLead:
      'Enter the class, subject, topic, period length and what students should learn. The maker splits the period into warm-up, teaching, practice and review with timings, adds your activities and questions, and prints the plan and a matching worksheet with your school’s name, lines for the student’s name and an answer key.',
    problem:
      'Lesson plans are rewritten into registers to satisfy inspections, and worksheets are typed from scratch every week, time that should go into teaching.',
    steps: [
      { name: 'Describe the lesson', text: 'Class, subject, topic, period length and two or three learning objectives.' },
      { name: 'Set the timings', text: 'Adjust how the period is split between warm-up, teaching, practice and review. The minutes always add up to the period.' },
      { name: 'Add the questions', text: 'Short answer, fill in the blank, multiple choice or true or false, each with its answer for the key.' },
      { name: 'Print both', text: 'Print or download the lesson plan and the worksheet, with the answer key on a separate page.' },
    ],
    faqs: [
      { question: 'Does it write the lesson for me?', answer: 'No. It lays out what you type into a clear, timed plan and a clean worksheet. Drafting plans and worksheets from your syllabus is what SchoolingRoot’s teacher tools are built for.' },
      { question: 'Which question types can I use?', answer: 'Short answer, fill in the blank, multiple choice with up to four options, and true or false. Each question carries its answer for the key.' },
      { question: 'Is the answer key printed with the worksheet?', answer: 'It prints on its own page after the worksheet, so you can hand out the questions and keep the answers.' },
      { question: 'Can I open last week’s lesson plan again?', answer: 'Yes, if you chose to keep it. A lesson plan holds no student’s details, so it can stay in this browser until you need it.' },
    ],
    keywords: ['lesson plan format for teachers', 'worksheet maker for school', 'daily lesson plan template', 'printable worksheet generator'],
    product: { text: 'SchoolingRoot is built to lay lesson plans out across the term against your syllabus and draft worksheets for the teacher to review. Ask us which parts are live for your school today.', href: '/solutions/teacher', cta: 'See SchoolingRoot for teachers' },
  },
  {
    slug: 'timetable-clash-checker',
    kind: 'decision',
    group: 'staff',
    needs: '1 list, pasted',
    related: ['school-capacity-planner', 'teacher-qualification-register'],
    name: 'Timetable and substitute checker',
    menuBlurb: 'Clashes, free periods, workload and substitutes.',
    icon: 'academics',
    tone: 'intelligence',
    title: 'Timetable clash and teacher workload check',
    description:
      'Paste your school timetable to find teacher clashes and double-booked classes, see each teacher’s workload and free periods, and get substitutes for today.',
    heroLead:
      'Paste the week’s timetable from Excel, or type a few rows. The checker lists every clash, every class booked twice and every teacher over your limit, and shows who is free in each period. Name the teachers absent today and it suggests who should take each class, sharing the extra work fairly.',
    problem:
      'A timetable built in a spreadsheet hides clashes until the first week of term, and on the morning two teachers are absent nobody can see quickly who is free and who covered yesterday.',
    steps: [
      { name: 'Paste the timetable', text: 'The grid as you have it, with periods across the top, or a plain list of day, period, class, subject and teacher.' },
      { name: 'Name who is absent today', text: 'One teacher or several. Each of their periods gets a name beside it, same subject first, then the lightest day.' },
      { name: 'Set a fair limit', text: 'The most periods and hours a week, with duties such as buses or exams, under More details.' },
      { name: 'Fix what is listed first', text: 'Clashes, then double bookings, then overload. Print the substitution list for the staff room.' },
    ],
    faqs: [
      { question: 'What counts as a clash?', answer: 'The same teacher in two different classes in the same period, or one class with two lessons in the same period. Teaching while marked unavailable is listed separately.' },
      { question: 'How are substitutes chosen?', answer: 'Only teachers with no class and no unavailability in that period. Teachers of the same subject come first, then whoever has the lightest day.' },
      { question: 'How many periods a week is fair for a teacher?', answer: 'Set the limit your school or board uses; the tool does not assume one. Count duties, correction and meetings too, because two teachers with equal periods can have very different weeks.' },
      { question: 'Can I share the timetable without teachers’ names?', answer: 'Yes. The share link replaces every teacher’s name with a stand-in such as Teacher 2, so clashes still show but names never leave your device.' },
      { question: 'Does it build the timetable for me?', answer: 'No. It checks a timetable you have made. The timetable in-charge keeps the final say.' },
    ],
    keywords: ['school timetable clash checker', 'teacher workload calculator', 'substitute teacher arrangement', 'school timetable in excel checker'],
    blogSlug: 'timetable-clashes-and-substitution',
    product: { text: 'SchoolingRoot keeps teachers, classes and subjects in one place, so the principal sees the day’s substitutions from the attendance of staff, not a phone round.', href: '/solutions/principal', cta: 'See the principal’s view' },
  },
  {
    slug: 'school-operations-cost-calculator',
    kind: 'decision',
    group: 'staff',
    needs: '5 boxes',
    related: ['salary-slip-generator', 'school-fee-planner'],
    name: 'School budget and salary calculator',
    menuBlurb: 'Running cost, staff pay, break-even fee and surplus.',
    icon: 'operations',
    tone: 'achievement',
    title: 'School budget and staff salary calculator',
    description:
      'Add up school running costs and staff salaries to get the yearly budget, the cost per student, the break-even fee and what a salary raise would do to it.',
    heroLead:
      'Enter the students, the average fee, the monthly salaries, the rent and the bills. The calculator gives the year’s budget, the cost of each student, the fee that only just covers it, and the surplus or deficit. Open the staff table to work from real posts and see what a raise would cost.',
    problem:
      'Fee decisions are made against last year’s fee rather than this year’s cost per student, so a school can run a deficit for months without seeing it.',
    steps: [
      { name: 'Type five figures', text: 'Students, average yearly fee, monthly salaries, rent and bills. That is enough for a first answer.' },
      { name: 'Open the staff table for a better one', text: 'Each post, how many people hold it and their pay. It replaces the single salary figure, with provident fund and other costs if you add them.' },
      { name: 'Try a raise', text: 'Type a percentage and read the new cost per student and the new break-even fee beside the old ones.' },
      { name: 'Take it to the management meeting', text: 'One page with the year’s budget by head and the staff cost by post.' },
    ],
    faqs: [
      { question: 'What is the break-even fee?', answer: 'The average annual fee each student must pay for fee income to cover the year’s costs, allowing for the share of fees that is never collected.' },
      { question: 'Why does collection change the answer so much?', answer: 'Because uncollected fees still leave the costs to pay. Improving collection is often faster than raising fees.' },
      { question: 'How do I work out the cost of a salary raise?', answer: 'Fill the staff table and type the raise. It shows the extra cost for the year, and how much more each student would have to pay if fees covered all of it.' },
      { question: 'Should the salary figure include the school’s share of PF?', answer: 'Yes, count what the school pays in all, not what the teacher takes home. In the staff table you can add the school’s share as a percentage and leave the pay as it is.' },
      { question: 'Is one-time spending included?', answer: 'No. New buildings or buses are capital spending and are left out of running cost.' },
    ],
    keywords: ['school budget format', 'school running cost calculator', 'cost per student calculation', 'school staff salary budget'],
    blogSlug: 'school-cost-per-student-and-break-even-fee',
    product: { text: 'SchoolingRoot puts fees, collections and expenses side by side for the owner, so cost per student and the surplus are visible every month.', href: '/solutions/budget-private-schools', cta: 'See SchoolingRoot for budget private schools' },
  },
  {
    slug: 'teacher-qualification-register',
    kind: 'compliance',
    group: 'staff',
    needs: '1 line a teacher',
    related: ['salary-slip-generator', 'timetable-clash-checker'],
    name: 'Teacher qualification register',
    menuBlurb: 'Degrees, training, TET status and expiry dates, in one list.',
    icon: 'staff',
    tone: 'product',
    title: 'Teacher qualification and TET register',
    description:
      'Keep every teacher’s degree, B.Ed or D.El.Ed, TET or CTET status and certificate dates in one register, see gaps and expiries early and print it for inspection.',
    heroLead:
      'Add each teacher with the stage they teach, their degree, professional training and TET or CTET result. The register flags anything missing against the rules you set for each stage, lists certificates and approvals running out soon, and prints a clean register for inspections and affiliation visits.',
    problem:
      'Qualification records sit in personal files, so a missing TET result or an expired approval is found by the inspector instead of by the school.',
    steps: [
      { name: 'Set the rules for each stage', text: 'Choose what each stage needs, from a degree and professional training to a TET. TET starts marked as needed for classes I to VIII.' },
      { name: 'Add your teachers', text: 'Type each teacher or open a CSV. Download the template to see the columns.' },
      { name: 'Read the gaps and expiries', text: 'Missing qualifications and certificates ending within the window you choose are listed first, teacher by teacher.' },
      { name: 'Print the register', text: 'Download the register as a PDF or CSV with your school’s details at the top, ready for an inspection.' },
    ],
    faqs: [
      { question: 'Does the register know the official rules?', answer: 'It starts with TET marked as needed for classes I to VIII, as the NCTE requires under the RTE Act, and lets you set what else each stage needs. Rules differ by board and state, so check them against your affiliation bye-laws.' },
      { question: 'How are TET certificate dates handled?', answer: 'In 2021 the NCTE made TET qualifying certificates valid for life. If a certificate or approval still shows an end date, enter it and the register warns you before it passes.' },
      { question: 'Where is the staff list kept?', answer: 'In this tab only, unless you choose otherwise. You can save it as a CSV file, or on a school computer used only by staff tick Keep on this device to find it here next time.' },
      { question: 'What will an inspector want to see?', answer: 'Usually the list of teachers with qualifications and proof of each. Print the register for the front of the file, with the certificates behind it in the same order.' },
    ],
    keywords: ['teacher qualification register format', 'tet and ctet status of teachers', 'staff qualification record for school', 'teacher eligibility test record'],
    product: { text: 'SchoolingRoot is built to keep each teacher’s qualifications on the staff record and tell the principal before a certificate or approval runs out. Ask us which parts are live for your school today.', href: '/solutions/principal', cta: 'See SchoolingRoot for principals' },
  },
];

export const freeTools: FreeTool[] = [...documentTools, ...planningTools];
// Every tool once: a page that is a choice inside another tool is found there.
export const listedTools: FreeTool[] = freeTools.filter((t) => !t.partOf);

export function findFreeTool(slug: string): FreeTool | undefined {
  return freeTools.find((t) => t.slug === slug);
}

export function toolsOfKind(kind: FreeToolKind): FreeTool[] {
  return listedTools.filter((t) => t.kind === kind);
}

export function toolsOfGroup(group: ToolGroup): FreeTool[] {
  return listedTools.filter((t) => t.group === group);
}

// A small still picture of what each tool makes, drawn by the tool itself from its example.
export const toolPicture = (slug: string) => `/tool-pictures/${slug}.webp`;

// Old addresses of tools that were removed or joined another tool, kept alive as redirects.
export const REMOVED_TOOL_REDIRECTS = [
  { source: '/free-tools/attendance-calculator', destination: '/free-tools/attendance-recovery-planner' },
  { source: '/free-tools/daily-pulse-message', destination: '/features/daily-learning-pulse-hinglish' },
  { source: '/free-tools/school-payroll-planner', destination: '/free-tools/school-operations-cost-calculator' },
  { source: '/free-tools/teacher-workload-planner', destination: '/free-tools/timetable-clash-checker' },
  { source: '/free-tools/admission-revenue-planner', destination: '/free-tools/school-capacity-planner' },
  { source: '/free-tools/student-import-checker', destination: '/free-tools/student-data-check' },
  { source: '/free-tools/admissions-enquiry-tracker', destination: '/free-tools/school-admission-form-maker' },
];
