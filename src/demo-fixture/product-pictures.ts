// The small drawn examples on the product and solution pages (src/components/catalog/pictures.tsx). Invented names and
// numbers only: no real school, child or payment. Every picture carries an "Example" tag on the page. Each one follows
// the real screen's own words (src/content/help/articles.ts quotes them), so a page never shows what the app cannot do.

export const EXAMPLE_SCHOOL = 'Sunrise Public School';

export const recordPicture = {
  name: 'Aarav Mehta',
  line: 'Class 7-B · Roll 4 · SPS-2019-117',
  family: ['Rajesh Mehta, father', 'Pooja Mehta, mother', 'Anvi Mehta, Class 3-A, sister'],
  used: [
    { label: 'Attendance', value: 'Present today' },
    { label: 'Fees', value: '₹4,500 due on 10 January' },
    { label: 'Results', value: 'Half-yearly published' },
    { label: 'ID card', value: 'Issued, QR code working' },
  ],
  consent: 'Consent given by Pooja Mehta for attendance and daily updates',
};

export const feesPicture = {
  date: 'Monday, 11 January',
  check: { family: 'Qureshi family', amount: '₹14,000', note: 'UPI, UTR ending 4471' },
  follow: [
    { family: 'Nair family', detail: '₹6,200 · 21 days past the date', state: 'Call', tone: 'due' as const },
    { family: 'Singh family', detail: '₹4,500 · promised for today', state: 'Promise', tone: 'promise' as const },
    { family: 'Das family', detail: '₹3,000 · concession asked', state: 'Hardship', tone: 'quiet' as const },
  ],
  receipt: { number: 'SPS/FR/2026/3318', line: '₹13,800 · Nikhil and Meera Pillai, one receipt' },
};

export const attendancePicture = {
  title: 'Class 7-B · 40 students',
  rows: [
    { name: 'Aarav Mehta', mark: 'Present' as const },
    { name: 'Diya Nair', mark: 'Absent' as const },
    { name: 'Kabir Singh', mark: 'Present' as const },
    { name: 'Meera Pillai', mark: 'On leave' as const },
    { name: 'Rohan Das', mark: 'Present' as const },
  ],
  summary: '38 present · 1 absent · 1 on leave',
  offline: 'No internet. Kept on this phone, 1 class waiting.',
};

export const resultsPicture = {
  title: 'Check copies · 7-B Science',
  ready: '31 copies ready',
  look: '4 need a look',
  question: 'Question 6 · Why do leaves look green?',
  answer: '“Because of chlorophyll, which reflects green light.”',
  steps: [
    { text: 'Names chlorophyll', mark: '1 of 1' },
    { text: 'Says which light is reflected', mark: '1 of 1' },
    { text: 'Says which light is absorbed', mark: '0 of 1' },
  ],
  suggestion: 'AI suggests 2 of 3',
};

// The words are the app's own: the draft's template (src/lib/pulse/text.ts) inside the message WhatsApp approves
// (src/lib/whatsapp/templates.ts, daily_pulse and its answer).
export const pulsePicture = {
  school: EXAMPLE_SCHOOL,
  message: ['From Sunrise Public School: 7-B, Maths: today the class learned “Comparing fractions”. Homework: Exercise 4.2, questions 1 to 5. Due on 12 January.'],
  ask: 'Reply 1 if your child understood today’s lesson, or 2 if your child needs help.',
  reply: '2',
  thanks: 'From Sunrise Public School: Thank you. Your answer has been recorded. The class teacher of 7-B has your child on the list to follow up.',
  followUp: 'Aarav needs help with “Comparing fractions”',
};

export const compliancePicture = {
  title: 'Student data check · Class 9',
  counts: [
    { label: 'Match', value: '112' },
    { label: 'Need a look', value: '5' },
    { label: 'Not typed yet', value: '3' },
  ],
  rows: [
    { field: 'Date of birth', school: '14 Aug 2012', aadhaar: '14 Aug 2011', verdict: 'Real difference' },
    { field: 'Name', school: 'Kabeer Singh', aadhaar: 'Kabir Singh', verdict: 'Likely spelling slip' },
  ],
  register: 'TET register: 2 certificates end in the next 60 days',
};

export const reportsPicture = {
  title: 'Daily collection',
  dates: '5 to 9 January',
  columns: ['Day', 'Receipts', 'UPI', 'Cash', 'Total'],
  rows: [
    ['Tue 5', '14', '₹48,000', '₹9,500', '₹57,500'],
    ['Wed 6', '9', '₹31,200', '₹4,000', '₹35,200'],
    ['Thu 7', '21', '₹72,500', '₹11,000', '₹83,500'],
    ['Fri 8', '11', '₹36,000', '₹6,500', '₹42,500'],
  ],
  total: ['Total', '55', '₹1,87,700', '₹31,000', '₹2,18,700'],
};

export const flagsPicture = {
  title: 'Early Warning · open flags',
  rows: [
    { child: 'Diya Nair, 7-B', why: ['Absent 4 of the last 8 days', '3 homeworks not done'], next: 'Call home' },
    { child: 'Rohan Das, 8-A', why: ['Maths fell 14 marks since the last exam'], next: 'Extra practice given' },
  ],
  note: 'In the order of class and name. Nothing is sent to parents from here.',
};

export const focusPicture = { title: 'Study first', left: '2 left today', tasks: [{ text: 'Fractions, 5 questions', done: true }, { text: 'Science, chapter 4 check', done: false }, { text: 'English, today’s lesson', done: false }], calls: 'Calls always work' };

export const teacherPicture = {
  hello: 'Good morning, Anita',
  waiting: '3 things need you today',
  todo: [
    { title: 'Mark attendance: 7-B', detail: 'Period 1 · 8:10', action: 'Mark' },
    { title: 'Today’s class: 7-B Maths', detail: 'Next topic: Comparing fractions', action: 'Write' },
    { title: 'Check copies: 8-A Science', detail: '35 copies, 4 need a look', action: 'Open' },
  ],
  done: 'Cover accepted: 6-C, period 4',
};

export const admissionsPicture = {
  title: 'Follow up today',
  rows: [
    { child: 'Ishaan, for Class 1', detail: 'Visited on Saturday. Call about the form.', stage: 'Visited', when: '2 days late' },
    { child: 'Sara, for Nursery', detail: 'Wants to see the transport route.', stage: 'Visit booked', when: 'Today' },
    { child: 'Vihaan, for Class 6', detail: 'Form is with the father.', stage: 'Form taken', when: 'Today' },
  ],
  quiet: 'Gone quiet: 4 families with no contact for 10 days',
};

export const schoolsPicture = {
  person: 'Kavita Malhotra',
  schools: [
    { name: 'Sunrise Public School, Panipat', role: 'Principal', here: true },
    { name: 'Sunrise Public School, Karnal', role: 'School admin', here: false },
    { name: 'Sunrise Junior School, Panipat', role: 'School admin', here: false },
  ],
};

// The students in the price example on the page for small schools; the amount is worked out from src/content/pricing.ts.
export const EXAMPLE_STUDENTS = 300;

// The principal's dashboard on the product tour and the principal's page (src/components/catalog/SchoolHomeExample.tsx).
// The labels come from the app's own message file; only these numbers are invented, and they agree with each other:
// 412 children, 400 of them marked, 2 of 16 classes still to mark.
export const schoolHomePicture = {
  school: EXAMPLE_SCHOOL,
  greeting: 'Good morning · Monday, 11 January 2027',
  measures: {
    present: { value: 94, detail: '376 of 400 children marked', change: '▲ 1 point' },
    collected: { value: 218_700_00, detail: '55 receipts this week', change: '▲ ₹42,500' },
    overdue: { value: 86_400_00, detail: '23 families', change: null },
    homework: { value: 81, detail: null, change: '▲ 3 points' },
    syllabus: { value: 62, detail: 'Planned by now: 65', change: null },
  },
  homeworkDone: { done: 311, checked: 384 },
  // My Day's cards, by the app's own card names.
  cards: [
    { card: 'attendance-school', count: 2 },
    { card: 'payments-to-verify', count: 3 },
    { card: 'leave-waiting', count: 1 },
    { card: 'consent-waiting', count: 12 },
  ],
  // The Today tab: each class's share in school.
  classes: [
    { name: '5-A', value: 97 },
    { name: '6-A', value: 95 },
    { name: '6-B', value: 93 },
    { name: '7-A', value: 96 },
    { name: '7-B', value: 95 },
    { name: '8-A', value: 88 },
  ],
} as const;

export const assistantChat = {
  ask: 'Which fees are overdue in Class 8, oldest first?',
  answer: 'Three families in Class 8 have fees past the date:',
  rows: ['[SK7Q2MX] · ₹6,200 · 21 days', '[SP4D9RT] · ₹4,500 · 12 days', '[SB2H6LW] · ₹3,000 · 5 days'],
  then: 'The second family promised the 20th. Note it.',
  prepared: 'I have prepared the promise for 20 January. Open SchoolingRoot to check and approve it.',
};
