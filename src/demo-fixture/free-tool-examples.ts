import type { Values } from '@/lib/free-tools/engine';
import type { MarksInput } from '@/lib/free-tools/marks';

// Example values for the "Try with example values" button of every free
// tool. A fictional school ("Sunrise Public School"); no real people or
// schools. Kept in the demo fixture because it is demonstration data.

// Three classes for five days of six periods. Each teacher moves from class to class, with one mistake left in for the
// checker to find: two classes want the same teacher on Wednesday in period 2.
const TEACHERS: [string, string][] = [
  ['Maths', 'Anita Verma'],
  ['English', 'Rakesh Gupta'],
  ['Science', 'Farah Khan'],
  ['Hindi', 'Suresh Yadav'],
  ['Social Science', 'Meena Rawat'],
  ['Computers', 'Neha Joshi'],
];
const WEEK = ['5 A', '5 B', '6 A'].flatMap((cls, k) =>
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].flatMap((day, d) =>
    [0, 1, 2, 3, 4, 5].map((n) => {
      const clash = cls === '5 B' && day === 'Wed' && n === 1;
      const games = n === 5 && d === 4 - k;
      const [subject, teacher] = games ? ['Games', 'Imran Sheikh'] : TEACHERS[(n + d + (clash ? 0 : 2 * k)) % 6];
      return { day, period: String(n + 1), class: cls, subject, teacher };
    }),
  ),
);

export const TOOL_EXAMPLES: Record<string, Values> = {
  'school-fee-planner': {
    annualFee: '48000',
    students: '620',
    plan: 'quarterly',
    startMonth: '3',
    dueDay: '10',
    downPayment: '5000',
    lateFee: '200',
    siblingStudents: '64',
    siblingPercent: '10',
    concessionStudents: '22',
    concessionPercent: '25',
    onTime: '78',
    late: '14',
  },
  'attendance-recovery-planner': { present: '98', absent: '34', remaining: '64', target: '75', planned: '4' },
  'school-capacity-planner': {
    classrooms: '24',
    unit: 'sqft',
    roomArea: '480',
    usable: '85',
    perStudent: '10.76',
    sectionSize: '40',
    periods: '48',
    load: '30',
    grades: [
      { grade: 'Nursery', current: '52', incoming: '30' },
      { grade: 'Class 1', current: '78', incoming: '6' },
      { grade: 'Class 2', current: '74', incoming: '4' },
      { grade: 'Class 3', current: '81', incoming: '3' },
      { grade: 'Class 4', current: '69', incoming: '5' },
      { grade: 'Class 5', current: '88', incoming: '2' },
      { grade: 'Class 6', current: '72', incoming: '8' },
      { grade: 'Class 7', current: '65', incoming: '4' },
      { grade: 'Class 8', current: '61', incoming: '3' },
    ],
    enquiries: '540',
    join: '30',
    annualFee: '48000',
    admissionFee: '5000',
    days: '40',
    calls: '25',
  },
  'timetable-clash-checker': {
    days: '5',
    perDay: '6',
    entries: WEEK,
    required: [
      { class: '5 A', subject: 'Maths', periods: '6' },
      { class: '5 B', subject: 'Science', periods: '5' },
    ],
    unavailable: [{ teacher: 'Farah Khan', day: 'Tue', periods: '2' }],
    absent: 'Anita Verma',
    absentDay: 'Tue',
    maxPeriods: '',
    duties: [],
    minutes: '40',
    maxHours: '',
  },
  'fee-leakage-calculator': { students: '620', fee: '48000', overdue: '11', online: '55', failed: '3', cash: '2', reminder: '60', retry: '70', months: '6' },
  'school-operations-cost-calculator': {
    payroll: '1210000',
    rent: '180000',
    utilities: '65000',
    materials: '40000',
    maintenance: '55000',
    communication: '12000',
    software: '15000',
    transport: '140000',
    other: '30000',
    students: '620',
    fee: '48000',
    collection: '89',
    margin: '8',
    staff: [
      { role: 'Principal', teaching: 'N', people: '1', pay: '70000', extra: '0' },
      { role: 'Senior teachers', teaching: 'Y', people: '8', pay: '41000', extra: '0' },
      { role: 'Teachers', teaching: 'Y', people: '26', pay: '27000', extra: '0' },
      { role: 'Office and support staff', teaching: 'N', people: '11', pay: '10000', extra: '0' },
    ],
    months: '12',
    raise: '5',
  },
};

export const MARKS_EXAMPLE: MarksInput = {
  exam: 'Half-yearly, Class 8A',
  subjects: [
    { name: 'English', max: '80', pass: '27' },
    { name: 'Hindi', max: '80', pass: '27' },
    { name: 'Maths', max: '80', pass: '27' },
    { name: 'Science', max: '80', pass: '27' },
    { name: 'Social Science', max: '80', pass: '27' },
  ],
  students: [
    { name: 'Aarav Mehta', roll: '1', previous: '71', marks: { English: '62', Hindi: '58', Maths: '71', Science: '66', 'Social Science': '60' } },
    { name: 'Diya Nair', roll: '2', previous: '84', marks: { English: '74', Hindi: '69', Maths: '72', Science: '70', 'Social Science': '68' } },
    { name: 'Kabir Singh', roll: '3', previous: '48', marks: { English: '31', Hindi: '40', Maths: '22', Science: '29', 'Social Science': '35' } },
    { name: 'Meera Pillai', roll: '4', previous: '62', marks: { English: '55', Hindi: '61', Maths: '49', Science: '58', 'Social Science': 'AB' } },
    { name: 'Rohan Das', roll: '5', previous: '66', marks: { English: '38', Hindi: '44', Maths: '41', Science: '36', 'Social Science': '40' } },
    { name: 'Sana Qureshi', roll: '6', previous: '57', marks: { English: '64', Hindi: '66', Maths: '58', Science: '61', 'Social Science': '63' } },
    { name: 'Tanvi Rao', roll: '7', previous: '79', marks: { English: '70', Hindi: '72', Maths: '76', Science: '74', 'Social Science': '71' } },
    { name: 'Yash Patil', roll: '8', previous: '', marks: { English: '47', Hindi: '52', Maths: '55', Science: '49', 'Social Science': '51' } },
  ],
  grades: 'A1:91, A2:81, B1:71, B2:61, C1:51, C2:41, D:33, E:0',
  atRiskBelow: '40',
};
