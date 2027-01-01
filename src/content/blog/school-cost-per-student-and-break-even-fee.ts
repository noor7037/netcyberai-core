import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'school-cost-per-student-and-break-even-fee',
  title: 'Cost per Student in a School, and the Break-even Fee',
  description:
    'How to find the cost per student in a school and the fee that just covers it, with RTE seats and unpaid fees counted, and four ways to close a gap with numbers.',
  line: 'One sum worked out, with RTE seats and unpaid fees counted in.',
  keyword: 'cost per student in school',
  topic: 'fees',
  audience: 'school owners and managing committees',
  language: 'en',
  publishedOn: '2026-09-27',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '₹24,803', label: 'the fee that covers our example' },
  answerFirst:
    'Cost per student is a year’s running costs divided by the children in school. The break-even fee is higher: divide the same costs by the children who pay, then by the share of fees you really collect. In our example the cost is ₹20,339 a child, but the school must charge ₹24,803 to cover it.',
  atAGlance: [
    { label: 'Cost per student', value: 'Year’s running costs ÷ all children' },
    { label: 'Break-even fee', value: 'Running costs ÷ fee-paying children ÷ share collected' },
    { label: 'Leave out', value: 'Buses, new buildings and the hostel. Give each its own sheet' },
    { label: 'RTE children', value: 'Pay no fee. The state pays back the lower of two rates, later[^1]' },
    { label: 'Do it', value: 'In January, before the fee card is printed' },
  ],
  body: [
    { type: 'heading', text: 'What goes into the running cost?' },
    {
      type: 'table',
      caption: 'Example: one year in a school of 450 children',
      columns: ['Head', 'For the year', 'Where to read it'],
      rows: [
        ['Salaries, with the school’s PF and ESI share', '₹70,22,400', 'Our [salary budget guide](/blog/school-payroll-budget-planning) works this out'],
        ['Rent or building loan', '₹9,60,000', 'Bank statement'],
        ['Repairs, cleaning, chalk and paper', '₹4,50,000', 'Cash book'],
        ['Electricity, water, internet', '₹3,60,000', 'Last twelve bills'],
        ['Exams, sports, annual day', '₹2,40,000', 'Event folders'],
        ['Software, printing, messages', '₹1,20,000', 'Invoices'],
        ['**Total**', '**₹91,52,400**', ''],
      ],
      note: 'An example. In a school with RTE children, part of this cost comes back from the state later, so keep that money as a separate line of income.[^1]',
    },
    {
      type: 'paragraph',
      text: 'Keep transport out. A bus that half the children use should be paid for by that half, and mixing the two hides a route that loses money. Keep a new floor or a new lab out as well. That is a plan for several years, not the cost of this one.',
    },
    { type: 'heading', text: 'Why is the break-even fee higher than the cost?' },
    {
      type: 'example',
      title: 'Example: from ₹20,339 to ₹24,803',
      given: [
        { label: 'Running cost', value: '₹91,52,400' },
        { label: 'Children', value: '450, of whom 40 are under RTE' },
        { label: 'Fees really collected last year', value: '90 of every 100 rupees billed' },
      ],
      lines: [
        { text: 'Cost for each child', sum: '₹91,52,400 ÷ 450 = ₹20,339' },
        { text: 'Cost shared by children who pay', sum: '₹91,52,400 ÷ 410 = ₹22,323' },
        { text: 'Allowing for fees that never come', sum: '₹22,323 ÷ 0.9 = ₹24,803' },
      ],
      result: 'The average yearly fee must be ₹24,803 for this school to end the year at zero.',
      note: 'RTE money from the state is left out, because it comes late and its amount is fixed by the state: what the state itself spends on a child, or your fee, whichever is less.[^1] When it arrives, treat it as a help, not as a plan.',
    },
    {
      type: 'paragraph',
      text: 'If your average fee is below that figure, the school is losing money this year, even if the bank balance looked fine in June. Average fee means after discounts: add all fees due for the year and divide by the children who pay.',
    },
    { type: 'heading', text: 'What closes the gap besides a fee rise?' },
    {
      type: 'paragraph',
      text: 'Say this school’s average fee is 23,000 rupees. It is about 1,800 rupees short on every child who pays. Here is what each change does to the fee it needs.',
    },
    {
      type: 'bars',
      title: 'The break-even fee, after each change',
      points: [
        { label: 'Today', value: 24803, display: '₹24,803' },
        { label: 'Collect 95 in 100, not 90', value: 23498, display: '₹23,498' },
        { label: '30 more children, same sections', value: 23188, display: '₹23,188' },
        { label: 'Both together', value: 21967, display: '₹21,967', highlight: true },
      ],
      note: 'From the example, with ₹1,000 a year of extra cost for each new child, and RTE money still left out.[^1]',
    },
    {
      type: 'list',
      items: [
        '**Collect what is already billed.** Five more rupees in every hundred do as much here as raising every child’s fee by about thirteen hundred rupees.',
        '**Fill the chairs you already have.** A child who joins a section of 32 needs no new teacher. A child who opens a new section does. [Check where your sections break](/blog/school-capacity-and-section-planning) first.',
        '**Look at the small sections.** Two sections of 19 cost twice as much to teach as one of 38. Merge them if you can, but stay within CBSE’s usual limit of 40.[^4]',
        '**Then the fee.** If you are still short, you know by how much, and you can show parents why.',
      ],
    },
    {
      type: 'tool',
      slug: 'school-operations-cost-calculator',
      text: 'Five figures give the yearly budget, the cost of each child, the break-even fee and the surplus or deficit. Change the share collected and watch the fee move.',
    },
    { type: 'heading', text: 'How much surplus should you keep?' },
    {
      type: 'paragraph',
      text: 'Zero is not safe. A pump burns out, twenty children leave in July, the state pays RTE dues a year late. Choose a margin and write it in the minutes. To keep 10 in 100, add a tenth to the break-even fee. Decide the figure by your own list of what will wear out in five years, not by what the school next door charges.',
    },
    { type: 'heading', text: 'Can you simply raise the fee to that figure?' },
    {
      type: 'paragraph',
      text: 'Often not in one year. Some states cap the rise for children already in the school. In Haryana [the December 2026 rule](/blog/haryana-form-6-fee-hike-compliance-guide) ties it to price rise plus five points, and the form must be filed first. A school with a gap like this one may need two or three years of small rises, along with better collection.',
    },
    {
      type: 'paragraph',
      text: 'It also helps to know what families are already carrying. In the government’s 2025 survey, a household spent ₹25,002 a year on a child in a non-government school, with books and everything else included.[^2] In Haryana it was ₹39,015 for a private unaided school.[^3] That is what the family spends, not what the school receives, so do not print it as “the market fee”.',
    },
    { type: 'heading', text: 'How do you show this to the committee, or to parents?' },
    {
      type: 'notice',
      title: 'One-page note on the fee for 2027-28',
      subject: 'Why the fee is [amount], in five lines',
      body: [
        'Running the school costs [amount] a year. Salaries are [number] of every 100 rupees.',
        'We have [number] children, and [number] of them pay fees. That is [amount] for each child who pays.',
        'Last year [number] of every 100 rupees billed were not paid. We will bring this down by [what you will do].',
        'We have saved [amount] by [what you did], before asking parents for anything.',
        'The fee from April is [amount] a year, in [number] instalments. Any family in difficulty can meet [name] privately.',
      ],
      signoff: ['[Name]', 'For the managing committee', '[Date]'],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot the principal can try a fee change, more teachers or a better attendance target against the school’s own records, and gets a range with every assumption written out. A school with too little history is told so.',
      href: '/solutions/principal',
      label: 'See the what-if sheet',
    },
  ],
  hindiSummary: [
    'प्रति छात्र खर्च: साल के चालू खर्च में कुल बच्चों से भाग।',
    'बराबरी की फीस इससे ज़्यादा होती है। खर्च को पहले फीस देने वाले बच्चों की संख्या से भाग दें, फिर इस हिस्से से कि कितनी फीस सच में आती है।',
    'हमारे उदाहरण में खर्च ₹20,339 प्रति बच्चा है, पर फीस ₹24,803 चाहिए।',
    'फीस बढ़ाने से पहले दो काम करें: बकाया वसूली सुधारें और मौजूदा सेक्शन की खाली सीटें भरें।',
    'बस, नई इमारत और हॉस्टल का हिसाब अलग रखें।',
  ],
  faqs: [
    {
      question: 'Should the owner’s own salary be counted?',
      answer: 'Yes, if the owner works in the school as principal or manager. Put in what you would pay someone else for that work. Otherwise the school looks profitable only because one person is working free.',
    },
    {
      question: 'Do we work this out for each class?',
      answer: 'Once the school figure is clear, yes. Senior classes usually cost more, because of labs and smaller optional groups. Share the common costs equally, and put teachers’ pay against the classes they teach.',
    },
    {
      question: 'What if the school is new and half empty?',
      answer: 'The break-even fee will look far too high, and no parent will pay it. Work it out for the strength you expect in the third year, and count the loss until then as money the owners must bring in.',
    },
  ],
  sources: [
    {
      label: 'Right of Children to Free and Compulsory Education Act, 2009, section 12 (PDF)',
      publisher: 'India Code',
      url: 'https://indiacode.nic.in/bitstream/123456789/2086/5/a2009-35.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Comprehensive Modular Survey: Education, 2025 (press release)',
      publisher: 'Ministry of Statistics, Press Information Bureau',
      url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2160863',
      checkedOn: '2027-01-01',
    },
    {
      label: 'After Chandigarh, Haryana has costliest school education in country: NSS data',
      publisher: 'The Tribune, 29 August 2025',
      url: 'https://www.tribuneindia.com/news/haryana/after-chandigarh-haryana-has-costliest-school-education-in-country-nss-data',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Infrastructure norms for schools seeking affiliation',
      publisher: 'CBSE',
      url: 'https://cbse.gov.in/cbsenew/infra.html',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Find your own break-even fee',
    text: 'Five boxes, from figures you already have in the cash book.',
    href: '/free-tools/school-operations-cost-calculator',
    label: 'Open the budget calculator',
  },
};
