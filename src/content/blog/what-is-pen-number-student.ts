import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'what-is-pen-number-student',
  title: 'What Is a PEN Number? How to Find Your Child’s',
  description:
    'PEN is the 11-digit number UDISE+ gives each school student. See the three papers it may be on, what to ask the school, and how it differs from an APAAR ID.',
  line: '11 digits, made by the school’s UDISE+ entry. Where to look.',
  keyword: 'how to find PEN number of student',
  topic: 'parents',
  audience: 'parents, and school office staff who are asked every day',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '11', label: 'digits, one child, for life' },
  answerFirst:
    'PEN is the Permanent Education Number, an 11-digit number that the government’s UDISE+ system gives a student when a school first enters the child’s details. Look on a recent report card, the transfer certificate or the APAAR card. If it is not there, ask the school office. Parents cannot search for it on any public website.',
  atAGlance: [
    { label: 'Full name', value: 'Permanent Education Number, also called Permanent Enrolment Number[^1][^3]' },
    { label: 'Length', value: '11 digits[^1][^3]' },
    { label: 'Who makes it', value: 'UDISE+, when a school first enters the child[^1]' },
    { label: 'Does it change?', value: 'No. It moves with the child across schools and states[^1]' },
    { label: 'Where to find it', value: 'Report card, TC, APAAR card, or the school office[^1]' },
    { label: 'Cost', value: 'There is nothing to apply for[^1]' },
  ],
  body: [
    { type: 'heading', text: 'Where do you look first?' },
    {
      type: 'steps',
      items: [
        { title: 'This year’s or last year’s report card', text: 'It may be printed near the admission number, marked PEN.[^1]' },
        { title: 'The transfer certificate', text: 'If your child has changed school recently, check the TC the old school gave you.[^1]' },
        { title: 'The APAAR card', text: 'If the child has one, it is in DigiLocker under issued documents.[^4] The APAAR number on it has 12 digits. That is not the PEN.' },
        { title: 'The school office', text: 'The office opens the student module of UDISE+ and reads the number out.[^1] It takes a minute once they have the name and date of birth.' },
      ],
    },
    { type: 'heading', text: 'What exactly should you ask the school?' },
    {
      type: 'message',
      title: 'Message to the class teacher or office',
      when: 'Send it privately, not in the class group.',
      en: 'Namaste,\nPlease share the PEN (the 11-digit UDISE+ number) of my child [name], Class [class and section], admission number [number], date of birth [dd-mm-yyyy].\n\nWe need it for [reason].\nPlease also tell me the name and date of birth as written in UDISE+, so that I can check them.\n[Your name and phone number]',
      hi: 'नमस्ते,\nकृपया मेरे बच्चे [नाम], कक्षा [कक्षा और सेक्शन], एडमिशन नंबर [नंबर], जन्म तिथि [dd-mm-yyyy] का PEN (UDISE+ का 11 अंकों का नंबर) बता दें।\n\nयह [कारण] के लिए चाहिए।\nसाथ में यह भी बताएँ कि UDISE+ में नाम और जन्म तिथि क्या लिखी है, ताकि मैं मिला लूँ।\n[आपका नाम और फ़ोन नंबर]',
    },
    {
      type: 'paragraph',
      text: 'The last line matters more than the number. If the name or date of birth is wrong there, the mistake follows the child to the next school. The school can [correct it with Form S03](/blog/udise-plus-name-date-of-birth-correction).',
    },
    { type: 'heading', text: 'PEN, APAAR, UDISE code: which number is which?' },
    {
      type: 'table',
      caption: 'Four numbers that get mixed up',
      columns: ['Number', 'Belongs to', 'Digits', 'Who gives it'],
      rows: [
        ['PEN', 'The child', '11', 'UDISE+, through the school[^1]'],
        ['APAAR ID', 'The child', '12', 'Made through the school after the parent’s consent. It needs a PEN first[^4]'],
        ['UDISE code', 'The school, not the child', '11', 'The education department[^3]'],
        ['Admission number', 'The child, in one school only', 'Any', 'The school’s own register'],
      ],
      note: 'The PEN and the school’s UDISE code both have 11 digits. If every child in the class has been given the same number, it is the school’s code.',
    },
    {
      type: 'callout',
      kind: 'limits',
      title: 'A website that offers to find the PEN from a name',
      text: 'The lookup is inside the school’s own login.[^1] A page that asks for your child’s Aadhaar number or an OTP to “show the PEN” is not doing that. Close it and ask the school.',
    },
    { type: 'heading', text: 'What if the school says there is no PEN?' },
    {
      type: 'table',
      caption: 'Why a child may not have one yet',
      columns: ['Situation', 'What happens next'],
      rows: [
        ['New admission in pre-primary or Class 1', 'The number is made when the school enters the child in UDISE+. Ask after the entry is done[^1]'],
        ['Came from another school that has not released the record', 'The child already has a PEN. The old school must finish the transfer in UDISE+, then the new one imports it[^1]'],
        ['Class 2 or above, and never entered anywhere', 'The school sends Form S02 with proof through the block office. This window is normally open from 1 July to 30 September[^2]'],
        ['Left school before 2022-23', 'Student records in UDISE+ began that year,[^2] so there may be no PEN at all. Ask your last school, and tell the college or office that is asking for it'],
      ],
    },
    {
      type: 'paragraph',
      text: 'A school must search for the child in the whole of UDISE+ before it makes a new record, because two PENs for one child cause trouble for years.[^2] If the office asks you for the old school’s name, that is the reason.',
    },
    { type: 'heading', text: 'For the school office: how do you stop the daily question?' },
    {
      type: 'checklist',
      title: 'Three small changes',
      items: [
        'Print the PEN on the report card and on every TC.',
        'Put a PEN column in the class list that teachers already have, so they can answer a parent themselves.',
        'When you give the number, show the parent the name and date of birth in UDISE+ and ask for a yes.',
      ],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot each child has one record for the office, and the student data check lists names and dates of birth that do not match. There is no connection to UDISE+: the school still types and reads the PEN there.',
      href: '/products/school-management',
      label: 'See school management',
    },
  ],
  hindiSummary: [
    'PEN 11 अंकों का नंबर है, जो UDISE+ हर छात्र को देता है। यह ज़िंदगी भर एक ही रहता है।',
    'पहले रिपोर्ट कार्ड, टीसी या APAAR कार्ड देखें। वहाँ न हो तो स्कूल ऑफ़िस से पूछें।',
    'अभिभावक इसे किसी सरकारी वेबसाइट पर नाम से नहीं खोज सकते। आधार या OTP माँगने वाली साइट से बचें।',
    'APAAR ID 12 अंकों की होती है और वह अलग नंबर है। UDISE कोड स्कूल का नंबर है, बच्चे का नहीं।',
    'नंबर लेते समय UDISE+ में लिखा नाम और जन्म तिथि भी मिला लें।',
  ],
  faqs: [
    {
      question: 'Some websites say PEN has 12 digits. Which is right?',
      answer: 'The UDISE+ correction form asks for the student’s 11-digit national ID. Twelve digits is the APAAR ID, and the two are often mixed up.',
    },
    {
      question: 'Is Aadhaar needed to get a PEN?',
      answer: 'The school can enter a child without Aadhaar. The UDISE+ procedure says Aadhaar, if available. Aadhaar matters later, if you choose to have an APAAR ID made.',
    },
    {
      question: 'Does the PEN change when we move to another state?',
      answer: 'No. The new school imports the same record, with the same number, after the old school releases it.',
    },
  ],
  sources: [
    {
      label: 'UDISE+ 2026-27: answers to the questions parents, teachers and school heads are asking',
      publisher: 'Education for All in India, 2026',
      url: 'https://educationforallinindia.com/udise-2026-27-answers-to-the-questions-parents-teachers-and-school-heads-are-actually-asking/',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Standard operating procedure for adding missing students in UDISE+ (PDF)',
      publisher: 'Ministry of Education, Department of School Education and Literacy, 2026',
      url: 'https://educationforallinindia.com/wp-content/uploads/2026/09/SoP_260911_122651_Standard-Operating-Procedure-SOP-UDISESOP101-1.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Frequently asked questions about UDISE and UDISE+',
      publisher: 'Education for All in India',
      url: 'https://educationforallinindia.com/frequently-asked-questions-faqs-about-udise-and-udiseplus/',
      checkedOn: '2027-01-01',
    },
    {
      label: 'APAAR: how the ID is made and what it needs',
      publisher: 'Ministry of Education',
      url: 'https://apaar.education.gov.in/',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Number found, but the name is wrong?',
    text: 'See which record to correct, the form the school fills and the message to send.',
    href: '/blog/udise-plus-name-date-of-birth-correction',
    label: 'Read how a correction is made',
  },
};
