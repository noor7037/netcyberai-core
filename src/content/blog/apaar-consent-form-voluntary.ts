import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'apaar-consent-form-voluntary',
  title: 'APAAR Is Voluntary: Should You Sign the Consent Form?',
  description:
    'APAAR ID is voluntary and the consent form must let you say no. What you agree to if you sign, what happens if you do not, and letters for parents and schools.',
  line: 'What you agree to, what happens if you refuse, and letters for both.',
  keyword: 'apaar id mandatory or voluntary',
  topic: 'rules',
  audience: 'parents and principals',
  language: 'en',
  publishedOn: '2027-01-01',
  updatedOn: '2027-01-02',
  factsCheckedOn: '2027-01-02',
  cover: { figure: 'Yes/No', label: 'the form must offer both' },
  answerFirst:
    'You may sign or refuse. The government said on 30 December 2026 that APAAR is voluntary and based on consent, and in July 2026 the Supreme Court directed that the form must let parents refuse. Sign if you want one digital record of results and agree to your child’s Aadhaar details being shared for it. Otherwise say no in writing.',
  atAGlance: [
    { label: 'Compulsory?', value: 'No. Voluntary, and for a child the parent must consent[^1]' },
    { label: 'May you refuse?', value: 'Yes. The form must give you that choice, across India[^2]' },
    { label: 'Parents who said no', value: '9,781 students had no ID for this reason, by December 2026[^1]' },
    { label: 'CBSE Class 9 and 11 registration', value: 'APAAR ID is optional for 2026-27[^3]' },
    { label: 'If you change your mind', value: 'The form says consent can be withdrawn at any time[^4]' },
  ],
  body: [
    { type: 'heading', text: 'Why do old pages say it is compulsory?' },
    {
      type: 'paragraph',
      text: 'Because the answer moved in 2026. In February a newspaper reported that CBSE would make the ID compulsory for registration in Classes 9 and 11.[^5] In July the Supreme Court gave its order. In December CBSE’s own registration notice for those classes called the ID optional.[^3] If a page or a WhatsApp forward does not carry a date after July 2026, do not rely on it.',
    },
    {
      type: 'timeline',
      title: 'How it became a real choice',
      points: [
        { date: '12 December 2025', label: 'Orissa High Court', detail: 'Says that being able to withdraw later is not the same as being able to refuse at the start.[^6][^7]' },
        { date: '20 July 2026', label: 'Supreme Court', detail: 'Applies that direction to the whole country. Data must be handled under the data protection law and not passed to private parties except as the law allows.[^2]', highlight: true },
        { date: 'December 2026', label: 'CBSE registration notice', detail: 'APAAR ID optional for Classes 9 and 11.[^3]' },
        { date: '30 December 2026', label: 'Government in the Rajya Sabha', detail: 'Repeats that enrolment is voluntary and consent based.[^1]' },
      ],
    },
    { type: 'heading', text: 'What exactly do you agree to if you sign?' },
    {
      type: 'paragraph',
      text: 'Read the form your school gives you, because there is more than one version. The ministry revised the form after the Orissa order.[^6] In the copy we read, a parent ticks one of two choices, “I consent” or “I do not consent (opt-out)”. It also says that refusing will not affect the child’s admission, promotion or access to government benefits.[^8] An older form, still on some school websites, has no box for no. It asks for the following.[^4]',
    },
    {
      type: 'table',
      caption: 'The older form, in plain words',
      columns: ['What the form says', 'What it means at home'],
      rows: [
        ['You share the child’s Aadhaar number and details with the ministry', 'The name, date of birth and gender must match Aadhaar, or the ID will not be made'],
        ['An APAAR ID is made and a DigiLocker account opened', 'Marksheets and certificates can be placed there. Keep the login yourself, not with the school'],
        ['Name, address, age, photo and more may be shared with bodies named on the form', 'It lists UDISE+, scholarship schemes, other institutions and recruitment agencies'],
        ['It is kept confidential, except as the law requires', 'The Supreme Court has now said the same in stronger words[^2]'],
        ['You can withdraw at any time', 'What has already been done with the data stays done'],
      ],
      note: 'From the copy of the form on one school’s website, dated 2025.[^4] It says the child’s Aadhaar in one line and “my Aadhaar” in another, so ask the school whose number it wants. The revised form asks for the child’s.[^8]',
    },
    { type: 'heading', text: 'Should you say yes or no?' },
    {
      type: 'comparison',
      title: 'Both are fair answers',
      options: [
        {
          name: 'Saying yes',
          bestFor: 'A child who may change schools or states, or is near Class 10 or college',
          good: ['One number for records from school to college', 'Certificates can be fetched later without visiting the old school'],
          watch: ['Aadhaar details must be right first', 'Ask which form you are signing, and keep a photo of it'],
        },
        {
          name: 'Saying no, or not yet',
          bestFor: 'Parents who do not want to share Aadhaar details, or whose papers have a mistake',
          good: ['The child’s studies go on as before', 'You can say yes in a later year'],
          watch: ['Say it in writing, so that the school can close the entry and stop asking'],
        },
      ],
    },
    { type: 'heading', text: 'Can the school refuse admission or an exam form?' },
    {
      type: 'paragraph',
      text: 'NCERT was reported in April 2026 as saying that a child can still get admission without an APAAR ID.[^6] The revised form says so itself.[^8] For CBSE’s Class 9 and 11 registration the notice itself makes it optional.[^3] We could not check every state board and every scholarship. If someone says that a certain form needs it, ask to see the line in the rule. Then write to the helpline the government has given: 1800-889-3511, or apaarsupport@ciet.nic.in.[^1]',
    },
    {
      type: 'notice',
      title: 'Letter from a parent who does not consent',
      to: 'To the Principal, [school name]',
      subject: 'Subject: APAAR ID for [child’s name], Class [class], admission no. [number]',
      body: [
        'I have read the consent form for the APAAR ID. I do not give my consent for my child at this time. Please do not share my child’s Aadhaar number or details for this purpose.',
        'I understand that the enrolment is voluntary. If I decide otherwise later, I will give the signed form to the school.',
        'Please record this answer and give me a stamped copy of this letter.',
      ],
      signoff: ['[Parent’s name and signature]', '[Phone number]', '[Date]'],
    },
    { type: 'heading', text: 'What should a school do differently now?' },
    {
      type: 'checklist',
      title: 'For the principal and class teachers',
      items: [
        'Use only a form that has **both** choices, and throw away the old copies.',
        'Ask once, with a date to reply. One reminder is enough. Do not ask in front of the class.',
        'Write down three answers: **yes, no, no reply**. Treat “no reply” as no.',
        'Never fill the form for a parent, and never tick for a whole class.',
        'Do not link it to admission, results, uniform, trips or any exam.',
        'If a target comes from above, send the count of yes, no and no reply. Do not send pressure to families.',
        'When a parent withdraws, note the date and ask the block office how to record it.',
      ],
    },
    {
      type: 'message',
      title: 'Message from the school, without pressure',
      when: 'Once, to the parents of children who have no APAAR ID.',
      en: 'Dear parent,\nThe government offers each student an APAAR ID, one number for school and college records. It is voluntary.\n\nThe form is with your child’s class teacher. Please tick “I give consent” or “I do not give consent”, sign and return it by [date]. Both answers are fine, and your child’s studies and exams in our school will not change.\n\nQuestions? Call [name] on [number].\n[School name]',
      hi: 'प्रिय अभिभावक,\nसरकार हर छात्र को APAAR ID देती है, यानी स्कूल और कॉलेज के रिकॉर्ड के लिए एक नंबर। यह स्वैच्छिक है, ज़रूरी नहीं।\n\nफॉर्म क्लास टीचर के पास है। “सहमति देता / देती हूँ” या “सहमति नहीं देता / देती” पर निशान लगाकर [तारीख] तक लौटा दें। दोनों जवाब ठीक हैं। इससे हमारे स्कूल में बच्चे की पढ़ाई और परीक्षा पर कोई असर नहीं पड़ेगा।\n\nकुछ पूछना हो तो [नाम] को [नंबर] पर फ़ोन करें।\n[स्कूल का नाम]',
    },
    {
      type: 'callout',
      kind: 'legal',
      title: 'General information, not legal advice',
      text: 'The Supreme Court allowed the government to come back for a clarification,[^2] so the form or the process can still change. A school with a doubt should ask its lawyer or its CBSE regional office. A parent can ask the helpline, the District Education Officer or the legal aid office at the district court.',
    },
    {
      type: 'tool',
      slug: 'student-data-check',
      text: 'For families who say yes: compares the name, date of birth and gender in the school’s list with Aadhaar before the ID is tried, so that it does not fail. The list stays on your computer.',
    },
  ],
  hindiSummary: [
    'APAAR ID ज़रूरी नहीं है। सरकार ने 30 दिसंबर 2026 को फिर कहा कि यह स्वैच्छिक है।',
    'सुप्रीम कोर्ट ने 20 जुलाई 2026 को कहा कि फॉर्म में “नहीं” कहने का विकल्प होना चाहिए, पूरे देश में।',
    'नए फॉर्म में हाँ और नहीं दोनों के खाने हैं। उसमें लिखा है कि मना करने से दाखिले, अगली कक्षा या सरकारी लाभ पर असर नहीं पड़ेगा।',
    'मना करना हो तो लिखित में दें और मुहर लगी कॉपी रखें।',
    'CBSE की कक्षा 9 और 11 के रजिस्ट्रेशन में 2026-27 के लिए APAAR ID वैकल्पिक है।',
    'हाँ करें तो पहले आधार में नाम, जन्म तिथि और लिंग मिला लें। फॉर्म की फ़ोटो अपने पास रखें।',
  ],
  faqs: [
    {
      question: 'Is APAAR the same as Aadhaar or PEN?',
      answer: 'No. Aadhaar is issued by UIDAI to residents. The PEN is the number a child gets in UDISE+ through the school. APAAR is a 12-digit ID for academic records, made with the parent’s consent, and it uses Aadhaar details to match the child.',
    },
    {
      question: 'I already signed the old form. Can I withdraw?',
      answer: 'The form says that you can withdraw your consent at any time, and that what was already done is not undone. Write to the school with the date and ask for a stamped copy. The revised form adds an address for it, the support email given above. Ask there what happens to an ID that is already made, because we did not find a clear published process.',
    },
    {
      question: 'Our child turned 18. Who signs?',
      answer: 'The government’s reply says a parent’s or guardian’s consent is needed for school students. Ask your school for the form meant for an adult student.',
    },
  ],
  sources: [
    {
      label: 'Parliament question: APAAR IDs, consent and students who opted out',
      publisher: 'Ministry of Education, PIB, 30 December 2026',
      url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2357224',
      checkedOn: '2027-01-02',
    },
    {
      label: 'Abhishek Baxi v. Union of India, W.P.(C) 832/2026 (order, PDF)',
      publisher: 'Supreme Court of India, 20 July 2026',
      url: 'https://api.sci.gov.in/supremecourt/2026/28929/28929_2026_1_12_72179_Order_20-Jul-2026.pdf',
      checkedOn: '2027-01-02',
    },
    {
      label: 'Registration of students for Classes IX and XI, 2026-27 (notification, PDF)',
      publisher: 'CBSE, December 2026',
      url: 'https://www.cbse.gov.in/cbsenew/documents/Notification_Class_IX_XI_Registration_26_24122026.pdf',
      checkedOn: '2027-01-02',
    },
    {
      label: 'Consent form for APAAR, as given to parents (PDF)',
      publisher: 'A Sainik School’s website, 2025',
      url: 'https://www.sainikhindi.wengvotech.com.sainikschooltvm.edu.in/uploads/notification/CONSENT%20FORM%20FOR%20APAAR_1756722379.pdf',
      checkedOn: '2027-01-02',
    },
    {
      label: 'CBSE overhauls school evaluation, mandates APAAR ID',
      publisher: 'The Tribune, February 2026',
      url: 'https://www.tribuneindia.com/news/delhi/cbse-overhauls-school-evaluation-mandates-apaar-id/',
      checkedOn: '2027-01-02',
    },
    {
      label: 'APAAR ID not mandatory for admissions: NCERT clarification and the revised consent form',
      publisher: 'Education for All in India, April 2026',
      url: 'https://educationforallinindia.com/apaar-id-not-mandatory-for-school-admissions-ncert-clarification-parental-hardships-court-victory-revised-consent-form/',
      checkedOn: '2027-01-02',
    },
    {
      label: 'Supreme Court on an opt-out choice in APAAR consent forms',
      publisher: 'LiveLaw, 20 July 2026',
      url: 'https://www.livelaw.in/top-stories/will-ask-cbse-to-give-opt-out-option-in-apaar-consent-forms-for-students-supreme-court-in-plea-against-aadhaar-linkage-541982',
      checkedOn: '2027-01-02',
    },
    {
      label: 'Parental consent or refusal form for APAAR ID (revised form, PDF)',
      publisher: 'Ministry of Education form, copy at Education for All in India, April 2026',
      url: 'https://educationforallinindia.com/wp-content/uploads/2026/04/new-revised-APAAR-ID-parents-consent-form-ministry-of-education.pdf',
      checkedOn: '2027-01-02',
    },
  ],
  nextStep: {
    title: 'Said yes, and the ID was not made?',
    text: 'Most failures are a name, date of birth or gender that does not match. See what to fix first.',
    href: '/blog/apaar-id-not-generated-what-to-fix',
    label: 'Read the fix list',
  },
};
