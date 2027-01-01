import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'admission-season-capacity-and-revenue',
  title: 'How to Increase School Admissions: Start With Open Seats',
  description:
    'How to increase school admissions: count the open seats by class, work back to the enquiries you need, and find the cheaper way to close the gap before April.',
  line: 'Count open seats, work back to enquiries, then close the gap.',
  keyword: 'how to increase admissions in school',
  topic: 'records',
  audience: 'school owners, principals and admission in-charges',
  language: 'en',
  publishedOn: '2026-09-27',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '124', label: 'seats open in our example' },
  answerFirst:
    'Count the open seats in each class first: seats in the rooms minus the children who are staying. Then divide by the share of last year’s enquiries that joined. That gives the enquiries you need. Getting more families to visit, and losing fewer children, often closes the gap more cheaply than more advertisements.',
  atAGlance: [
    { label: 'First number', value: 'Open seats, class by class' },
    { label: 'Second number', value: 'Last year’s admissions out of every 100 enquiries' },
    { label: 'The sum', value: 'Open seats ÷ that share = enquiries you need' },
    { label: 'Section limit in CBSE', value: '40 children, so count seats at 40[^2]' },
    { label: 'Not allowed up to Class 8', value: 'A test to choose children, or a capitation fee[^1]' },
  ],
  body: [
    { type: 'heading', text: 'How many seats are really open?' },
    {
      type: 'paragraph',
      text: '“We need 200 admissions” is a wish. Sit with the class teachers for twenty minutes and make this table instead. Ask each of them who is not coming back, by name. They know in January what the office learns in April.',
    },
    {
      type: 'table',
      caption: 'Example: open seats for 2027-28',
      columns: ['Class', 'Seats', 'Staying', 'Open'],
      rows: [
        ['Nursery', '80', '0', '80'],
        ['1', '80', '74', '6'],
        ['6', '120', '104', '16'],
        ['9', '80', '70', '10'],
        ['11', '80', '48', '32'],
        ['**Total**', '', '', '**144**'],
      ],
      note: 'An example. Classes with no open seat are left out. Seats are at 40 a section, the usual CBSE number.[^2]',
      wide: true,
    },
    {
      type: 'paragraph',
      text: 'Now take away the seats you will not fill by your own work. Under the Right to Education Act a private school gives at least 25% of the entry class to children from weaker sections and disadvantaged groups.[^1] Your state decides how those children are sent to you. Here that is 20 of the 80 Nursery seats, so **124 seats** are left for your own season.',
    },
    { type: 'heading', text: 'How many enquiries does that need?' },
    {
      type: 'example',
      title: 'Example: working back from 124 seats',
      given: [
        { label: 'Last year’s enquiries', value: '420' },
        { label: 'Families who visited', value: '210, or 50 in 100' },
        { label: 'Children who joined', value: '105, or 25 in 100' },
        { label: 'Enquiries so far this season', value: '230' },
      ],
      lines: [
        { text: 'Enquiries needed at last year’s share', sum: '124 ÷ 0.25 = 496' },
        { text: 'Still to come', sum: '496 − 230 = 266' },
        { text: 'If nothing changes, the 230 give', sum: '230 × 0.25 = 57 or 58 admissions' },
      ],
      result: 'On today’s enquiries, 66 seats stay empty.',
      note: 'The numbers are an example. Take yours from last year’s enquiry register. No register? Count for two weeks from today and use that.',
    },
    {
      type: 'paragraph',
      text: 'The share that matters is your own. Nobody can tell you a “normal” one: a school with a long waiting list and a new school on the next road can be ten times apart.',
    },
    { type: 'heading', text: 'What is the cheaper way to close the gap?' },
    {
      type: 'paragraph',
      text: 'More advertisements are the first idea in every meeting. Two other handles can do as much. Look at what each does to the same 124 seats.',
    },
    {
      type: 'bars',
      title: 'Enquiries needed to fill the school',
      points: [
        { label: 'Everything as last year', value: 496, display: '496' },
        { label: '20 fewer children leave', value: 416, display: '416' },
        { label: '65 in 100 visit, not 50', value: 382, display: '382', highlight: true },
      ],
      note: 'From the example. Half of the families who visit join, as last year: 65 visits give 32 or 33 admissions.',
    },
    {
      type: 'list',
      items: [
        '**More visits.** A family that has met the class teacher and seen the room decides. A family that got a fee card on WhatsApp compares. Give every caller a day and a time, not “come any day”.',
        '**Fewer leavers.** A child who stays needs no enquiry, no call and no discount. Ring the families your teachers named, this week, and ask what would make them stay.',
        '**More enquiries.** Do this last, and start with families who already trust you: brothers and sisters, and friends of your own parents.',
      ],
    },
    { type: 'heading', text: 'How many calls a day is that?' },
    {
      type: 'example',
      title: 'Example: 170 families still deciding',
      given: [
        { label: 'Families to follow', value: '170' },
        { label: 'Calls each, before they decide', value: '3' },
        { label: 'Working days to the middle of March', value: '60' },
      ],
      lines: [
        { text: 'Calls in all', sum: '170 × 3 = 510' },
        { text: 'Calls a day', sum: '510 ÷ 60 = 8.5' },
      ],
      result: 'Nine calls a day. One person, one hour, before lunch.',
      note: 'So it is rarely a question of staff. It is a question of whose job it is. Give the list to one named person.',
    },
    {
      type: 'paragraph',
      text: 'The words to send, from the first reply to the last message, are in our guide to [admission messages that get a reply](/blog/admission-open-messages-for-school-2027-28).',
    },
    { type: 'heading', text: 'Why did families choose another school?' },
    {
      type: 'paragraph',
      text: 'Ask them. Ten honest answers are worth more than a new banner. Send this to families who have said no, one at a time, and thank everyone who replies.',
    },
    {
      type: 'message',
      title: 'To a family that joined elsewhere',
      when: 'A week after they say no. Once only.',
      en: 'Namaste [name] ji. Thank you for considering [school name] for [child’s name]. We wish [child’s name] a happy year in the new school. Will you help us with one answer? What was the main reason: 1. distance or bus, 2. fees, 3. something you saw in the school, 4. we replied late, 5. another reason. A single number is enough. [Name], [school name]',
      hi: 'नमस्ते [नाम] जी। [बच्चे का नाम] के लिए [स्कूल का नाम] के बारे में सोचने के लिए धन्यवाद। नए स्कूल के लिए [बच्चे का नाम] को शुभकामनाएँ। एक बात बता दें तो हमें मदद मिलेगी। मुख्य कारण क्या था: 1. दूरी या बस, 2. फीस, 3. स्कूल में देखी कोई बात, 4. हमारा जवाब देर से मिला, 5. कुछ और। सिर्फ़ नंबर लिख देना काफ़ी है। [नाम], [स्कूल का नाम]',
    },
    {
      type: 'table',
      caption: 'What the answers tell you to do',
      columns: ['If many say', 'Look at', 'Not at'],
      rows: [
        ['Distance or bus', 'One new bus route, or a stop moved by 500 metres', 'A fee discount'],
        ['Fees', 'Smaller instalments, and a fee card with every head on it', 'Cutting the fee for everyone'],
        ['Something they saw', 'The gate, the toilets, how the front desk spoke', 'The website'],
        ['We replied late', 'Who answers the phone after 2 pm', 'More advertisements'],
      ],
    },
    { type: 'heading', text: 'What is an empty seat worth?' },
    {
      type: 'example',
      title: 'Example: the first year’s fees in 124 seats',
      given: [
        { label: 'Yearly fee', value: '₹30,000' },
        { label: 'Admission fee, once', value: '₹3,000' },
      ],
      lines: [
        { text: 'One new child, first year', sum: '₹30,000 + ₹3,000 = ₹33,000' },
        { text: 'All 124 seats', sum: '124 × ₹33,000 = ₹40,92,000' },
        { text: 'The 66 seats at risk', sum: '66 × ₹33,000 = ₹21,78,000' },
      ],
      result: 'Each seat left empty is ₹33,000 this year, and the same class is short again next year.',
      note: 'Fees are an example. Charge only what is on your published fee card. Up to Class 8 the Right to Education Act bars a capitation fee, with a fine of up to ten times the amount, and sets a fine for testing a child or the parents to choose who gets in.[^1]',
    },
    {
      type: 'tool',
      slug: 'school-capacity-planner',
      text: 'Type your rooms, class strengths, enquiries and last year’s share. It gives open seats, the admissions to expect, the follow-up calls a day and the first year’s fees.',
    },
    { type: 'heading', text: 'Which numbers do you look at every Monday?' },
    {
      type: 'checklist',
      title: 'Ten minutes, standing up',
      items: [
        'Open seats left in each class.',
        'New enquiries last week, and how each family heard of you.',
        'Visits last week, and visits fixed for this week.',
        'Families nobody has called for ten days.',
        'Classes within five children of 40, 80 or 120. [One child more can mean one more section](/blog/school-capacity-and-section-planning).',
      ],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot every enquiry has an owner, a stage and a next date. The office opens one list for today’s calls and one for families that have gone quiet, and admitting a child makes the student record.',
      href: '/solutions/admissions',
      label: 'See admissions',
    },
  ],
  hindiSummary: [
    'पहले हर कक्षा की खाली सीटें गिनें: कमरों की सीटें, घटा वे बच्चे जो रुक रहे हैं।',
    'पिछले साल 100 पूछताछ में से कितने दाखिले हुए, उससे भाग दें। पता चलेगा कि कितनी पूछताछ चाहिए।',
    'विज्ञापन से पहले दो काम करें: ज़्यादा परिवारों को स्कूल दिखाएँ, और कम बच्चों को जाने दें।',
    'फ़ॉलो-अप की सूची एक ही व्यक्ति को दें। रोज़ नौ फ़ोन अक्सर काफ़ी होते हैं।',
    'कक्षा 8 तक दाखिले के लिए बच्चे की परीक्षा लेना या कैपिटेशन फीस लेना मना है।',
  ],
  faqs: [
    {
      question: 'Should a school give a discount to fill seats?',
      answer: 'Be careful. Families talk, and next year everyone asks for it. A smaller first instalment or a sibling rule, written down and the same for all, costs less and is easier to explain.',
    },
    {
      question: 'When should we stop taking new children in a class?',
      answer: 'When the section is at its limit and there are not enough children for a proper new one. Keep a waiting list in the order families came, and tell each of them their place.',
    },
  ],
  sources: [
    {
      label: 'Right of Children to Free and Compulsory Education Act, 2009, sections 12 and 13 (PDF)',
      publisher: 'India Code',
      url: 'https://indiacode.nic.in/bitstream/123456789/2086/5/a2009-35.pdf',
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
    title: 'Find your own gap today',
    text: 'Your rooms, your classes and your enquiries. See the seats, the calls and the fees on one page.',
    href: '/free-tools/school-capacity-planner',
    label: 'Open the seats planner',
  },
};
