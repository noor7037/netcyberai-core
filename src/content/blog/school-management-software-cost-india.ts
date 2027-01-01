import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'school-management-software-cost-india',
  title: 'School Software Cost in India: Read the Quote Line by Line',
  description:
    'What school software costs in India, which lines a quote leaves out, and worked sums for 500 students, so you compare the full yearly cost and not one price.',
  line: 'Which lines a quote leaves out, with two full sums for 500 students.',
  keyword: 'school management software price',
  topic: 'operations',
  audience: 'school owners',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '₹120', label: 'on the quote, ₹287 in the end' },
  answerFirst:
    'School software in India is mostly sold per student per year, and one 2026 price guide puts the usual range at ₹50 to ₹600. The price on the quote is rarely the full cost. Add setup, extra modules, training, messages, gateway charges and 18% GST, then compare three years together before you choose.',
  atAGlance: [
    { label: 'Usual yearly price', value: '₹50 to ₹600 a student, by one seller’s 2026 guide[^1]' },
    { label: 'Tax', value: 'Software subscriptions carry 18% GST, often left off the quote[^2]' },
    { label: 'WhatsApp, each fee or absence message', value: '₹0.115 plus tax, paid to Meta[^3]' },
    { label: 'Most forgotten line', value: 'The payment gateway, which can cost more than the software' },
    { label: 'Compare on', value: 'Three years, all lines, divided by your students' },
  ],
  body: [
    { type: 'heading', text: 'Why does a ₹120 quote become ₹287?' },
    {
      type: 'paragraph',
      text: 'Here is a quote of the kind many owners receive. It prints one small price per student in large letters. The other lines are on page two, or come out in the third phone call.',
    },
    {
      type: 'example',
      title: 'Example: 500 students, three years',
      given: [
        { label: 'Price on the first page', value: '₹120 a student a year' },
        { label: 'One-time setup', value: '₹40,000' },
        { label: 'Three extra modules', value: '₹15,000 each, every year' },
        { label: 'Training, first year', value: '₹10,000' },
      ],
      lines: [
        { text: 'Software, each year', sum: '500 × ₹120 = ₹60,000' },
        { text: 'Modules, each year', sum: '3 × ₹15,000 = ₹45,000' },
        { text: 'Year 1 before tax', sum: '₹60,000 + ₹45,000 + ₹40,000 + ₹10,000 = ₹1,55,000' },
        { text: 'Year 1 with 18% GST', sum: '₹1,55,000 + ₹27,900 = ₹1,82,900' },
        { text: 'Years 2 and 3 with GST, each', sum: '₹1,05,000 + ₹18,900 = ₹1,23,900' },
        { text: 'Three years', sum: '₹1,82,900 + ₹1,23,900 + ₹1,23,900 = ₹4,30,700' },
      ],
      result: 'The school pays ₹287 a student a year, not ₹120.',
      note: 'The quote is an example, not any company’s price. The tax rate is from a 2026 GST guide.[^2] Messages and gateway charges are still not counted.',
    },
    {
      type: 'bars',
      title: 'The same quote, three ways',
      points: [
        { label: 'Printed on page one', value: 120, display: '₹120' },
        { label: 'With yearly modules', value: 210, display: '₹210' },
        { label: 'Everything, over three years', value: 287, display: '₹287', highlight: true },
      ],
      note: 'Rupees per student per year, from the example above, with GST only in the last bar.[^2]',
    },
    { type: 'paragraph', text: 'Nothing here is cheating. Every line may be fair. The trouble is comparing one vendor’s page one with another vendor’s full total.' },
    { type: 'heading', text: 'Which lines should a complete quote have?' },
    {
      type: 'table',
      caption: 'The ten lines, and what to ask',
      columns: ['Line', 'What to ask', 'What to watch'],
      rows: [
        ['Price per student', 'Counted on which day? What if 40 children leave in July?', 'A minimum bill, such as “300 students at least”'],
        ['Setup', 'Is it one time? What exactly is done?', 'Charged again for a new session'],
        ['Data entry', 'Who types or cleans our old records?', 'One guide puts moving data at ₹40,000 to ₹2 lakh[^1]'],
        ['Training', 'How many sessions, and for new staff next year?', 'Free only once, for one person'],
        ['Modules', 'Which of the modules you showed are in this price?', 'The demo shows everything, the plan does not'],
        ['Parent or teacher app', 'Is it included for all families?', 'A separate price per phone or per parent'],
        ['Messages', 'Who bills us, and at what rate?', 'A large mark-up on SMS or WhatsApp'],
        ['Payment gateway', 'What percentage, and who pays it?', 'See the next section'],
        ['Yearly increase', 'What can you raise it by, and with how much notice?', '“Prevailing rates will apply”'],
        ['GST', 'Is 18% included in this figure?[^2]', 'The words “plus taxes” in small print'],
      ],
    },
    { type: 'heading', text: 'Can the payment gateway cost more than the software?' },
    {
      type: 'paragraph',
      text: 'Yes, and this surprises most owners. A gateway usually takes a share of every payment. The same 2026 guide puts it at 1.5% to 2% for schools.[^1]',
    },
    {
      type: 'example',
      title: 'Example: every family pays the full fee through a gateway',
      given: [
        { label: 'Students', value: '500' },
        { label: 'Fee', value: '₹30,000 a year' },
        { label: 'Gateway charge', value: '1.5%' },
      ],
      lines: [
        { text: 'Fees collected', sum: '500 × ₹30,000 = ₹1,50,00,000' },
        { text: 'Gateway keeps', sum: '₹1,50,00,000 × 1.5% = ₹2,25,000' },
      ],
      result: 'That is ₹450 a student, more than the whole software bill above.',
      note: 'Students and fee are an example. The rate is the lower end of the range in the guide.[^1]',
    },
    {
      type: 'paragraph',
      text: 'So ask two things. Which ways of paying have no charge for the school? And does the money reach the school’s own account directly, or sit with the software company first? If parents will pay by cash and UPI, a gateway may be needed for only a few.',
    },
    { type: 'heading', text: 'What will WhatsApp messages add?' },
    {
      type: 'paragraph',
      text: 'Meta charges for each delivered message, by type.[^4] From 1 October 2026 the reported Indian rates are ₹0.115 for a utility message, such as a fee or absence message, and ₹0.8631 for a marketing one, before tax and before any fee the software company adds.[^3]',
    },
    {
      type: 'list',
      items: [
        '**500 families, 8 messages a month each:** 48,000 messages a year. At ₹0.115 that is ₹5,520, plus tax.[^3]',
        '**The same number sent as marketing messages:** ₹41,429, plus tax. So keep admission offers out of fee messages.[^3]',
      ],
    },
    { type: 'heading', text: 'What would our own price come to?' },
    {
      type: 'paragraph',
      text: 'It is only fair to put ourselves through the same table. These are the prices on our public page on 1 January 2027.[^5]',
    },
    {
      type: 'table',
      caption: 'SchoolingRoot for 500 students, paid yearly',
      columns: ['Line', 'Starter', 'Growth', 'Compass'],
      rows: [
        ['Price a student a year', '₹150', '₹300', '₹500'],
        ['500 students', '₹75,000', '₹1,50,000', '₹2,50,000'],
        ['Setup', '₹0', '₹0', '₹0'],
        ['Staff training and moving your data', '₹0', '₹0', '₹0'],
        ['If 18% GST is added', '₹88,500', '₹1,77,000', '₹2,95,000'],
        ['If you pay monthly instead', '₹90,000', '₹1,80,000', '₹3,00,000'],
      ],
      note: 'Prices from our pricing page.[^5] The page does not mention GST, so ask us for the total with tax in writing, as you would ask anyone. The monthly row is before tax. WhatsApp is billed by Meta and is not in this table. The first month is free.',
    },
    {
      type: 'paragraph',
      text: 'Is the middle plan worth twice the first? Only if you will use what it adds: the principal’s dashboard, staff leave and cover, admissions, certificates and the timetable generator. A school that needs fees, attendance and report cards should take the small plan and keep the difference.',
    },
    { type: 'heading', text: 'How do you get a full figure from every vendor?' },
    {
      type: 'message',
      title: 'Ask for one total',
      when: 'Send after the first call, before you discuss a discount.',
      en: 'Thank you for the quote. To compare fairly we need one more thing in writing.\n\nFor [number] students, please give the total we will pay in year 1, year 2 and year 3, including:\n1. setup, training and moving our old data\n2. every module you showed in the demo\n3. GST\n\nPlease write separately what is paid to others, such as message charges and the payment gateway, with today’s rates.\n\nAlso tell us the most the price can rise at renewal. We will compare all quotes on [date].\n[Name, school]',
      hi: 'कोटेशन के लिए धन्यवाद। ठीक से तुलना करने के लिए हमें एक बात और लिखित में चाहिए।\n\n[संख्या] छात्रों के लिए पहले, दूसरे और तीसरे साल का कुल खर्च बताएँ, जिसमें ये सब शामिल हों:\n1. सेटअप, ट्रेनिंग और पुराना डेटा डालना\n2. डेमो में दिखाए गए सारे मॉड्यूल\n3. GST\n\nजो पैसा दूसरों को जाएगा, जैसे मैसेज और पेमेंट गेटवे का खर्च, वह आज के रेट के साथ अलग से लिखें।\n\nयह भी बताएँ कि अगले साल दाम ज़्यादा से ज़्यादा कितना बढ़ सकता है। हम सभी कोटेशन की तुलना [तारीख] को करेंगे।\n[नाम, स्कूल]',
    },
    { type: 'heading', text: 'What is a fair price for your school?' },
    {
      type: 'paragraph',
      text: 'We found no independent survey of what Indian schools really pay. The ranges online come from sellers, and many listings show no price at all.[^6] A better test is your own budget. Work out what one student costs you in a year, and see what share the software would be. Then ask what it must save: one clerk’s overtime in April, or a few fees that were never followed up.',
    },
    {
      type: 'tool',
      slug: 'school-operations-cost-calculator',
      text: 'Adds up salaries, rent, software and other monthly costs, and shows the cost per student and the fee you need to break even. It runs in your browser.',
    },
  ],
  hindiSummary: [
    'कोटेशन में लिखा दाम पूरा खर्च नहीं होता। सेटअप, मॉड्यूल, ट्रेनिंग, मैसेज और 18% GST जोड़कर देखिए।',
    'हमारे उदाहरण में ₹120 प्रति छात्र का कोटेशन तीन साल के हिसाब में ₹287 निकलता है।',
    'पेमेंट गेटवे का खर्च सॉफ्टवेयर से भी ज़्यादा हो सकता है। पूछिए कि कौन-सा भुगतान बिना चार्ज के होता है।',
    'हर कंपनी से तीन साल का कुल खर्च लिखित में माँगिए, फिर तुलना कीजिए।',
  ],
  faqs: [
    {
      question: 'Is a one-time price better than a yearly one?',
      answer: 'Only if it includes updates and repair. Ask what you will pay from the second year for support, hosting and changes in report card formats. If the answer is nothing, ask who will do that work.',
    },
    {
      question: 'Can we ask for a discount?',
      answer: 'Yes, but ask for the full total first. A discount on the page-one price can be smaller than one module you did not notice.',
    },
  ],
  sources: [
    { label: 'School management software cost in India 2026 (a seller’s guide)', publisher: 'CodingClave', url: 'https://codingclave.com/guides/school-management-software-cost-india-2026', checkedOn: '2027-01-01' },
    { label: 'GST on software and SaaS services', publisher: 'TaxAJ', url: 'https://www.taxaj.com/learn/gst-on-software-and-saas-services/', checkedOn: '2027-01-01' },
    { label: 'WhatsApp Business pricing changes from today: what Indian firms should know', publisher: 'Business Standard, 1 October 2026', url: 'https://www.business-standard.com/world-news/whatsapp-business-pricing-changes-from-today-what-indian-firms-should-know-126100100165_1.html', checkedOn: '2027-01-01' },
    { label: 'Pricing on the WhatsApp Business Platform', publisher: 'Meta', url: 'https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing', checkedOn: '2027-01-01' },
    { label: 'Pricing', publisher: 'SchoolingRoot', url: 'https://www.schoolingroot.com/pricing', checkedOn: '2027-01-01' },
    { label: 'School management software in India: listings', publisher: 'SoftwareSuggest', url: 'https://www.softwaresuggest.com/school-management-software/india', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'See every plan and what is in it',
    text: 'The prices, the modules in each plan, and which ones are live today are on one page.',
    href: '/pricing',
    label: 'Open the pricing page',
  },
};
