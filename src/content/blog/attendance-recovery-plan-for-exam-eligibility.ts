import type { BlogPost } from '../contract';

export const attendanceRecoveryPlanForExamEligibility: BlogPost = {
  slug: 'attendance-recovery-plan-for-exam-eligibility',
  title: 'CBSE 75% Attendance Rule for the 2027 Board Exams',
  description:
    'CBSE counts attendance up to 1 January 2027 and takes shortage cases until 7 January. See the dates, the papers for each reason and what to tell parents now.',
  publishedOn: '2026-09-27',
  answerFirst:
    'For the 2027 board exams, CBSE needs at least 75 percent attendance in Classes 10 and 12, counted up to 1 January 2027. Schools must send every shortage case, with its papers, to their regional office by 7 January 2027. CBSE may relax up to 25 percent, only for genuine reasons, and never automatically.',
  body: [
    { type: 'heading', text: 'The dates for 2027' },
    {
      type: 'paragraph',
      text: 'The dates below are from the board’s circular of 9 December 2026, as reported by two education news sites. The circular is a scanned file, so please read the original, linked under Sources, before you act on it.',
    },
    {
      type: 'list',
      items: [
        '1 January 2027: attendance is counted up to this day.',
        '7 January 2027: the last day for schools to send shortage cases to the CBSE regional office. Cases sent later are not accepted.',
        '21 January 2027: the latest day for the regional office to tell a school what is missing from a case.',
        '28 January 2027: the latest day for the school to answer. Each answer is due within seven days of the board’s note.',
        '7 February 2027: the board finishes its decisions.',
      ],
    },
    { type: 'heading', text: 'What to do before 7 January' },
    {
      type: 'list',
      items: [
        'Close the Class 10 and Class 12 registers up to 1 January, signed by the class teacher and the school’s authority.',
        'List every student below 75 percent, with Class 10 and Class 12 on separate lists.',
        'Collect the papers for each student’s reason, as listed below.',
        'Add the school’s recommendation in the board’s own format to every case.',
        'Check the figures twice. Once a case is sent, its attendance cannot be corrected.',
        'Send the cases to your regional office by 7 January and keep the proof of sending.',
      ],
    },
    { type: 'heading', text: 'Which papers each reason needs' },
    {
      type: 'list',
      items: [
        'Long illness: the parent’s request, a government doctor’s certificate that covers the days missed, the medical reports and the school’s recommendation.',
        'Death of a parent, or a similar loss: the parent’s or guardian’s request, the death certificate and the school’s recommendation.',
        'Another serious reason: the parent’s request, a certificate from the government authority concerned and the school’s recommendation.',
        'National or international sport: an authorised event counts as a reason, but the reports do not list its papers. Ask your regional office, and expect to need a Sports Authority of India letter.',
      ],
    },
    { type: 'heading', text: 'What to tell parents, in writing' },
    {
      type: 'paragraph',
      text: 'The board wants parents told in writing about the 75 percent rule, the reasons it accepts and the papers it needs. For a child who is often absent, send the warning by registered or speed post, or by email, and keep the proof of delivery. Every absence needs a written leave request. A child who is absent without one may be treated as not attending, and may lose the right to sit the exam.',
    },
    {
      type: 'paragraph',
      text: 'You can use this message: “Dear parent, as on 1 January your child’s attendance is ___ percent. CBSE needs 75 percent for the board exam. Please bring your written request and the papers for the days missed to the school office by ___. We must send the case to CBSE by 7 January.”',
    },
    { type: 'heading', text: 'How to work out the days still needed' },
    {
      type: 'paragraph',
      text: 'For every other class, and for next session, there is still time to recover. Count in whole days, not in rounded percentages, so nobody is told they are safe when they are one day short.',
    },
    {
      type: 'list',
      items: [
        'Must attend = target share × (present + absent + days left) − present, rounded up.',
        'Can still miss = days left − must attend.',
        'If must attend is more than the days left, full attendance cannot reach the target.',
      ],
    },
    {
      type: 'paragraph',
      text: 'An example: 98 days present, 34 absent and 64 left make 196 working days. Three quarters of 196 is 147, so this child must attend 49 of the 64 days left and can miss 15. The [free Attendance Recovery Planner](/free-tools/attendance-recovery-planner) does this sum and prints a one-page plan for the family.',
    },
    { type: 'heading', text: 'So that next January is calm' },
    {
      type: 'paragraph',
      text: 'The papers are hard to collect in the first week of January because the absences happened months earlier. Ask for the leave request and the doctor’s certificate in the same week as the absence, and look at every child below 80 percent once a month from July. Our guide to [attendance messages that parents do not tune out](/blog/school-attendance-alerts-without-spamming-parents) shows how to word them.',
    },
  ],
  faqs: [
    { question: 'Up to which date does CBSE count attendance for the 2027 board exams?', answer: 'Up to 1 January 2027, for both Class 10 and Class 12.' },
    { question: 'What is the last date to send shortage cases?', answer: '7 January 2027, to the school’s CBSE regional office. The board has said that cases sent after that day are not accepted.' },
    { question: 'Can a student with less than 75 percent still sit the exam?', answer: 'Only if the board agrees. It may relax up to 25 percent for a genuine reason such as long illness, the death of a parent or authorised national or international sport, with the right papers. The relaxation is never automatic.' },
    { question: 'Can the school correct the attendance after sending a case?', answer: 'No. Once a case is sent, a later claim that the student has completed the attendance does not change it, so check the register first.' },
    { question: 'Does every board use 75 percent?', answer: 'No. State boards and schools set their own rules and dates. Ask your own board before you tell a family anything.' },
  ],
  sources: [
    {
      label: 'CBSE circular on strict compliance with attendance, 9 December 2026 (scanned file)',
      url: 'https://www.cbse.gov.in/cbsenew/documents/Strict_Compliance_attendance_10122026.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'StaffNews: CBSE attendance rules for the 2027 board exams, with the circular’s dates and papers',
      url: 'https://www.staffnews.in/2026/12/cbse-attendance-rules-board-exams-2027.html',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Careers360: CBSE board exams 2027, attendance shortage guidelines for schools',
      url: 'https://news.careers360.com/cbse-board-exams-2027-guidelines-schools-75-percent-attendance-shortage-submission-sports-olympiad-students-exam-rescheduling-class-10-12',
      checkedOn: '2027-01-01',
    },
  ],
  caseStudy: null,
};
