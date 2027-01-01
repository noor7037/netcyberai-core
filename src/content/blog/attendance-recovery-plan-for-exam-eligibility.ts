import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'attendance-recovery-plan-for-exam-eligibility',
  title: 'CBSE 75% Attendance Rule for the 2027 Board Exams',
  description:
    'CBSE counts attendance up to 1 January 2027 and takes shortage cases only until 7 January. The sum, the papers for each reason, a letter and a parent message.',
  line: 'The last dates, the papers for each reason, and a letter to copy.',
  keyword: 'CBSE 75% attendance rule 2027',
  topic: 'exams',
  audience: 'CBSE principals, exam in-charges and class teachers of Classes 10 and 12',
  language: 'en',
  publishedOn: '2026-09-27',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '7 Jan', label: 'last day for shortage cases' },
  answerFirst:
    'CBSE needs at least 75% attendance to sit the Class 10 and 12 board exams. For 2027 it is counted up to 1 January 2027, and the school must send every shortage case to its regional office by 7 January. Relaxation of up to 25% is only for genuine reasons, with papers, and is never automatic.',
  atAGlance: [
    { label: 'Attendance counted up to', value: '1 January 2027[^1][^2]' },
    { label: 'Last day to send shortage cases', value: '7 January 2027. Later cases are not accepted[^1][^2]' },
    { label: 'CBSE tells the school what is missing', value: 'By 21 January[^1][^2]' },
    { label: 'School answers', value: 'Within 7 days, and by 28 January at the latest[^1]' },
    { label: 'CBSE finishes its decisions', value: '7 February 2027[^1][^2]' },
    { label: 'Who this is for', value: 'CBSE schools with students short in Class 10 or 12' },
  ],
  body: [
    { type: 'heading', text: 'What has to be done before 7 January?' },
    {
      type: 'steps',
      items: [
        { title: 'Close the registers', text: 'Classes 10 and 12, up to 1 January. The class teacher and the school’s authority both sign.[^1]' },
        { title: 'Make two lists', text: 'Everyone below 75%. Class 10 on one sheet, Class 12 on another, because CBSE wants them separate.[^2]' },
        { title: 'Ring the families the same day', text: 'The message below says which papers to bring. Do not wait for the post.' },
        { title: 'Check every figure twice', text: 'After a case is sent, the attendance cannot be changed. A later claim that the child completed it may be treated as tampering with the record.[^2]' },
        { title: 'Fill the recommendation form', text: 'One line for each child, recommended or not recommended, signed by the principal with the school seal.[^3]' },
        { title: 'Send, and keep the proof', text: 'To your own regional office, by 7 January, with every paper attached. A case without its papers can be rejected.[^1]' },
      ],
    },
    {
      type: 'callout',
      kind: 'date',
      title: 'Winter holidays do not move the date',
      text: 'We found no extra days for schools that are closed in the first week of January. If yours is shut, call in the principal, the exam in-charge and two class teachers. Four people can finish this in a day.',
    },
    {
      type: 'paragraph',
      text: 'One caution. CBSE’s own circular is a scanned picture that our tools could not read, so the dates here come from two reports that agree with each other.[^1][^2] Open the original once and match the five dates before you act.[^4]',
    },
    { type: 'heading', text: 'Is the child short, and by how many days?' },
    {
      type: 'paragraph',
      text: 'Count whole days. A child one day below three quarters is short, even if the report card software rounds it up to 75. Take the teaching days up to 1 January, find three quarters, and round up.',
    },
    {
      type: 'example',
      title: 'Example: 192 teaching days, 138 present',
      given: [
        { label: 'Teaching days up to 1 January', value: '192' },
        { label: 'Days present', value: '138' },
      ],
      lines: [
        { text: 'Days needed', sum: '192 × 75 ÷ 100 = 144' },
        { text: 'Short by', sum: '144 − 138 = 6 days' },
        { text: 'Attendance to write on the form', sum: '138 ÷ 192 × 100 = 71.875%' },
      ],
      result: 'Six days short. This child needs a case, with papers for the days missed.',
      note: 'The days are an example. The 75% and the closing day are from the circular.[^1]',
    },
    {
      type: 'table',
      caption: 'Days a child must have attended',
      columns: ['Teaching days', 'Days needed', 'Most missed'],
      rows: [
        ['170', '128', '42'],
        ['180', '135', '45'],
        ['190', '143', '47'],
        ['200', '150', '50'],
        ['210', '158', '52'],
      ],
      note: 'Three quarters of the teaching days, rounded up to a whole day.',
      wide: true,
    },
    { type: 'heading', text: 'Which papers does each reason need?' },
    {
      type: 'table',
      caption: 'Reasons CBSE accepts, and what to attach',
      columns: ['Reason', 'From the family', 'From someone else'],
      rows: [
        ['Long illness', 'Written request', 'Government doctor’s certificate covering the days missed, with the reports and X-rays[^1]'],
        ['Death of a parent, or something as serious', 'Written request from the parent or guardian', 'Death certificate from the proper authority[^1]'],
        ['Another reason as serious', 'Written request', 'Certificate from the government authority concerned[^1]'],
        ['National sports run by CBSE or SGFI', 'Written request', 'Certificate of authorised participation[^3]'],
        ['National or international sports run by a recognised federation', 'Written request', 'Letter from the Sports Authority of India[^3]'],
      ],
      note: 'Every case also needs the school’s recommendation in CBSE’s form.[^1] The two sports rows come from the procedure CBSE attached last session; the reports on this year’s circular do not repeat them, so ask your regional office before you rely on them.[^3]',
    },
    {
      type: 'paragraph',
      text: 'A wedding, a village visit, coaching classes or “we did not know” is not on the list. Say so kindly and early. A family that hears it on 3 January can still look for a real medical paper; one that hears it on 8 January cannot.',
    },
    { type: 'heading', text: 'What should you send to the family today?' },
    {
      type: 'message',
      title: 'Your child’s attendance is short',
      when: 'To one family at a time, never in the class group.',
      en: 'Dear parent,\n\n[Child’s name], Class [10 or 12], was present on [days] of [teaching days] school days up to 1 January. That is [percentage]. CBSE needs 75 percent for the board exam.\n\nIf the absences were for illness or another serious reason, please bring by [date]:\n1. a written request signed by you\n2. the government doctor’s certificate for those days, with reports, or the paper for your reason\n\nThe school must send the case to CBSE by 7 January. CBSE takes the decision, not the school.\n\nPlease call [name] at [number] today.\n[School name]',
      hi: 'प्रिय अभिभावक,\n\n[बच्चे का नाम], कक्षा [10 या 12], 1 जनवरी तक [कुल दिन] में से [उपस्थित दिन] दिन स्कूल आए। यानी हाज़िरी [प्रतिशत] है। बोर्ड परीक्षा के लिए CBSE को 75 प्रतिशत चाहिए।\n\nछुट्टियाँ बीमारी या किसी और गंभीर कारण से थीं, तो [तारीख] तक ये कागज़ लाएँ:\n1. आपके हस्ताक्षर वाला लिखित अनुरोध\n2. उन दिनों का सरकारी डॉक्टर का प्रमाण पत्र और रिपोर्ट, या आपके कारण से जुड़ा कागज़\n\nस्कूल को केस 7 जनवरी तक CBSE को भेजना है। फ़ैसला CBSE करेगा, स्कूल नहीं।\n\nकृपया आज ही [नाम] को [नंबर] पर फ़ोन करें।\n[स्कूल का नाम]',
    },
    { type: 'heading', text: 'What goes in the letter to the regional office?' },
    {
      type: 'notice',
      title: 'Covering letter for shortage cases',
      to: 'To the Regional Officer, CBSE, [city]',
      subject: 'Subject: Shortage of attendance, Class [10 or 12], session 2026-27',
      body: [
        'We are sending [number] cases of students of Class [10 or 12] whose attendance up to 1 January 2027 is below 75 percent. The attendance has been checked against the class registers, which are ready for inspection.',
        'For each student we attach the parent’s written request, the certificates named in the list, and the school’s recommendation in the prescribed form.',
        'The parents have been told in writing that relaxation is decided by the Board. If any paper is missing, please write to [email] or call [name and number], so that we can answer within seven days.',
      ],
      signoff: ['[Name]', 'Principal, with school seal', '[School name, school number and affiliation number]'],
    },
    {
      type: 'paragraph',
      text: 'The form itself asks for the child’s name, class and roll or registration number, teaching days, days attended, percentage up to 1 January, the recommendation and the list of papers. That is from the form CBSE attached last session.[^3] Check your regional office’s mail for this year’s copy before you print.',
    },
    { type: 'heading', text: 'What about the other classes, and next year?' },
    {
      type: 'paragraph',
      text: 'For a class that still has school days left, the useful question is different: how many of those days must this child come? With 98 days present, 34 absent and 64 left, the year has 196 days, so the child needs 147. That leaves 49 of the 64 to attend, and 15 that can be missed.',
    },
    {
      type: 'tool',
      slug: 'attendance-recovery-planner',
      text: 'Type days present, days absent, days left and your school’s rule. It gives the days the child must come and prints one page for the family.',
    },
    {
      type: 'checklist',
      title: 'Four habits that make next January quiet',
      items: [
        'Ask for the leave letter and the doctor’s paper in the week of the absence. CBSE treats leave without a written request as unauthorised.[^1]',
        'On the last working day of each month, list every child below 80%.',
        'Warn those parents in writing by registered post, speed post or email, and keep the proof of delivery. CBSE asks for it.[^1]',
        'Keep the signed registers in one cupboard. CBSE can visit without notice.[^1]',
      ],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot the class register is marked on the phone, and staff see the children whose attendance is slipping, with the days behind each flag. The CBSE case itself is still prepared and sent by your office.',
      href: '/products/attendance-safety',
      label: 'See attendance',
    },
  ],
  hindiSummary: [
    '2027 की बोर्ड परीक्षा के लिए कक्षा 10 और 12 में कम से कम 75% हाज़िरी चाहिए। गिनती 1 जनवरी 2027 तक होगी।',
    'कम हाज़िरी वाले केस स्कूल को 7 जनवरी 2027 तक CBSE के क्षेत्रीय कार्यालय भेजने हैं। इसके बाद केस नहीं लिए जाएँगे।',
    'छूट 25% तक मिल सकती है, पर सिर्फ़ गंभीर कारण पर और पूरे कागज़ों के साथ।',
    'बीमारी के लिए सरकारी डॉक्टर का प्रमाण पत्र चाहिए, जो छुट्टी के सभी दिनों का हो।',
    'केस भेजने के बाद हाज़िरी बदली नहीं जा सकती, इसलिए रजिस्टर पहले दो बार जाँचें।',
  ],
  faqs: [
    {
      question: 'Does the 25% relaxation mean 50% attendance is enough?',
      answer: 'Do not tell a family that. CBSE may relax the rule in a genuine case, after looking at the papers. It is not a second pass mark, and a child with no accepted reason gets no relaxation at all.',
    },
    {
      question: 'Can the school refuse to send a case?',
      answer: 'The form lets the school mark a case as recommended or not recommended, and the Board decides. If you do not support a case, write the reason and tell the parents, so that nobody learns about it from a missing admit card.',
    },
    {
      question: 'A player has a match on a board exam date. Can the exam be moved?',
      answer: 'CBSE had a separate process for national and international sport and for international Olympiads. Schools had to apply by 31 December, with decisions expected by 15 January 2027. If you missed it, ask your regional office at once.',
    },
    {
      question: 'Do state boards follow the same dates?',
      answer: 'No. These dates are only for CBSE. Ask your own board for its rule and its last date.',
    },
  ],
  sources: [
    {
      label: 'CBSE attendance rules for Board Exams 2027, with the circular of 9 December 2026',
      publisher: 'StaffNews',
      url: 'https://www.staffnews.in/2026/12/cbse-attendance-rules-board-exams-2027.html',
      checkedOn: '2027-01-01',
    },
    {
      label: 'CBSE Board Exams 2027: guidelines on attendance shortage and on sports and Olympiad students',
      publisher: 'Careers360',
      url: 'https://news.careers360.com/cbse-board-exams-2027-guidelines-schools-75-percent-attendance-shortage-submission-sports-olympiad-students-exam-rescheduling-class-10-12',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Last session’s circular with the full procedure and the recommendation form, August 2025 (PDF)',
      publisher: 'CBSE',
      url: 'https://www.cbse.gov.in/cbsenew/documents/Strict_Compliance_attendance_Eligibility_05082025.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'This session’s circular, December 2026 (PDF, a scanned picture)',
      publisher: 'CBSE',
      url: 'https://www.cbse.gov.in/cbsenew/documents/Strict_Compliance_attendance_10122026.pdf',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'See who can still recover',
    text: 'For Classes 9 and 11 and every class below, work out the days each child still has to come.',
    href: '/free-tools/attendance-recovery-planner',
    label: 'Open the attendance planner',
  },
};
