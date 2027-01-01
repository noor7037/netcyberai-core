import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'duplicate-transfer-certificate-lost-tc',
  title: 'Lost TC? How to Get a Duplicate Transfer Certificate',
  description:
    'Only the school that gave the TC can give a duplicate. Copy the application and the statement of loss, see what CBSE and Kerala rules say, and what to carry.',
  line: 'Who gives it, what to carry and an application to copy.',
  keyword: 'duplicate transfer certificate from school',
  topic: 'records',
  audience: 'parents, former students and the school office',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: 'TC', label: 'the same record, issued again' },
  answerFirst:
    'Apply in writing to the head of the school that issued the original TC. Give your name, admission number or year, the class you left and how the TC was lost. If the head is satisfied that the original is lost, the school issues a copy marked Duplicate. Rules on supporting papers differ by board and State, so ask first.',
  atAGlance: [
    { label: 'Who gives it', value: 'The head of the school that issued the original[^1]' },
    { label: 'What makes it valid', value: 'It must be clearly marked Duplicate[^1][^2]' },
    { label: 'CBSE schools', value: 'The head must be satisfied that the original is lost[^1]' },
    { label: 'Proof of loss', value: 'Differs. Kerala asks for a certificate from a listed person, such as a Gazetted Officer[^2]' },
    { label: 'Lost the Class 10 or 12 certificate?', value: 'That is the board’s job, not the school’s[^3]' },
  ],
  body: [
    { type: 'heading', text: 'What should you do today?' },
    {
      type: 'steps',
      items: [
        { title: 'Look for a photo or photocopy', text: 'Search your phone, email and the admission file of the next school or college. Even a blurred photo gives the TC number and date, and the office can find the entry in minutes.' },
        { title: 'Ask the next school before you ask the old one', text: 'If you already took admission with it, the original may be sitting in their file. Ask for an attested copy. It may be all you need.' },
        { title: 'Call the old school', text: 'Ask three things: which papers they want, whether there is a fee, and on which day the principal signs.' },
        { title: 'Give the application by hand and keep a stamped copy', text: 'The letter is below. Write a phone number that you will still have next month.' },
      ],
    },
    {
      type: 'notice',
      title: 'Application for a duplicate TC',
      to: 'To the Principal, [School name and address]',
      subject: 'Subject: Request for a duplicate transfer certificate',
      body: [
        'I, [name], son or daughter of [parent’s name], studied in your school from [year] to [year]. I left from Class [class]. My admission number was [number, if you know it] and my date of birth is [dd-mm-yyyy].',
        'The school gave me a transfer certificate, number [number, if you know it], dated [date or year]. It has been lost [while shifting house, in travel, or other reason] and I could not find it after a full search.',
        'I need it for [admission, job or other reason]. I request you to issue a duplicate transfer certificate. If I find the original, I will return it to the school.',
        'I attach a copy of my identity proof, [my last report card or the old photocopy of the TC] and my statement of loss.',
      ],
      signoff: ['[Signature and name]', '[Phone number and address]', '[Date]'],
    },
    { type: 'heading', text: 'Do you need a police report or an affidavit?' },
    {
      type: 'paragraph',
      text: 'Not by every rule. Ask before you spend money on stamp paper. We read two rules, and they ask for different things.',
    },
    {
      type: 'table',
      caption: 'What two official rules say',
      columns: ['Rule', 'When a duplicate is given', 'Proof', 'Fee', 'Marking'],
      rows: [
        ['CBSE bye-laws on admission[^1]', 'The original is lost', 'The head of the school must be satisfied', 'None named in the rule', 'Marked as a duplicate'],
        ['Kerala Education Rules, rule 22[^2]', 'Lost, or damaged beyond use', 'Certificate from a Gazetted Officer, the president of a local body, an MLA or an MP', 'One rupee, by chalan', 'Clearly marked Duplicate'],
      ],
      note: 'Other boards and States have their own rules. We could not find a police report named in either of these two. A school may still ask for one.',
    },
    {
      type: 'notice',
      title: 'Statement of loss, if the school accepts a plain one',
      subject: 'Statement about a lost transfer certificate',
      body: [
        'I, [name], of [address], state that the original transfer certificate given to me by [school name] in [year] has been lost.',
        'I have not given it to anyone as security and have not used it for any admission other than [school or college, or none].',
        'If the original is found, I will return it to the school and will not use both.',
      ],
      signoff: ['[Signature and name]', '[Parent’s signature, if the student is under 18]', '[Place and date]'],
    },
    { type: 'heading', text: 'What if the school has closed or changed its name?' },
    {
      type: 'paragraph',
      text: 'A new name does not matter: the same management holds the old register. If the school has really closed, go to the District Education Office with your application, and ask in writing where the admission and withdrawal register went. For a board school, also write to the board’s regional office. Take every old paper you have, because someone must find your line in a register from its year and class.',
    },
    { type: 'heading', text: 'Is it really the TC that you have lost?' },
    {
      type: 'table',
      caption: 'Four papers, four offices',
      columns: ['Lost paper', 'Ask', 'Good to know'],
      rows: [
        ['Transfer or school leaving certificate', 'The school that issued it', 'This guide'],
        ['Class 10 or 12 pass certificate', 'The board', 'CBSE’s published bye-law asks for its form, a fee, an affidavit before a magistrate and a newspaper notice[^3]'],
        ['Migration certificate', 'The board', 'Colleges sometimes say TC when they mean this one. Read the admission list again'],
        ['Report card of an earlier class', 'The school', 'Often a signed copy is enough'],
      ],
      note: 'The CBSE bye-law copy we read is in its archive. Check the board’s current form before you pay.',
    },
    { type: 'heading', text: 'What should the school office do when such a letter comes?' },
    {
      type: 'checklist',
      title: 'Before the principal signs',
      items: [
        'Find the student in the Admission and Withdrawal Register. The register decides, not the applicant’s memory.',
        'Find the old TC number and date in the issue register or counterfoil.',
        'Check the identity proof. If someone else has come, ask for a signed authority letter.',
        'Copy the original entries exactly. Conduct, dates and class stay as they were.',
        'Write **Duplicate** at the top, with the original TC number and date and today’s date of issue.',
        'Note it in the issue register: who took it, when, and why.',
      ],
    },
    {
      type: 'callout',
      kind: 'tip',
      title: 'A mistake in the old TC is a different request',
      text: 'A duplicate repeats the original. If the name or date of birth was wrong on it, ask for a correction with proof. Do not let it be changed quietly in the copy.',
    },
    {
      type: 'tool',
      slug: 'transfer-certificate-generator',
      text: 'For the office: type the entries from the register and print a clean TC with the date of birth in words. Write Duplicate and the original number by hand, or with the school’s stamp, before signing.',
    },
    { type: 'heading', text: 'Can a child be refused admission while you wait?' },
    {
      type: 'paragraph',
      text: 'For elementary classes, section 5 of the RTE Act says that a delay in producing the TC is not a reason to delay or deny admission.[^4] The right to transfer in that section is to government and aided schools. Show the new school your stamped application, and ask for the last date by which it needs the paper.',
    },
    {
      type: 'message',
      title: 'Message to the new school while you wait',
      en: 'Dear [school name],\nThe original TC of [student’s name], Class [class], has been lost. We applied to [old school] for a duplicate on [date]. A stamped copy of the application is attached.\n\nPlease keep the admission open and tell us the last date for giving the TC.\n[Parent’s name and phone number]',
      hi: 'नमस्ते,\n[छात्र का नाम], कक्षा [कक्षा], की असली टीसी खो गई है। [तारीख] को हमने [पुराने स्कूल] में डुप्लीकेट टीसी के लिए आवेदन दे दिया है। मुहर लगी कॉपी साथ भेज रहे हैं।\n\nकृपया एडमिशन न रोकें और बताएँ कि टीसी किस तारीख तक देनी है।\n[अभिभावक का नाम और फ़ोन नंबर]',
    },
  ],
  hindiSummary: [
    'डुप्लीकेट टीसी वही स्कूल देता है जिसने असली टीसी दी थी। प्रिंसिपल को लिखित आवेदन दें।',
    'पहले फ़ोन, ईमेल और अगले स्कूल की फ़ाइल में पुरानी कॉपी ढूँढें। टीसी नंबर मिल जाए तो काम जल्दी होगा।',
    'नई कॉपी पर Duplicate लिखा होना चाहिए।',
    'FIR या शपथ पत्र हर जगह ज़रूरी नहीं है। पैसे खर्च करने से पहले स्कूल से पूछ लें।',
    '10वीं या 12वीं का सर्टिफिकेट खोया है तो बोर्ड से मिलेगा, स्कूल से नहीं।',
  ],
  faqs: [
    {
      question: 'Can I get a duplicate TC after ten years?',
      answer: 'Neither of the two rules we read sets a time limit. What decides it is whether the school still has the register, so give the years and the class as exactly as you can.',
    },
    {
      question: 'Can someone else collect it for me?',
      answer: 'That is the school’s decision. Send a signed letter naming the person, with a copy of your identity proof and theirs, and call before they go.',
    },
  ],
  sources: [
    {
      label: 'Examination bye-laws: admission of students, including transfer certificates',
      publisher: 'CBSE',
      url: 'https://www.cbse.gov.in/cbsenew/admission.html',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Kerala Education Rules, 1959, chapter VI, rules 17 to 22 (PDF)',
      publisher: 'Government of Kerala',
      url: 'https://sanchitha.lsgkerala.gov.in/sites/default/files/KER_Rule_1959_1.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Examination bye-laws (archive): certificates and duplicates (PDF)',
      publisher: 'CBSE',
      url: 'https://www.cbse.gov.in/cbsenew/Exambylaws_archive/CERTIFICATION.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Right of Children to Free and Compulsory Education Act, 2009, section 5',
      publisher: 'AdvocateKhoj, text of the Act',
      url: 'https://www.advocatekhoj.com/library/bareacts/rightofchildrentofree/5.php',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Print the duplicate from the register entry',
    text: 'A clean A4 transfer certificate, in English or in Hindi and English. Free, and nothing is uploaded.',
    href: '/free-tools/transfer-certificate-generator',
    label: 'Open the TC generator',
  },
};
