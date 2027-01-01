// The short words the blog list and the cover need, for the posts of the first format (they have none of their own).
// Each is drawn from the post's own text. A post rewritten as a guide carries its own `line` and `cover`: delete its
// entry here then.
export const legacyCards: Readonly<Record<string, { figure: string; label: string; line: string }>> = {
  'admission-season-capacity-and-revenue': { figure: 'Seats', label: 'open before you advertise', line: 'Work out open seats, follow-ups a day and first-year fees.' },
  'automate-school-fee-reminders-whatsapp-upi-india': { figure: '3', label: 'well-timed reminders', line: 'A fixed schedule with a UPI link, and what stays manual.' },
  'coaching-centre-vs-school-erp-same-engine-different-data-model': { figure: 'Batch', label: 'or class?', line: 'What a coaching centre records differently from a school.' },
  'connect-ai-assistant-to-school-data-safely': { figure: '7', label: 'questions to ask first', line: 'Who signs in, what leaves the school and who approves.' },
  'digital-tc-character-certificate-workflow': { figure: '5', label: 'stages to a signed PDF', line: 'How a certificate request moves from application to delivery.' },
  'exam-result-analysis-for-teachers': { figure: 'A to E', label: 'and who needs help first', line: 'Turn a marks sheet into three useful lists.' },
  'fair-teacher-workload-and-substitution': { figure: 'Hours', label: 'not only periods', line: 'Count the real week, then share cover by a written rule.' },
  'fee-recovery-sequence-d3-to-d7-playbook': { figure: '3 + 1', label: 'messages, then a call', line: 'What to send, on which day, and when to phone.' },
  'how-to-measure-what-parents-actually-open': { figure: 'Read', label: 'rates, not guesses', line: 'What to count, and how to read it fairly.' },
  'onboarding-500-students-without-dpdp-problem': { figure: '500', label: 'students, each with consent', line: 'Why a fast import still needs a parent’s yes.' },
  'personal-best-vs-top-3-recognition': { figure: 'Best', label: 'against yourself', line: 'Recognition most of a class can earn.' },
  'school-attendance-alerts-without-spamming-parents': { figure: '1', label: 'calm message, one child', line: 'What to tell the principal, the teacher and the parent.' },
  'school-capacity-and-section-planning': { figure: 'Seats', label: 'by floor area', line: 'Safe seats per room, sections per class and teachers needed.' },
  'school-certificate-formats-guide': { figure: 'TC', label: 'and six more formats', line: 'What each certificate must carry, field by field.' },
  'school-cost-per-student-and-break-even-fee': { figure: '₹', label: 'cost per student', line: 'Find the fee at which the year breaks even.' },
  'school-erp-data-ownership-pre-contract-checklist': { figure: 'Your', label: 'data, if you leave', line: 'What to ask a software vendor before you sign.' },
  'school-fee-instalment-plan-and-collection-forecast': { figure: 'April', label: 'not February', line: 'Set instalments and see the shortfall early.' },
  'school-notices-paper-diary-to-whatsapp': { figure: 'Seen', label: 'not only sent', line: 'Where a paper diary loses a notice, and what to do.' },
  'school-payroll-budget-planning': { figure: 'Roles', label: 'before names', line: 'Build the staff budget and test an increment.' },
  'teacher-impact-card-measuring-teaching-without-leaderboards': { figure: '2', label: 'people see it, no ranking', line: 'Why a private view is fairer than a public list.' },
  'timetable-clashes-and-substitution': { figure: '1', label: 'teacher, two rooms', line: 'Find double bookings and choose a fair substitute.' },
  'udise-plus-data-export-made-simple': { figure: 'UDISE+', label: 'from one record', line: 'Why the yearly entry hurts, and how to make it lighter.' },
  'weekly-confidence-brief-dinner-table-questions': { figure: '3', label: 'questions at dinner', line: 'What to ask instead of “how was school?”' },
  'why-parents-dont-check-school-apps': { figure: 'Day 8', label: 'the app goes quiet', line: 'Why one more app is ignored, and what is read instead.' },
};
