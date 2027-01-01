import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'automate-school-fee-reminders-whatsapp-upi-india',
  title: 'Automatic School Fee Reminders With UPI: How to Set Up',
  description:
    'Set up automatic school fee reminders with UPI: the three dates, who must be left out, when a fee is truly paid, the new UPI charge and the call that follows.',
  line: 'Three dates, one list of families to leave out, and a call at the end.',
  keyword: 'automatic school fee reminder with UPI link',
  topic: 'fees',
  audience: 'school accountants and owners',
  language: 'en',
  publishedOn: '2026-09-16',
  updatedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '3', label: 'reminders, and then a call' },
  answerFirst:
    'Set automatic fee reminders for three dates: 3 days before the due date, on the day, and 7 days after. Put one UPI link in each, leave out families who have paid or asked for time, and then stop. After the third message a person calls. Mark a fee as paid only when the money is in the bank.',
  atAGlance: [
    { label: 'Dates to set', value: 'Three days before, the due date, seven days after' },
    { label: 'After the third reminder', value: 'A call from the office, never a fourth message' },
    { label: 'When a fee is paid', value: 'When someone sees the money in the school’s bank account' },
    { label: 'UPI charge to the school since 15 October 2026', value: 'None up to ₹2,000. Above that, ₹5 a payment in the education category[^1]' },
    { label: 'Can it be added to the parent’s bill?', value: 'No, says NPCI[^2]' },
    { label: 'Words for each message', value: 'In our guide to fee reminder messages, in Hindi and English' },
  ],
  body: [
    { type: 'heading', text: 'Which dates should the computer send on?' },
    {
      type: 'timeline',
      title: 'One fee, due on the 10th',
      points: [
        { date: '7th', label: 'Heads-up', detail: 'The amount, the last date and the link. Nothing is late, so nothing sounds urgent.' },
        { date: '10th', label: 'Due today', detail: 'The same link again, only to those who have not paid.', highlight: true },
        { date: '17th', label: 'Still pending', detail: 'The last written reminder. It asks which day suits the family.' },
        { date: '18th to 20th', label: 'The office calls', detail: 'The computer’s work is over. The list goes to a person with a name.' },
      ],
      note: 'An example. Move the days to fit your calendar, but keep the number small and the end fixed.',
    },
    {
      type: 'paragraph',
      text: 'The ready words for each date are in [school fee reminder messages to copy](/blog/school-fee-reminder-messages-hindi-english). This guide is about the part behind them: what must be set right before you let a computer write to parents about money.',
    },
    { type: 'heading', text: 'Who must never get an automatic reminder?' },
    {
      type: 'paragraph',
      text: 'One wrong reminder costs more goodwill than ten right ones earn. Before you switch anything on, ask how the system knows each of these. If the answer is “the clerk removes them by hand”, it is not automatic yet.',
    },
    {
      type: 'table',
      caption: 'Check this list before every send',
      columns: ['The family', 'What should happen', 'Who decides'],
      rows: [
        ['Paid at the counter this morning', 'The cash receipt stops the reminder the same minute', 'The cashier, by writing the receipt'],
        ['Says it is paid, but you cannot see it', 'Reminders pause while you check the bank', 'The accountant'],
        ['Gave you a date', 'Nothing goes until that date has passed', 'The person who took the promise'],
        ['Is in difficulty', 'No reminder at all. The principal speaks to them', 'The principal'],
        ['Has three children in the school', 'One message with one total, not three on one evening', 'The fee register, which must link the children'],
        ['Has a concession', 'The amount asked is the amount after the concession', 'A named person who approved it, with the reason'],
      ],
      note: 'Never let software give a sibling concession because two surnames match. Link the children by hand, once.',
    },
    { type: 'heading', text: 'When is a fee really paid?' },
    {
      type: 'flow',
      title: 'From the link to the receipt',
      steps: [
        { title: 'Parent opens the link', text: 'This proves nothing. Many will open it and pay later.' },
        { title: 'Parent sends a screenshot', text: 'Useful for matching. Still not money.' },
        { title: 'Money is in the school’s account', text: 'Someone finds it in the bank app or statement.' },
        { title: 'Receipt with a number', text: 'Now the balance changes and reminders stop.' },
      ],
    },
    {
      type: 'paragraph',
      text: 'Ask a vendor to take a part payment in the demo. The balance should show what is left, and the family should stay on the list with the smaller amount. If the fee turns to “paid” because a link was opened or one part came in, your register will soon be wrong.',
    },
    { type: 'heading', text: 'What does a UPI payment cost the school now?' },
    {
      type: 'paragraph',
      text: 'This is new this session. Since 15 October 2026 a merchant’s bank may charge for UPI payments above ₹2,000. Canara Bank’s rate sheet, based on NPCI’s circular, puts schools in an education category at a flat ₹5 a payment. The general category is up to 0.40%, with a cap of ₹300.[^1] So the category on your account matters.',
    },
    {
      type: 'example',
      title: 'Example: 300 families pay a quarterly fee of ₹9,000 by UPI',
      given: [
        { label: 'Payments', value: '300, one from each family' },
        { label: 'Amount of each', value: '₹9,000' },
        { label: 'Education category', value: '₹5 a payment' },
        { label: 'General category', value: '0.40%, which is ₹36 on ₹9,000' },
      ],
      lines: [
        { text: 'If the bank has you as education', sum: '300 × ₹5 = ₹1,500' },
        { text: 'If the bank has you as general', sum: '300 × ₹36 = ₹10,800' },
        { text: 'Difference for one quarter', sum: '₹10,800 − ₹1,500 = ₹9,300' },
      ],
      result: 'One phone call to your branch can be worth ₹9,300 a quarter.',
      note: 'The families and the fee are an example. The rates are from Canara Bank’s sheet.[^1] Ask your own bank for its rate and for the category code on your UPI ID.',
    },
    {
      type: 'message',
      title: 'Question to your bank',
      when: 'Send it to the branch, and keep the reply with your bank papers.',
      en: 'Dear Sir or Madam,\nOur school collects fees by UPI in account number ending [last 4 digits].\n\n1. Which merchant category code is set on our UPI ID? We are a school.\n2. Since 15 October 2026, what do you charge us on each UPI payment, and above what amount?\n3. If the category is not education, what do you need from us to change it?\n\nPlease reply in writing.\n[Name, designation, school]',
    },
    {
      type: 'paragraph',
      text: 'NPCI says that the charge is the merchant’s and cannot be passed to the person who pays.[^2] So do not print “UPI charges extra” on the fee card.',
    },
    { type: 'heading', text: 'Should you do it by hand, or with software?' },
    {
      type: 'comparison',
      title: 'Three honest ways to send reminders',
      options: [
        { name: 'By hand from the office phone', bestFor: 'Up to about 40 pending families a month', good: ['No cost beyond time', 'Every message can be warm'], watch: ['The clerk forgets in exam week', 'A paid family gets reminded'] },
        { name: 'A list and a message maker', bestFor: 'One careful accountant and a tidy Excel sheet', good: ['Words are always right, in both languages', 'You press send, so you see each name'], watch: ['The list is only as fresh as this morning'] },
        { name: 'Software joined to the fee register', bestFor: 'Several hundred families, or several people taking payments', good: ['A receipt stops the reminder', 'The call list is ready on the 18th'], watch: ['A wrong fee structure now sends wrong amounts to everyone', 'Paid WhatsApp messages are billed by Meta, by type, when delivered[^3]'] },
      ],
    },
    {
      type: 'tool',
      slug: 'fee-reminder-message',
      text: 'The second way, free. Paste your dues list and it writes each family’s message in Hindi or English, by the date. You press send from your own phone.',
    },
    { type: 'heading', text: 'What do you say on the call?' },
    {
      type: 'paragraph',
      text: 'The third reminder brought no answer, so the problem is no longer memory. It may be money, a quarrel about the amount, or a changed number. Five minutes will tell you which.',
    },
    {
      type: 'steps',
      title: 'A call that ends with a date',
      items: [
        { title: 'Say who you are, then something true and good about the child', text: 'Not a trick. It tells the parent that the school knows the child, not only the balance.' },
        { title: 'Ask, do not announce', text: '“Did our messages reach you?” is better than “Your fee is pending since the 10th”.' },
        { title: 'Listen for the real reason', text: 'If it is money, offer two dates in place of one. If it is a dispute, write it down and say who will answer.' },
        { title: 'End with a date in the parent’s own words', text: '“So you will send half on the 25th?” Write the date, the amount and your name.' },
        { title: 'If it is hardship, stop there', text: 'Say that the principal will call, and take the family off the reminder list before you put the phone down.' },
      ],
    },
    { type: 'heading', text: 'Do reminders really work?' },
    {
      type: 'paragraph',
      text: 'They help a little, for people who meant to pay. In a large study of bank savers in Bolivia, monthly text reminders raised the share who made the required deposit by about 3 percentage points.[^4] That is savings, not school fees, and we have no measured result from a school to show you. Treat reminders as a way to free the office from a hundred small calls, so that it can make the ten that matter. Be careful of anyone who promises more.',
    },
    { type: 'heading', text: 'What should you test before you switch it on?' },
    {
      type: 'checklist',
      title: 'Run one month with your own staff as the parents',
      items: [
        'Three staff numbers are set up as families: one pays on time, one pays half, one does not pay.',
        'The one who paid at the counter got no reminder that evening.',
        'The one who paid half was asked only for the rest.',
        'The link opened in the phone’s UPI app and showed the school’s own account name.',
        'Nothing went out at night, on a holiday, or to a class group.',
        'The list on the 18th had the right name on it, and only that one.',
      ],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'SchoolingRoot sends these three reminders by email, pauses them for a promise or a hardship, and keeps the list to call. They go on WhatsApp once Meta approves the school’s own number. Parents pay straight into the school’s account.',
      href: '/features/whatsapp-fee-recovery-upi',
      label: 'See fee reminders',
    },
  ],
  hindiSummary: [
    'रिमाइंडर तीन ही रखिए: आखिरी तारीख से तीन दिन पहले, उसी दिन, और सात दिन बाद। उसके बाद ऑफ़िस से फ़ोन जाए।',
    'जिसने फीस दे दी, जिसने तारीख बताई या जो परिवार मुश्किल में है, उसे अपने-आप रिमाइंडर नहीं जाना चाहिए।',
    'लिंक खुलने या स्क्रीनशॉट आने से फीस जमा नहीं मानी जाती। पैसा बैंक में दिखे, तभी रसीद दीजिए।',
    '15 अक्टूबर 2026 से ₹2,000 से ऊपर के UPI भुगतान पर स्कूल से शुल्क लिया जा सकता है। बैंक से पूछिए कि आपका खाता शिक्षा श्रेणी में है या नहीं।',
    'यह शुल्क अभिभावक से नहीं लिया जा सकता।',
  ],
  faqs: [
    {
      question: 'Can parents still pay in cash?',
      answer: 'Yes. The cashier writes a numbered receipt in the same register, and that receipt is what stops the reminders. Trouble starts only when cash goes into one book and UPI into another.',
    },
    {
      question: 'Should monthly bus fees have their own reminders?',
      answer: 'Put them in the same message as the tuition fee where the due date is the same. Two messages on one day about two small amounts feel like four.',
    },
    {
      question: 'Is a UPI link safer than sending the UPI ID?',
      answer: 'Both lead to the same account. A link saves typing mistakes. In either case tell parents which account name they should see before they enter the PIN, and never change it without a printed notice.',
    },
  ],
  sources: [
    { label: 'MDR on UPI merchant transactions, rates by category (PDF)', publisher: 'Canara Bank, 2026', url: 'https://www.canarabank.bank.in/documents/d/guest/upi-mdr-v1-0', checkedOn: '2027-01-01' },
    { label: 'UPI charges from 15 October: who pays, and can merchants charge customers? NPCI answers', publisher: 'Oneindia, 2026', url: 'https://www.oneindia.com/business/upi-charges-from-15-october-who-pays-0-4-percent-mdr-can-merchants-charge-customers-npci-answers-8206189.html', checkedOn: '2027-01-01' },
    { label: 'Pricing on the WhatsApp Business Platform', publisher: 'Meta', url: 'https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing', checkedOn: '2027-01-01' },
    { label: 'Text message reminders and saving in Bolivia (study summary)', publisher: 'Abdul Latif Jameel Poverty Action Lab', url: 'https://www.povertyactionlab.org/print/pdf/node/1542?lang=en', checkedOn: '2027-01-01' },
  ],
  nextStep: {
    title: 'Start with this month’s list',
    text: 'Note who promised what, and who must not be reminded. The tracker shows today’s calls and keeps families in difficulty apart.',
    href: '/free-tools/fee-promise-tracker',
    label: 'Open the promise tracker',
  },
};
