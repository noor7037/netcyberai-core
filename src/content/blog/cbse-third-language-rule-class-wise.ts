import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'cbse-third-language-rule-class-wise',
  title: 'CBSE Third Language Rule, Class by Class',
  description:
    'Which CBSE class must study a third language, who has a board exam in it, what the Supreme Court changed for Class 6, and what to plan before April 2027.',
  line: 'Find your class in one table, with the Supreme Court’s change for Class 6.',
  keyword: 'CBSE third language rule class 6 to 10',
  topic: 'rules',
  audience: 'principals, timetable in-charges and parents in CBSE schools',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '2 of 3', label: 'languages must be Indian' },
  answerFirst:
    'In CBSE schools, Class 10 of 2026-27 has no third language. Class 9 must study one, marked by the school with no board exam. Classes 7 and 8 follow the same path. Class 6 has relief from the Supreme Court this session. In the new pattern, 2 of 3 languages must be Indian.',
  atAGlance: [
    { label: 'Class 10 now', value: 'Two languages, no change[^1]' },
    { label: 'Class 9 now', value: 'Three languages. The third is marked by the school[^1]' },
    { label: 'Class 6 now', value: 'Two or three languages this session. A child with two takes the third next year[^2]' },
    { label: 'English counts as', value: 'A non-Indian language in CBSE’s examples[^1]' },
    { label: 'Still open', value: 'The main case is before the Supreme Court, so the rule can change again[^3]' },
  ],
  body: [
    { type: 'heading', text: 'Which rule is for your class?' },
    {
      type: 'table',
      caption: 'Session 2026-27, and what follows in April 2027',
      columns: ['Class in 2026-27', 'Third language this session', 'In 2027-28', 'Board exam in it?'],
      rows: [
        ['Class 10', 'None', 'They have passed out', 'No'],
        ['Class 9', 'Yes, three languages', 'Goes on in Class 10. Must be cleared to get the pass certificate', 'No, school marks it'],
        ['Class 8', 'As the school runs it now', 'Three languages in Class 9, two of them Indian', 'No, school marks it'],
        ['Class 7', 'As the school runs it now', 'Same path, through Class 10', 'No, school marks it'],
        ['Class 6', 'Two or three, by court relief', 'A child with two languages takes the third in Class 7. Watch the court', 'Not for this batch, on the relief given so far'],
        ['Class 5, and below', 'Not covered by this circular', 'New Class 6: three languages, two of them Indian', 'Yes, when they reach Class 10'],
      ],
      note: 'Rows for Classes 7 to 10 and for the new Class 6 are from CBSE’s circular of 10 July 2026.[^1] The Class 6 row follows the Supreme Court’s orders of 28 September and 25 November 2026.[^2][^3]',
    },
    {
      type: 'callout',
      kind: 'date',
      title: 'Much of what you read online is old',
      text: 'The rule moved in April, May, June, July, September and November 2026. An article that says Class 6 will certainly have a board exam in the third language was written before 28 September. We found no CBSE circular issued after the court’s order, so ask your Regional Office for it in writing.',
    },
    { type: 'heading', text: 'How did the rule reach this point?' },
    {
      type: 'timeline',
      title: 'Five months of changes',
      points: [
        { date: '29 June 2026', label: 'CBSE eases the change for Classes 7 to 9', detail: 'A child who already studies two non-Indian languages may keep both and add one Indian language.[^4]' },
        { date: '2 July 2026', label: 'CBSE prints the marks plan for Class 9', detail: '100 marks, all given by the school.[^5]' },
        { date: '10 July 2026', label: 'CBSE’s circular for all classes', detail: 'Number 49. The table above follows it.[^1]' },
        { date: '28 September 2026', label: 'Supreme Court: Class 6 gets the same exemption as Class 7', detail: 'An interim order. The court suggested starting from April 2027.[^3]', highlight: true },
        { date: '25 November 2026', label: 'Supreme Court: nobody has to go back', detail: 'Children who have already taken three languages can continue. Those with two can stay with two this session, and take the third next year.[^2]' },
      ],
    },
    { type: 'heading', text: 'Which language can your child add?' },
    {
      type: 'table',
      caption: 'Start from the two languages your child studies now',
      columns: ['Studies now', 'What can be the third', 'Why'],
      rows: [
        ['Hindi and English', 'Any Indian language: Sanskrit, Punjabi, Urdu, Tamil and others', 'One of the two is Indian, so one more is needed'],
        ['Hindi and Sanskrit', 'English, French or another Indian language', 'Two are Indian already, so the third is free'],
        ['English and French', 'One Indian language. In Classes 7 to 9 both others may stay', 'A one-time relaxation for children already on this path'],
        ['Hindi and French', 'Any Indian language', 'Same as Hindi and English'],
      ],
      note: 'The three situations are in CBSE’s circular.[^1] The school can offer only what it can teach, so ask for its list first.',
    },
    { type: 'heading', text: 'Who does not have to take it?' },
    {
      type: 'list',
      items: [
        '**Children with special needs.** Relaxations and exemptions follow the disability rights law of 2016.[^1]',
        '**CBSE schools outside India.** They are exempt from an Indian language as the third.[^1]',
        '**Foreign students returning to India.** Exempt in the same way.[^1]',
        '**Families who move to another state.** Not exempt, but the child may keep the three languages chosen in middle school, and the new school must support it.[^1]',
      ],
    },
    { type: 'heading', text: 'How is the third language marked in Class 9?' },
    {
      type: 'bars',
      title: 'CBSE’s 100 marks for the third language, Class 9',
      points: [
        { label: 'Listening and speaking', value: 40, display: '40 marks', highlight: true },
        { label: 'Reading', value: 20, display: '20 marks' },
        { label: 'Creative writing', value: 15, display: '15 marks' },
        { label: 'Project, with viva', value: 15, display: '15 marks' },
        { label: 'Writing answers', value: 10, display: '10 marks' },
      ],
      note: 'From CBSE’s framework of 2 July 2026.[^5] It starts with speaking, so a child who can hold a short conversation is already well on the way. The circular does not print a pass mark or a number of periods.',
    },
    {
      type: 'paragraph',
      text: 'A child who does not clear it in Class 9 still goes up to Class 10. It must then be cleared in Class 10: the school tests again before the result, and CBSE’s pass certificate depends on it.[^1]',
    },
    { type: 'heading', text: 'What should the school settle before April?' },
    {
      type: 'steps',
      items: [
        { title: 'Count the combinations', text: 'Make one list for each class: child, first language, second language, third. Mark every child who has two non-Indian languages.' },
        { title: 'Write down who can teach what', text: 'CBSE allows your own teachers who know the language well, retired teachers, postgraduates, sharing within a Sahodaya group, and online teaching.[^1]' },
        { title: 'Offer two choices, not six', text: 'Each extra language is one more teacher at the same hour. Two choices, run side by side across sections, keep the timetable possible.' },
        { title: 'Fix the language hour first', text: 'Put the common language period on the grid before any other subject, or the same teacher will be needed in two rooms.' },
        { title: 'Write to parents once', text: 'Use the message below in February, so that books are bought only after the choice is final.' },
      ],
    },
    {
      type: 'tool',
      slug: 'timetable-clash-checker',
      text: 'Paste the timetable with the language teachers in it. It shows every hour where one teacher is needed in two classes.',
    },
    {
      type: 'message',
      title: 'Asking parents for the choice',
      when: 'In February, one class at a time.',
      en: 'Dear parent,\nFrom April, [child’s name]’s class will study three languages, and at least two must be Indian. Our school can teach these as the third language: [language 1], [language 2].\n\nYour child studies now: [first language], [second language].\nPlease reply with your choice by [date]. Do not buy books yet. We will send the list after the choices are final.\n\nThis follows CBSE’s rule as it stands on [date]. If it changes, we will write to you.\n[School name]',
      hi: 'प्रिय अभिभावक,\nअप्रैल से [बच्चे का नाम] की कक्षा में तीन भाषाएँ होंगी, जिनमें कम से कम दो भारतीय होंगी। तीसरी भाषा के लिए हमारा स्कूल ये पढ़ा सकता है: [भाषा 1], [भाषा 2]।\n\nआपका बच्चा अभी पढ़ रहा है: [पहली भाषा], [दूसरी भाषा]।\nकृपया [तारीख] तक अपनी पसंद बताएँ। किताबें अभी न खरीदें। सूची बाद में भेजेंगे।\n\nयह [तारीख] तक के CBSE के नियम के अनुसार है। नियम बदला तो हम लिखेंगे।\n[स्कूल का नाम]',
    },
  ],
  hindiSummary: [
    'इस साल की कक्षा 10 में तीसरी भाषा नहीं है।',
    'कक्षा 9 में तीन भाषाएँ हैं। तीसरी भाषा की परीक्षा स्कूल लेता है, बोर्ड नहीं। पास प्रमाण पत्र के लिए इसे कक्षा 10 तक पास करना ज़रूरी है।',
    'कक्षा 6 को सुप्रीम कोर्ट से इस सत्र के लिए राहत है: दो भाषाएँ रखें या तीन, दोनों चलेंगी।',
    'तीन में से कम से कम दो भाषाएँ भारतीय हों। CBSE के उदाहरणों में अंग्रेज़ी को भारतीय भाषा नहीं गिना गया है।',
    'मामला अभी कोर्ट में है, इसलिए अप्रैल से पहले CBSE का नया परिपत्र ज़रूर देखें।',
  ],
  faqs: [
    {
      question: 'Is Sanskrit compulsory as the third language?',
      answer: 'No. CBSE asks for Indian languages and does not name one. Your school decides which languages it can offer, and Sanskrit may be one of them.',
    },
    {
      question: 'Do state board schools follow this rule?',
      answer: 'No. This is CBSE’s circular for CBSE schools. State boards make their own language rules, so ask your state’s education department or the school.',
    },
  ],
  sources: [
    { label: 'Circular Acad-49/2026: three-language scheme from 2026-27 (PDF)', publisher: 'CBSE, 10 July 2026', url: 'https://cbseacademic.nic.in/web_material/Circulars/2026/49_Circular_2026.pdf', checkedOn: '2027-01-01' },
    { label: 'Students who have already opted for three languages can continue', publisher: 'LiveLaw, 25 November 2026', url: 'https://www.livelaw.in/top-stories/supreme-court-cbse-3-language-policy-students-who-have-opted-for-3-languages-this-year-can-continue-sc-clarifies-559944', checkedOn: '2027-01-01' },
    { label: 'Supreme Court gives Class 6 a one-time exemption', publisher: 'Outlook, 28 September 2026', url: 'https://www.outlookindia.com/national/sc-gives-class-6-students-one-time-exemption-from-cbse-three-language-policy', checkedOn: '2027-01-01' },
    { label: 'Press release on three languages (PDF)', publisher: 'CBSE, 29 June 2026', url: 'https://www.cbse.gov.in/cbsenew/documents/Press_Release_Three_lang_29062026.pdf', checkedOn: '2027-01-01' },
    { label: 'Circular Acad-46/2026: assessment of the third language, Class 9 (PDF)', publisher: 'CBSE, 2 July 2026', url: 'https://cbseacademic.nic.in/web_material/Circulars/2026/46_Circular_2026.pdf', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'See whether April’s timetable holds',
    text: 'Add the language teachers and find the clashes before the session begins. Free, and nothing is uploaded.',
    href: '/free-tools/timetable-clash-checker',
    label: 'Open the clash checker',
  },
};
