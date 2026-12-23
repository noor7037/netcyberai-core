// The principal's "intelligence dashboard" picture (C607) for the brochure and the website.
// Everything here is example data for a demo school. Nothing is a real result.

export const INTEL_SCHOOL = {
  name: 'Sunrise International',
  short: 'SI',
  dateLine: 'Thursday 10 December 2026',
  principal: 'Admin Principal',
  initials: 'AP',
  label: 'Example school · demo data',
};

export const ATTENDANCE = { enrolled: 1240, present: 1180, absent: 38, late: 14, leave: 8 };
export const STAFF = { total: 86, signedIn: 71, late: 6, onLeave: 5, notYetIn: 4 };
export const LESSONS = { recorded: 38, of: 46 };
export const PULSE = { replies: 612, understood: 502 };
export const FEES = {
  collectedToday: 184500,
  monthToDatePct: 78,
  overduePromises: 23,
  upiPct: 68,
  // last seven school days, oldest first; the last one is today
  week: [
    { day: 'Fri', amount: 142000 },
    { day: 'Sat', amount: 96000 },
    { day: 'Mon', amount: 171000 },
    { day: 'Tue', amount: 158000 },
    { day: 'Wed', amount: 203000 },
    { day: 'Thu', amount: 167000 },
    { day: 'Today', amount: 184500 },
  ],
};

export const HEAT_SUBJECTS = ['Maths', 'Science', 'English', 'Hindi', 'Social'];
export const HEAT_LOW = 60;
export const HEAT_MID = 75;
export const HEAT: { cls: string; vals: number[] }[] = [
  { cls: '6-A', vals: [88, 84, 91, 86, 82] },
  { cls: '7-A', vals: [81, 79, 86, 90, 77] },
  { cls: '7-B', vals: [54, 72, 83, 85, 80] },
  { cls: '8-A', vals: [76, 83, 58, 88, 79] },
  { cls: '8-B', vals: [84, 70, 82, 87, 74] },
  { cls: '9-A', vals: [72, 57, 80, 84, 81] },
  { cls: '10-A', vals: [85, 86, 78, 89, 83] },
  { cls: '10-B', vals: [69, 74, 87, 91, 65] },
];

export const MISSED_TOPICS = [
  { topic: 'Fractions', cls: '7-B', subject: 'Maths', missedPct: 46 },
  { topic: 'Tenses', cls: '8-A', subject: 'English', missedPct: 42 },
  { topic: 'Motion and force', cls: '9-A', subject: 'Science', missedPct: 43 },
];

export const EARLY_WARNING = [
  { name: 'Aarav S.', cls: '8-B', reason: 'Attendance falling', action: 'Parent called, visit booked' },
  { name: 'Diya M.', cls: '9-A', reason: 'Marks dropped in Science', action: 'Extra practice assigned' },
  { name: 'Kabir R.', cls: '7-B', reason: 'Homework missed 4 days', action: 'Class teacher informed' },
  { name: 'Meera P.', cls: '10-B', reason: 'Attendance falling', action: 'WhatsApp check-in sent' },
];

export const EXAM = {
  copies: 3720,
  checkedByAi: 3510,
  approvedByTeachers: 3120,
  publishedToParents: 2860,
  reportCardsReady: 940,
  reportCardsTotal: 1240,
};

export const RECENT_SIGNINS = [
  { name: 'Ms. Kavita Rao', time: '7:42', late: false },
  { name: 'Mr. Imran Khan', time: '7:48', late: false },
  { name: 'Ms. Pooja Nair', time: '8:12', late: true },
  { name: 'Mr. Vikram Sethi', time: '8:19', late: true },
];
export const PAYROLL = { month: 'December', staff: 86 };

export const HOME = { practiceMinutes: 18640, homeworkBeforeLockPct: 71, tutorQuestions: 934 };

export const SYLLABUS = [
  { cls: 'Class 6', actual: 64, plan: 62 },
  { cls: 'Class 7', actual: 52, plan: 60 },
  { cls: 'Class 8', actual: 61, plan: 63 },
  { cls: 'Class 9', actual: 49, plan: 58 },
  { cls: 'Class 10', actual: 71, plan: 70 },
];
// A class is "behind" when it trails the plan by at least this many points.
export const SYLLABUS_BEHIND_BY = 8;

export const DECISIONS = [
  { text: 'Approve re-teach for 7-B Fractions', button: 'Approve' },
  { text: 'Send fee reminders to 23 promised-to-pay families', button: 'Send' },
  { text: 'Add two catch-up periods for Class 9 Science', button: 'Schedule' },
];

export const NEEDS_YOU = DECISIONS.length;

export const pct = (part: number, whole: number) => Math.round((part / whole) * 100);
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');
