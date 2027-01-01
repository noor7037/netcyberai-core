import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'school-fee-instalment-plan-and-collection-forecast',
  title: 'School Fee Instalment Plan: Monthly, Quarterly or Term?',
  description:
    'Choose a school fee instalment plan parents can keep: monthly, quarterly and term compared, one fee split to the rupee, and the month your cash will run short.',
  line: 'Three plans compared, one fee split, and the quarter cash runs short.',
  keyword: 'school fee instalment plan',
  topic: 'fees',
  audience: 'school owners and accountants',
  language: 'en',
  publishedOn: '2026-09-27',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: 'April', label: 'see the gap now, not in February' },
  answerFirst:
    'To make a school fee instalment plan, take the yearly fee, subtract the child’s discount and the first payment, and divide the rest by the number of instalments. Quarterly suits many private schools. Check your state first: in Delhi a private school cannot make parents pay for more than one month at a time.',
  atAGlance: [
    { label: 'The sum', value: '(Yearly fee − discount − first payment) ÷ instalments' },
    { label: 'Rounding', value: 'Whole rupees, and the last instalment takes the difference' },
    { label: 'Delhi, private unaided schools', value: 'One month at a time, unless parents choose to pay more[^1][^2]' },
    { label: 'Haryana', value: 'Monthly, every two months or quarterly. No compulsory half-yearly or yearly fee[^4]' },
    { label: 'Haryana, when a child leaves', value: 'Keep fees only up to the month of the certificate request, by a 2017 order[^3]' },
    { label: 'Forecast with', value: 'Last year’s register: paid on time, paid late, never paid' },
  ],
  body: [
    { type: 'heading', text: 'Monthly, quarterly or term: which one fits your school?' },
    {
      type: 'comparison',
      title: 'Three ways to divide the year',
      options: [
        {
          name: 'Monthly',
          bestFor: 'Families on a monthly salary or daily income',
          good: ['The amount is small, so fewer families fall behind', 'A problem shows within weeks'],
          watch: ['Ten or twelve rounds of receipts and reminders', 'Little money in hand in April, when books and repairs are due'],
        },
        {
          name: 'Quarterly',
          bestFor: 'Schools with a small office and steady payers',
          good: ['Four rounds of work for the office', 'Salaries for a quarter are covered when most families pay on time'],
          watch: ['A missed quarter is a large sum for a family to find', 'Not allowed as a compulsion in Delhi[^1]'],
        },
        {
          name: 'Term, twice a year',
          bestFor: 'Hostels, and schools whose parents prefer it',
          good: ['Least office work', 'Money in hand early'],
          watch: ['The hardest for families', 'One late payer can mean half a year’s fee', 'Haryana does not let a school insist on it[^4]'],
        },
      ],
    },
    {
      type: 'paragraph',
      text: 'You do not need one plan for everybody. Print quarterly on the fee card and let a family ask for monthly in writing. The few who ask in April are often the families you would be ringing in January.',
    },
    { type: 'heading', text: 'What does your state allow?' },
    {
      type: 'paragraph',
      text: 'Delhi’s order of 30 April 2026 says private unaided schools cannot make parents pay for more than one calendar month in one instalment, or make advance payment a condition for admission or for staying in the school. Parents may pay more at once if they choose to, without pressure.[^1] A school that ignores it can face action up to loss of recognition.[^2]',
    },
    {
      type: 'paragraph',
      text: 'In Haryana the rules of December 2021 let a school take fees monthly, every two months or quarterly. It cannot make parents pay for half a year or a full year at once.[^4] An order reported in May 2017 covers the child who leaves in the middle of a quarter: the school keeps fees only up to the month in which the leaving certificate was asked for, and returns the rest.[^3] So a quarterly plan needs a refund line. In every state, ask the education office before you print.',
    },
    { type: 'heading', text: 'How do you split one child’s fee?' },
    {
      type: 'example',
      title: 'Example: ₹36,000 a year, ₹6,000 first, four instalments',
      given: [
        { label: 'Yearly fee', value: '₹36,000' },
        { label: 'First payment, in April', value: '₹6,000' },
        { label: 'Brother or sister in school', value: '10% less on the yearly fee' },
      ],
      lines: [
        { text: 'Without a discount', sum: '(₹36,000 − ₹6,000) ÷ 4 = ₹7,500' },
        { text: 'With the sibling discount, yearly fee', sum: '₹36,000 − ₹3,600 = ₹32,400' },
        { text: 'Each instalment then', sum: '(₹32,400 − ₹6,000) ÷ 4 = ₹6,600' },
        { text: 'The first child, if paid in 9 months', sum: '₹30,000 ÷ 9: eight of ₹3,333 and a last one of ₹3,336' },
      ],
      result: '₹7,500 a quarter, or ₹6,600 for the brother or sister.',
      note: 'Fees are an example. Take the discount from the yearly fee and keep the first payment the same for all. If you charge in advance, remember the refund rule for a child who leaves.[^3]',
    },
    {
      type: 'timeline',
      title: 'Dates that suit most families',
      points: [
        { date: '10 April', label: 'First payment and first instalment', detail: 'With books and uniform in the same month, keep the first payment small.' },
        { date: '10 July', label: 'Second instalment' },
        { date: '10 October', label: 'Third instalment' },
        { date: '10 January', label: 'Fourth instalment', detail: 'Leaves ten weeks to talk to a family before the year closes.', highlight: true },
      ],
      note: 'The 10th is our suggestion. Salaries have come in by then, and the office is past the first-week rush.',
    },
    { type: 'heading', text: 'How much will really come in, and when?' },
    {
      type: 'paragraph',
      text: 'Students × fee is what you would get if every family paid. Open last year’s register and count three things instead: instalments paid by the date, paid late, and never paid. Those are your honest figures.',
    },
    {
      type: 'example',
      title: 'Example: 300 children, 40 of them with the sibling discount',
      given: [
        { label: 'Paid by the date last year', value: '70 in 100' },
        { label: 'Paid late, in the next quarter', value: '20 in 100' },
        { label: 'Never paid', value: '10 in 100' },
      ],
      lines: [
        { text: 'Fees after discount', sum: '260 × ₹36,000 + 40 × ₹32,400 = ₹1,06,56,000' },
        { text: 'First payments in April', sum: '300 × ₹6,000 = ₹18,00,000' },
        { text: 'Left for four instalments', sum: '₹88,56,000, or ₹22,14,000 each' },
        { text: 'Never comes', sum: '10 in 100 of ₹88,56,000 = ₹8,85,600' },
      ],
      result: 'This school will collect about ₹97,70,000, not ₹1.07 crore.',
      note: 'An example. Use your own three figures, and do not improve them because you hope for a better year. In Delhi, work it out month by month, since a quarter cannot be made compulsory.[^1]',
    },
    {
      type: 'table',
      caption: 'The same school, quarter by quarter',
      columns: ['Quarter', 'Money in', 'Money out', 'Left in hand'],
      rows: [
        ['April to June', '₹33,49,800', '₹24,60,000', '₹8,89,800'],
        ['July to September', '₹19,92,600', '₹24,60,000', '₹4,22,400'],
        ['October to December', '₹19,92,600', '₹24,60,000', '**−₹45,000**'],
        ['January to March', '₹19,92,600', '₹24,60,000', '**−₹5,12,400**'],
      ],
      note: 'The school spends ₹8,20,000 a month. Money in is the instalment paid on time, plus last quarter’s late payers. April also has the first payments. Figures are from the example above, and the spending is an example too. Each quarter starts with what was left from the one before. Money returned to children who leave in the middle of a quarter would lower it a little more.[^3]',
      wide: true,
    },
    {
      type: 'paragraph',
      text: 'June looks rich and December is broke. Nothing went wrong in December. The gap was already there in April, in the three figures, and in April you still have time to do something about it.',
    },
    {
      type: 'tool',
      slug: 'school-fee-planner',
      text: 'Type the fee, the number of children, how often parents pay and how many pay on time. It gives the schedule, the year’s collection and the shortfall, and a card for parents with only their part on it.',
    },
    { type: 'heading', text: 'What can you do in April that you cannot do in January?' },
    {
      type: 'checklist',
      title: 'Before the first instalment falls due',
      items: [
        'Give every family the full year’s dates on one card, not one date at a time.',
        'Ask last year’s late payers, privately, whether monthly would be easier.',
        'Name one person who looks at the overdue list every Monday.',
        'Put June’s extra money aside for October, in a separate account.',
        'Number every receipt. If cash comes in without one, your three figures are wrong before you begin.',
      ],
    },
    {
      type: 'message',
      title: 'Offer a family a monthly plan',
      when: 'In April, to one family at a time.',
      en: 'Namaste [name] ji. The fee for [child’s name], Class [class], is [amount] this session. Last year’s dates were not easy for some families, so you can choose: four instalments of [amount], or [number] monthly instalments of [amount] by the 10th. Please reply 4 or M by [date]. The year’s total stays the same. [Name], accounts, [school name]',
      hi: 'नमस्ते [नाम] जी। इस सत्र में [बच्चे का नाम], कक्षा [कक्षा], की फीस [रकम] है। पिछले साल की तारीखें कुछ परिवारों के लिए आसान नहीं थीं, इसलिए आप चुन सकते हैं: [रकम] की चार किस्तें, या हर महीने 10 तारीख तक [रकम] की [संख्या] किस्तें। [तारीख] तक 4 या M लिखकर भेजें। साल की कुल फीस वही रहेगी। [नाम], अकाउंट्स, [स्कूल का नाम]',
    },
    {
      type: 'paragraph',
      text: 'When a date is near, use the [fee reminder messages in Hindi and English](/blog/school-fee-reminder-messages-hindi-english). They cover the heads-up, the due day and the family that asks for time.',
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot the office sets the heads, the due dates and a sibling rule once. Dues are raised for each child, receipts are numbered, and promises to pay stay on a list. Reminders go by email today, and on WhatsApp once the school’s number is switched on.',
      href: '/products/fees-billing',
      label: 'See fees',
    },
  ],
  hindiSummary: [
    'किस्त निकालने का तरीका: साल की फीस में से छूट और पहला भुगतान घटाएँ, बाकी को किस्तों की संख्या से भाग दें।',
    'कई निजी स्कूलों के लिए तिमाही किस्त ठीक रहती है। जिस परिवार को मुश्किल हो, उसे महीने की किस्त दें।',
    'दिल्ली में निजी स्कूल एक बार में एक महीने से ज़्यादा की फीस के लिए मजबूर नहीं कर सकते। हरियाणा में छमाही या पूरे साल की फीस एक साथ माँगना मना है।',
    'पिछले साल के रजिस्टर से तीन बातें गिनें: समय पर, देर से, और कभी नहीं आई फीस। इसी से असली वसूली का अंदाज़ा लगेगा।',
    'जून में पैसा ज़्यादा दिखता है और अक्टूबर से कम पड़ता है। जून का बचा पैसा अलग रखें।',
  ],
  faqs: [
    {
      question: 'Should the first payment also get the sibling discount?',
      answer: 'It is simpler if it does not. Keep the first payment the same for all, take the whole discount from the yearly fee, and one line on the fee card explains it to everybody.',
    },
    {
      question: 'What if a family wants to pay the whole year at once?',
      answer: 'Accept it if they ask. Give one receipt that says it covers the full year, and agree in writing how much comes back if the child leaves in between.',
    },
    {
      question: 'Is it better to close the year with a few big reminders?',
      answer: 'No. By February the family owes a large sum and the school has already spent the money it was waiting for. Small, regular and private works better for both.',
    },
  ],
  sources: [
    {
      label: 'Delhi education directorate tells private schools to collect fees monthly',
      publisher: 'Free Press Journal, 2 May 2026',
      url: 'https://www.freepressjournal.in/education/delhi-doe-directs-private-schools-to-collect-fees-monthly-warns-of-strict-action',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Delhi schools ordered to adjust fee collection practices',
      publisher: 'Devdiscourse, 1 May 2026',
      url: 'https://www.devdiscourse.com/article/education/3893569-delhi-schools-ordered-to-adjust-fee-collection-practices',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Haryana: fees only up to the month a child seeks the leaving certificate',
      publisher: 'Hindustan Times, 25 May 2017',
      url: 'https://www.pressreader.com/india/hindustan-times-chandigarh/20170525/281663959954918',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Haryana links school fee rise to the consumer price index: the rules of December 2021 (in Hindi)',
      publisher: 'Drishti IAS',
      url: 'https://www.drishtiias.com/hindi/state-pcs-current-affairs/school-fee-hike-in-haryana-linked-to-consumer-price-index',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Plan the year on one page',
    text: 'Four boxes give the schedule, the shortfall and the parents’ card.',
    href: '/free-tools/school-fee-planner',
    label: 'Open the fee planner',
  },
};
