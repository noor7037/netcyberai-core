import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'apaar-id-not-generated-what-to-fix',
  title: 'APAAR ID Not Generated? Why, and What to Fix First',
  description:
    'Five reasons an APAAR ID is not generated, in the order to check them: consent, PEN, name, date of birth and gender. With a message to send and who fixes what.',
  line: 'Five causes, checked in the right order, and who fixes each.',
  keyword: 'apaar id not generated name mismatch',
  topic: 'rules',
  audience: 'school offices, class teachers and parents',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '3', label: 'details must match Aadhaar' },
  answerFirst:
    'An APAAR ID usually fails because the child’s name, date of birth or gender in UDISE+ does not match Aadhaar. Check those 3 details letter by letter, correct whichever record is wrong, and let the school try again. Before that, make sure the parent has given consent and the child has a PEN. Without either, the ID cannot be made.',
  atAGlance: [
    { label: 'Most common cause', value: 'UDISE+ and Aadhaar do not match[^1][^2]' },
    { label: 'What must be there first', value: 'A PEN and, for a child, the parent’s consent[^1]' },
    { label: 'Who can make the ID', value: 'The school, in UDISE+. Parents cannot make it on a public website[^3]' },
    { label: 'Is it compulsory?', value: 'No. It is voluntary and needs consent[^4]' },
    { label: 'Helpline', value: '1800-889-3511, toll free[^4]' },
  ],
  body: [
    { type: 'heading', text: 'In what order should you check?' },
    {
      type: 'paragraph',
      text: 'Offices lose days correcting spellings for a child whose parent never signed the form. Go from the top, and stop at the first line that is not right.',
    },
    {
      type: 'table',
      caption: 'Five checks, top to bottom',
      columns: ['Check', 'If it is not right', 'Who acts'],
      rows: [
        ['1. Has the parent signed the consent form?', 'Ask once, with the form. If the answer is no, stop here and note it', 'Class teacher'],
        ['2. Does the child have a PEN in your school’s list?', 'Import the child from the old school, or have the record added through the block office', 'Office[^1]'],
        ['3. Is the name the same as on Aadhaar, letter by letter?', 'Find which record is wrong, then correct that one', 'School or family'],
        ['4. Is the date of birth the same?', 'Open the birth certificate before you change either', 'School or family'],
        ['5. Is the gender the same?', 'Nearly always a wrong tick in UDISE+. Use the same correction form', 'School'],
      ],
      note: 'The conditions come from the APAAR website.[^1] The order is our suggestion.',
    },
    { type: 'heading', text: 'What counts as a name mismatch?' },
    {
      type: 'paragraph',
      text: 'The ministry’s condition is short: the name in UDISE+ must match the name on Aadhaar.[^1] Compare the two printed papers with a ruler, not from the screen and not from how the family says the name.',
    },
    {
      type: 'table',
      caption: 'Differences the eye slides over',
      columns: ['Type of difference', 'How it looks', 'Start with'],
      rows: [
        ['Short form', 'Md. in one, Mohammad in the other', 'The birth certificate, for the full spelling'],
        ['Missing surname', 'One word in UDISE+, two on Aadhaar', 'The admission form the parent signed'],
        ['One letter', 'A double a or double e in one only', 'Aadhaar, if it matches the birth certificate'],
        ['Order', 'Surname first in one, last in the other', 'UDISE+, which is quicker to correct'],
        ['Title added', 'Kumari or Master typed as part of the name', 'UDISE+. Remove the title'],
        ['Space or full stop', 'Two names joined, or a dot after an initial', 'UDISE+. Copy Aadhaar exactly'],
      ],
      note: 'The right-hand column is our suggestion for where to look first. Proof decides, never convenience.',
    },
    {
      type: 'tool',
      slug: 'student-data-check',
      text: 'Does this comparison for a whole class: it separates spacing and capitals from real differences, and sorts children by what to fix first. Your list stays on your computer.',
    },
    { type: 'heading', text: 'Should you correct UDISE+ or Aadhaar?' },
    {
      type: 'comparison',
      title: 'Two different jobs, done by two different people',
      options: [
        {
          name: 'Correct UDISE+',
          bestFor: 'Aadhaar and the birth certificate agree',
          good: ['The school does it, the family only signs', 'One form for name, date of birth and gender'],
          watch: ['The block office has to approve', 'Our guide to [UDISE+ corrections](/blog/udise-plus-name-date-of-birth-correction) has the form and the letter'],
        },
        {
          name: 'Correct Aadhaar',
          bestFor: 'UDISE+ and the birth certificate agree',
          good: ['Helps the child everywhere, not only at school', 'The family can go without waiting for the school'],
          watch: ['Under 18, a date of birth change needs the birth certificate. A mark sheet alone is not enough[^5]', 'Keep the receipt, and tell the school when the new Aadhaar arrives'],
        },
      ],
    },
    {
      type: 'message',
      title: 'Message when Aadhaar is the one to correct',
      when: 'Send privately, after you have seen the birth certificate.',
      en: 'Dear parent,\nThe APAAR ID of [child’s name], Class [class], could not be made because Aadhaar and the school record do not match.\n\nBirth certificate and school: [value]\nAadhaar: [value]\n\nThe school record is right, so Aadhaar has to be corrected. Please take the original birth certificate to an Aadhaar centre. When the corrected Aadhaar comes, show it to the office and we will try again.\n\nThe child’s classes and exams go on as usual.\n[School name]',
      hi: 'प्रिय अभिभावक,\n[बच्चे का नाम], कक्षा [कक्षा], की APAAR ID नहीं बन पाई, क्योंकि आधार और स्कूल का रिकॉर्ड मेल नहीं खाता।\n\nजन्म प्रमाण पत्र और स्कूल में: [जानकारी]\nआधार में: [जानकारी]\n\nस्कूल का रिकॉर्ड सही है, इसलिए आधार में सुधार कराना होगा। असली जन्म प्रमाण पत्र लेकर आधार केंद्र जाएँ। नया आधार आने पर ऑफ़िस में दिखा दें, हम दोबारा कोशिश करेंगे।\n\nबच्चे की पढ़ाई और परीक्षा पहले की तरह चलती रहेगी।\n[स्कूल का नाम]',
    },
    { type: 'heading', text: 'What should you do after the correction?' },
    {
      type: 'steps',
      items: [
        { title: 'See it with your own eyes', text: 'Open the child in UDISE+ and read the name, date of birth and gender against the new proof.' },
        { title: 'Try again from the school login', text: 'If it fails, an error is shown. Correct the data and submit it again.[^2]' },
        { title: 'Check the status', text: 'The APAAR module in UDISE+ lists each child with the status. Families see the card in DigiLocker under issued documents.[^1]' },
        { title: 'Still stuck with matching details?', text: 'Write down the exact error, without any OTP or Aadhaar number, and call the helpline or email apaarsupport@ciet.nic.in.[^4]' },
      ],
    },
    { type: 'heading', text: 'What if the parent does not want an APAAR ID?' },
    {
      type: 'paragraph',
      text: 'Then nothing is broken, and there is nothing to fix. The government said again on 30 December 2026 that enrolment is voluntary. It counted 9,781 students whose IDs were not made because a parent or guardian did not consent.[^4] On 20 July 2026 the Supreme Court said that the consent form should let parents refuse, everywhere in India.[^6]',
    },
    {
      type: 'callout',
      kind: 'legal',
      title: 'No ID does not mean no admission',
      text: 'NCERT was quoted in April 2026 as saying that a child can still get admission without an APAAR ID.[^7] It is also optional in this year’s [CBSE Class 9 and 11 registration](/blog/cbse-class-9-11-registration-what-to-check). If an office insists on one, ask it to show the order in writing. This is information, not legal advice.',
    },
    {
      type: 'checklist',
      title: 'For the office: one line for each child without an ID',
      items: [
        'Consent: yes, no, or not yet answered, with the date.',
        'PEN seen in our list: yes or no.',
        'What differs: name, date of birth, gender.',
        'Who is correcting it: school or family, and since when.',
        'Date we tried again, and the result.',
      ],
    },
  ],
  hindiSummary: [
    'ज़्यादातर मामलों में APAAR ID इसलिए नहीं बनती कि UDISE+ और आधार में नाम, जन्म तिथि या लिंग अलग है।',
    'पहले देखें: अभिभावक की सहमति है या नहीं, और बच्चे का PEN है या नहीं।',
    'जो रिकॉर्ड गलत है, सिर्फ़ उसी को ठीक कराएँ। UDISE+ का सुधार स्कूल करता है, आधार का परिवार।',
    '18 साल से कम उम्र में आधार की जन्म तिथि बदलने के लिए जन्म प्रमाण पत्र ज़रूरी है।',
    'APAAR ID मर्ज़ी से बनती है। NCERT के अनुसार इसके बिना भी दाखिला मिल सकता है।',
  ],
  faqs: [
    {
      question: 'Can a parent generate the APAAR ID at home?',
      answer: 'No. For a school student it is made by the school, inside UDISE+. After that the family can see it in DigiLocker.',
    },
    {
      question: 'Will a failed APAAR ID stop my child’s exams?',
      answer: 'For CBSE Class 9 and 11 registration in 2026-27, the APAAR ID is optional. For another board, ask the school to show you the board’s circular.',
    },
    {
      question: 'How long after an Aadhaar correction can the school try again?',
      answer: 'We found no official number of days. Wait until the corrected Aadhaar can be downloaded, then ask the school to try.',
    },
  ],
  sources: [
    {
      label: 'APAAR: how the ID is made, conditions and status check',
      publisher: 'Ministry of Education',
      url: 'https://apaar.education.gov.in/',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Implementation of APAAR ID, with questions and answers (circular in Hindi, PDF)',
      publisher: 'CBSE, 24 January 2025',
      url: 'https://www.cbse.gov.in/cbsenew/documents/Circular_Implementation_APAAR_ID_24012025_HINDI.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'UDISE+ 2026-27: answers to the questions parents, teachers and school heads are asking',
      publisher: 'Education for All in India, 2026',
      url: 'https://educationforallinindia.com/udise-2026-27-answers-to-the-questions-parents-teachers-and-school-heads-are-actually-asking/',
      checkedOn: '2027-01-01',
    },
    {
      label: 'APAAR: voluntary enrolment, IDs by State and students without consent',
      publisher: 'Press Information Bureau, 30 December 2026',
      url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2357224',
      checkedOn: '2027-01-01',
    },
    {
      label: 'List of supporting documents for Aadhaar enrolment and update (PDF)',
      publisher: 'UIDAI list, hosted by the Government of Goa',
      url: 'https://www.dpse.goa.gov.in/list-of-Supporting-Document-for-Aadhaar-Enrolment-and-Update.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Order in Writ Petition (Civil) No. 832 of 2026 (PDF)',
      publisher: 'Supreme Court of India, 20 July 2026',
      url: 'https://api.sci.gov.in/supremecourt/2026/28929/28929_2026_1_12_72179_Order_20-Jul-2026.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'APAAR ID not mandatory for school admissions: NCERT clarification',
      publisher: 'Education for All in India, 20 April 2026',
      url: 'https://educationforallinindia.com/apaar-id-not-mandatory-for-school-admissions-ncert-clarification-parental-hardships-court-victory-revised-consent-form/',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Check a whole class in one go',
    text: 'Find every name, date of birth and gender that differs from Aadhaar, and print the letters.',
    href: '/free-tools/student-data-check',
    label: 'Open the student data check',
  },
};
