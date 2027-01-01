import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'school-capacity-and-section-planning',
  title: 'How Many Students Can a CBSE School Put in One Section?',
  description:
    'CBSE allows 40 students in a section, and 45 only for listed reasons. See what your room holds, how many sections your building allows, and a note to copy.',
  line: 'Forty, sometimes 45, and what your rooms and building allow.',
  keyword: 'CBSE students per section',
  topic: 'rules',
  audience: 'principals and owners of CBSE schools planning admissions',
  language: 'en',
  publishedOn: '2026-09-27',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '40', label: 'in a section, 45 at the most' },
  answerFirst:
    'A CBSE school should keep 40 students in a section. It may go up to 45 only for reasons CBSE lists, such as a parent’s transfer, and only in a classroom of at least 500 sq ft with 1 sq m for each child. Nobody may cross 45. The number of sections depends on the building’s built-up area.',
  atAGlance: [
    { label: 'Usual limit', value: '40 in each section[^1]' },
    { label: 'Highest, for listed reasons', value: '45, Classes 1 to 12[^2]' },
    { label: 'Smallest classroom', value: '8 m × 6 m, about 500 sq ft[^1]' },
    { label: 'Floor for each child', value: '1 sq m at least[^1]' },
    { label: 'How many sections in all', value: 'By certified built-up area, about 3 for each 400 sq m[^3][^4]' },
  ],
  body: [
    { type: 'heading', text: 'When can you admit the 41st child?' },
    {
      type: 'paragraph',
      text: 'CBSE’s circular of 21 July 2025 lists the cases. Outside this list the answer at the counter is no, however good the family is.[^2]',
    },
    {
      type: 'table',
      caption: 'Reasons that allow 41 to 45, and the proof to keep',
      columns: ['Reason in the circular', 'Proof we suggest for the file'],
      rows: [
        ['Parent transferred, in defence, government, PSU or private service', 'Transfer order or the employer’s letter'],
        ['Essential repeat: the child must repeat the class', 'Last report card'],
        ['Repeating to improve performance', 'Request from the parent, and the result'],
        ['Serious medical condition', 'Doctor’s papers'],
        ['Shifting from a hostel', 'Letter from the hostel or the last school'],
      ],
      note: 'The reasons are from CBSE’s circular.[^2] The proof column is our suggestion, so that an inspection finds an answer in the file.',
    },
    {
      type: 'paragraph',
      text: 'The reason must be written down: in the Admission and Withdrawal Register for every class, on the OASIS portal, and for Classes 9 to 12 also on the portal at the time of registration.[^2] Write it the day you admit, not in the week of inspection.',
    },
    {
      type: 'paragraph',
      text: 'You may remember a different rule for the senior classes. In September 2024 CBSE let Classes 9 to 12 take up to 45.[^7] The July 2025 circular is newer and treats Classes 1 to 12 alike.[^2]',
    },
    {
      type: 'notice',
      title: 'Note for the file when a section goes above 40',
      subject: 'Admission above 40, Class [class] section [section]',
      body: [
        '[Child’s name], admission number [number], was admitted on [date]. The section now has [41 to 45] students.',
        'Reason allowed by CBSE Circular 11/2025: [parent’s transfer / essential repeat / improvement / medical / shifting from hostel]. Proof attached: [paper and its date].',
        'Classroom [number] measures [area] sq ft, which gives every child at least 1 sq m. The reason is entered in the Admission and Withdrawal Register on page [page] and on OASIS on [date].',
      ],
      signoff: ['[Name]', 'Principal', '[Date]'],
    },
    { type: 'heading', text: 'How many children does your classroom hold?' },
    {
      type: 'paragraph',
      text: 'Take a tape to one ordinary room. Length × width in feet, divided by 10.76, gives square metres. CBSE’s floor norm is one square metre a child.[^1] But almirahs, the teacher’s table and the walking space take their part too, so the “after furniture” figure keeps 15 out of every 100 sq ft free.',
    },
    {
      type: 'table',
      caption: 'Common room sizes',
      columns: ['Room', 'Area', 'Children at 1 sq m', 'After furniture', 'Plan for'],
      rows: [
        ['20 × 20 ft', '400 sq ft, 37.2 sq m', '37', '31', 'Too small for CBSE’s minimum'],
        ['25 × 20 ft', '500 sq ft, 46.5 sq m', '46', '39', '39'],
        ['8 × 6 m', '48 sq m', '48', '40', '40'],
        ['24 × 22 ft', '528 sq ft, 49.1 sq m', '49', '41', '40'],
        ['30 × 20 ft', '600 sq ft, 55.7 sq m', '55', '47', '40, the section limit decides'],
      ],
      note: 'The minimum room and the 1 sq m are CBSE’s.[^1] The furniture share is our working figure. Change it to what you see in your own room.',
    },
    { type: 'heading', text: 'What does one extra child cost?' },
    {
      type: 'paragraph',
      text: 'This is the sum that is easy to miss in March. Sections grow in jumps. The 80th child in a class costs almost nothing. The 81st costs a room, a class teacher and 48 periods a week.',
    },
    {
      type: 'example',
      title: 'Example: five classes, and five children too many',
      given: [
        { label: 'Class 1', value: '78 students, 2 sections' },
        { label: 'Class 2', value: '84 students, 3 sections' },
        { label: 'Class 3', value: '41 students, 2 sections' },
        { label: 'Class 4', value: '40 students, 1 section' },
        { label: 'Class 5', value: '75 students, 2 sections' },
      ],
      lines: [
        { text: 'Sections needed at 40 each', sum: '2 + 3 + 2 + 1 + 2 = 10' },
        { text: 'Teachers, at 48 periods a section and 30 a teacher', sum: '10 × 48 ÷ 30 = 16' },
        { text: 'If Class 2 stops at 80 and Class 3 at 40', sum: '2 + 2 + 1 + 1 + 2 = 8 sections' },
        { text: 'Teachers then', sum: '8 × 48 ÷ 30 = 12.8, so 13' },
      ],
      result: 'Five children decide two rooms and three teachers.',
      note: 'The school is an example. So before admissions open, mark the classes that are close to 40, 80 or 120, and decide there whether you fill a new section properly or stop.',
    },
    {
      type: 'tool',
      slug: 'school-capacity-planner',
      text: 'Type your rooms, one room’s size and the students in each class. It gives safe seats, sections and teachers, and warns you where a class has just crossed the line.',
    },
    { type: 'heading', text: 'How many sections may the whole school run?' },
    {
      type: 'paragraph',
      text: 'Since 31 July 2025 CBSE fixes this by the size of the building, not of the land.[^4] On 25 February 2026 it changed the measure once more, from carpet area to built-up area.[^3] If your certificate says carpet area, it is from the older rule.',
    },
    {
      type: 'list',
      items: [
        '**The measure:** total built-up area, certified by the local body or a licensed architect.[^3]',
        '**The step:** 3 more sections for each extra 400 sq m.[^3] One report gives 42 sections as the limit at 5,400 sq m.[^4]',
        '**The least:** 1,000 sq m for a branch school, 1,400 for middle and secondary, 1,800 for senior secondary.[^3]',
        '**Classes 9 and 10 together** can have at most one fourth of all sections, and so can Classes 11 and 12.[^4]',
      ],
    },
    {
      type: 'callout',
      kind: 'limits',
      title: 'Read Appendix V before you sign for a new floor',
      text: 'The full table is in CBSE’s circular 06/2026, on the SARAS page.[^5] It is a scanned picture and we could not read it, so we give only what two reports say. Your regional office can tell you the number for your building, and when the next window to apply for more sections opens.',
    },
    { type: 'heading', text: 'Is the limit different if you are not a CBSE school?' },
    {
      type: 'paragraph',
      text: 'For Classes 1 to 8 the Right to Education Act counts children for each teacher, whatever the board: 30 in primary classes and 35 in upper primary.[^6] State boards also have their own room and section rules. Ask for the one that gave you recognition.',
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot the office keeps classes, sections, students and enquiries in one place, so the strength of a section is in front of you before you say yes to a family.',
      href: '/solutions/admissions',
      label: 'See admissions',
    },
  ],
  hindiSummary: [
    'CBSE स्कूल में एक सेक्शन में 40 छात्र रखें। 45 तक सिर्फ़ CBSE के बताए कारणों पर जा सकते हैं, उससे ऊपर कभी नहीं।',
    'कमरा कम से कम 500 वर्ग फुट का हो और हर बच्चे के लिए कम से कम 1 वर्ग मीटर जगह हो।',
    '40 से ऊपर दाखिले का कारण दाखिला रजिस्टर में और OASIS पोर्टल पर लिखें।',
    'पूरे स्कूल में कितने सेक्शन चलेंगे, यह इमारत के निर्मित क्षेत्र से तय होता है, ज़मीन से नहीं।',
    '81वाँ बच्चा एक नया सेक्शन, एक कमरा और नए टीचर माँगता है। दाखिले से पहले यह हिसाब कर लें।',
  ],
  faqs: [
    {
      question: 'Can a small classroom of 400 sq ft have 40 students?',
      answer: 'Not in a CBSE school. The room is below the minimum size, and 400 sq ft is about 37 sq m, so it does not give 40 children one square metre each.',
    },
    {
      question: 'Do children admitted under RTE count in the 40?',
      answer: 'They sit in the same section and use the same room, so count them. Plan their seats first in the entry class, and then announce the rest.',
    },
  ],
  sources: [
    {
      label: 'Infrastructure norms for schools seeking affiliation',
      publisher: 'CBSE',
      url: 'https://cbse.gov.in/cbsenew/infra.html',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Circular 11/2025: exemption from the section strength limit, with its text',
      publisher: 'StaffNews, July 2025',
      url: 'https://www.staffnews.in/2025/07/guidelines-for-exemption-to-schools-from-section-strength-limit.html',
      checkedOn: '2027-01-01',
    },
    {
      label: 'CBSE amendment of 25 February 2026 to Appendix V: built-up area and sections',
      publisher: 'TeamLease RegTech',
      url: 'https://teamleaseregtech.com/updates/article/53433/cbse-issued-the-amendment-in-appendix-v-under-the-chapter-3-of-the-affiliation-bye-laws-2018/',
      checkedOn: '2027-01-01',
    },
    {
      label: 'CBSE revises affiliation bye-laws, caps school sections based on built-up area',
      publisher: 'Careers360',
      url: 'https://news.careers360.com/cbse-revises-affiliation-bye-laws-caps-school-building-infrastructure-sections-based-on-built-up-area-classes-9-12-bal-vatika',
      checkedOn: '2027-01-01',
    },
    {
      label: 'SARAS circulars of 2026, with circular 06/2026 on Appendix V',
      publisher: 'CBSE',
      url: 'https://saras.cbse.gov.in/SARAS/Home/Circulars',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Student-teacher ratio under the RTE Act (PDF)',
      publisher: 'Department of School Education and Literacy',
      url: 'https://dsel.education.gov.in/sites/default/files/update/Student-Teacher-Ratio.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Re-aligning of student strength to 40 per section applicable only for Classes 1 to 8: CBSE',
      publisher: 'Careers360, 17 September 2024',
      url: 'https://news.careers360.com/cbse-clarifies-re-aligning-of-student-strength-40-per-section-applicable-only-for-classes-1-8',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Count your sections before you promise a seat',
    text: 'Three boxes and your class list. See where one more child means one more room.',
    href: '/free-tools/school-capacity-planner',
    label: 'Open the seats planner',
  },
};
