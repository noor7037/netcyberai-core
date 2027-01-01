import type { GuidePost } from '../contract';

export const post: GuidePost = {
  standard: 2,
  slug: 'collect-school-fees-upi-bank-matching',
  title: 'Collecting School Fees by UPI: Setup, Receipts, Matching',
  description:
    'How a school takes fees by UPI without losing track: what to ask the bank for, what it costs now, a parent message, and a filled example of matching the bank.',
  line: 'What to ask the bank, what it costs now, and how to match every payment.',
  keyword: 'school fee payment UPI',
  topic: 'fees',
  audience: 'school owners and accountants',
  language: 'en',
  publishedOn: '2027-01-01',
  factsCheckedOn: '2027-01-01',
  cover: { figure: '₹5 lakh', label: 'most in one UPI fee payment' },
  answerFirst:
    'Ask your bank for a UPI QR in the school’s own name, and ask it to list you as a verified education merchant. Tell parents to type the admission number in the note. Each day, match the payments with the bank statement, never with a screenshot, and give a numbered receipt the same day.',
  atAGlance: [
    { label: 'Whose account', value: 'The school’s or the trust’s. Never a teacher’s or the accountant’s own' },
    { label: 'Most in one payment', value: '₹5 lakh, but only if the bank has listed the school as a verified merchant. Otherwise the old ₹1 lakh[^1]' },
    { label: 'UPI merchant charge today', value: 'None. A new charge was announced, then put on hold with no new date[^2]' },
    { label: 'Proof that you were paid', value: 'The credit in your bank statement' },
    { label: 'Money left the parent, not received', value: 'Comes back to the parent within 5 days[^3]' },
  ],
  body: [
    { type: 'heading', text: 'Which kind of UPI setup suits your school?' },
    {
      type: 'paragraph',
      text: 'In October 2025 the education ministry asked states and its own boards to move admission and exam fees to UPI and other digital payments.[^4] Most parents were ahead of that letter. What schools still lack is a way to know which payment belongs to which child, so choose the setup by that question first.',
    },
    {
      type: 'comparison',
      title: 'Three ways to take UPI',
      options: [
        {
          name: 'One QR at the counter',
          bestFor: 'Up to about 150 students, with someone at the desk',
          good: ['The quickest to start', 'The parent shows the phone, you write the receipt'],
          watch: ['Nothing tells you who paid when the parent pays from home'],
        },
        {
          name: 'A QR or link for each bill',
          bestFor: 'Most schools, and every parent who pays from home',
          good: ['The amount and the child’s number are filled in already', 'Matching takes minutes'],
          watch: ['Needs software that makes the link. Ask whose account the money reaches'],
        },
        {
          name: 'A payment gateway',
          bestFor: 'Large schools that also want cards and net banking',
          good: ['One report for every kind of payment'],
          watch: ['The gateway has its own charges, and may pay you a day or more later. Read both lines before you sign'],
        },
      ],
    },
    { type: 'heading', text: 'What should you ask the bank for?' },
    {
      type: 'checklist',
      title: 'Take this list to your branch',
      items: [
        'A **merchant** UPI ID and QR on the school’s current account, in the school’s name as parents know it. A personal QR shows a person’s name, and parents are right to worry.',
        'The **education** category, and a place on the bank’s list of verified merchants. NPCI allows the higher limit only to merchants the bank has checked.[^1]',
        'A **statement you can download as Excel or CSV** every day, with the payer’s note and the UPI reference number in it.',
        'An SMS or app alert for each credit, to the school’s phone and not to one person’s.',
        'The name and number of the person to call when a payment is stuck.',
        'In writing: what the bank charges you today, and how much notice you get before it changes.',
      ],
    },
    { type: 'heading', text: 'Does UPI cost the school anything?' },
    {
      type: 'paragraph',
      text: 'Today, no. But have a plan, because this nearly changed. A charge on merchants for UPI payments above ₹2,000 was to start on 15 October 2026. It was deferred, and in late December 2026 the government told the Rajya Sabha that there is no new date. Until NPCI says otherwise, UPI stays without a merchant charge.[^2]',
    },
    {
      type: 'example',
      title: 'Example: what the planned charge would cost a school',
      given: [
        { label: 'Families paying by UPI', value: '400' },
        { label: 'Payments a year', value: '4 each, all above ₹2,000' },
        { label: 'Planned charge for education', value: '₹5 a payment' },
      ],
      lines: [
        { text: 'Payments in a year', sum: '400 × 4 = 1,600' },
        { text: 'If the charge begins', sum: '1,600 × ₹5 = ₹8,000' },
        { text: 'If the same families paid monthly', sum: '400 × 12 × ₹5 = ₹24,000' },
      ],
      result: 'A small cost, and quarterly billing makes it smaller.',
      note: 'The flat ₹5 for education comes from one bank’s published list for the October start, now on hold.[^5] The families are an example. As planned, a merchant may not add the charge to what the customer pays,[^6] so do not print a “UPI fee” on your bill.',
    },
    { type: 'heading', text: 'What do you tell parents?' },
    {
      type: 'message',
      title: 'How to pay school fees by UPI',
      when: 'Once, when you start, and again at the beginning of each session. Send the QR picture with it.',
      en: 'Dear parent,\nYou can now pay school fees by UPI.\n\nUPI ID: [school’s UPI ID]\nName you will see: [name on the account]\n\n1. Check that the name matches before you pay.\n2. In the note, type the admission number and month, like 1182 April.\n3. Pay for each child separately, even if you have two children here.\n\nYour receipt will come by the next working day. We will never ask for your PIN or an OTP.\n[School name], [office number]',
      hi: 'प्रिय अभिभावक,\nअब आप स्कूल की फीस UPI से जमा कर सकते हैं।\n\nUPI ID: [स्कूल की UPI ID]\nआपको यह नाम दिखेगा: [खाते का नाम]\n\n1. पैसे भेजने से पहले नाम मिला लें।\n2. नोट में एडमिशन नंबर और महीना लिखें, जैसे 1182 अप्रैल।\n3. दो बच्चे हों तो दोनों की फीस अलग-अलग भेजें।\n\nरसीद अगले कामकाजी दिन तक मिल जाएगी। हम कभी PIN या OTP नहीं माँगते।\n[स्कूल का नाम], [ऑफ़िस का नंबर]',
    },
    {
      type: 'paragraph',
      text: 'For the reminders that carry this UPI ID, see [messages in Hindi and English](/blog/school-fee-reminder-messages-hindi-english) and [when to send them automatically](/blog/automate-school-fee-reminders-whatsapp-upi-india).',
    },
    { type: 'heading', text: 'How do you match payments with the bank?' },
    {
      type: 'paragraph',
      text: 'Download yesterday’s statement, put it beside your dues list and go line by line. Every credit gets one of four answers. Below is one morning’s work, filled in.',
    },
    {
      type: 'table',
      caption: 'Example: five credits on one day',
      columns: ['Bank shows', 'Note typed', 'Your dues list says', 'What you do'],
      rows: [
        ['₹6,500', '1182 April', 'Adm. 1182 owes ₹6,500', '**Matched.** Receipt today'],
        ['₹6,500', 'school fees', 'Nine children owe ₹6,500', '**Ask.** Search the payer’s phone number in your parent list, then call'],
        ['₹13,000', '1040 April', 'Adm. 1040 owes ₹6,500, and so does a sister', '**Split.** Confirm with the parent, then two receipts'],
        ['₹5,000', '1215', 'Adm. 1215 owes ₹7,200', '**Part payment.** Receipt for ₹5,000, balance ₹2,200'],
        ['₹1', '(blank)', 'Nothing', '**Ignore until tomorrow.** Parents often send ₹1 to test'],
      ],
      note: 'Example figures. If the parent paid but the bank shows nothing, the money is on its way back to the parent.[^3] Keep unmatched credits on their own list with the date. At the month’s end that list should be empty.',
    },
    {
      type: 'steps',
      title: 'The same fifteen minutes every morning',
      items: [
        { title: 'Download the statement', text: 'Yesterday only, so the list stays short.' },
        { title: 'Match by admission number, then by amount', text: 'The amount alone is never enough, because a whole class owes the same figure.' },
        { title: 'Write the UPI reference in your fee record', text: 'It is the one number that both the parent’s phone and your bank show.' },
        { title: 'Make the receipt', text: 'Date it the day the money reached the bank. Our [guide to what a receipt must say](/blog/school-fees-rasid-mein-kya-likhen) is in Hindi.' },
        { title: 'Compare two totals', text: 'Receipts made today and credits matched today must be the same. If not, stop and find the difference before the next day’s list arrives.' },
      ],
    },
    { type: 'heading', text: 'What if the parent paid and you did not get it?' },
    {
      type: 'flow',
      title: 'A payment that is stuck',
      steps: [
        { title: 'Ask for the reference', text: 'The UPI reference, date and amount. Not only a picture.' },
        { title: 'Look in the statement', text: 'Not in the SMS alerts, which can be late or missing.' },
        { title: 'Not there: wait', text: 'The bank must return it to the parent within 5 days.' },
        { title: 'Still nothing', text: 'The parent complains in their UPI app or to their bank, which owes ₹100 for each day after that.' },
      ],
      note: 'The 5 days are for payments to a merchant. If the parent sent it as a transfer to an ordinary account, it is 1 day.[^3] Stop fee reminders to this family until it is settled.',
    },
    { type: 'heading', text: 'Where do schools lose money?' },
    {
      type: 'list',
      items: [
        '**Screenshots.** A picture can be edited, and a “pending” payment looks almost like a finished one. No credit, no receipt.',
        '**A helpful staff member’s QR.** It begins on a day the network is down and quietly goes on. If the school’s QR fails, take cash or wait.',
        '**A sticker over your sticker.** Once a week, scan the QR at the counter yourself and read the name that appears.',
        '**Refunds from the cash box.** Return UPI money by bank transfer to the same parent, so the two entries cancel each other.',
      ],
    },
    {
      type: 'product',
      status: 'works today',
      text: 'In SchoolingRoot parents pay by UPI straight into the school’s own bank account. The office confirms each payment, one by one or by uploading the bank statement, and only then is a numbered receipt made.',
      href: '/products/fees-billing',
      label: 'See fees and billing',
    },
  ],
  hindiSummary: [
    'बैंक से स्कूल के नाम का मर्चेंट UPI QR लें। किसी टीचर या अकाउंटेंट का निजी QR कभी न लगाएँ।',
    'अभिभावक से कहें कि नोट में एडमिशन नंबर और महीना लिखें, और हर बच्चे की फीस अलग भेजें।',
    'रसीद स्क्रीनशॉट देखकर नहीं, बैंक स्टेटमेंट में पैसा देखकर बनाएँ।',
    'अभी UPI पर स्कूल से कोई चार्ज नहीं लगता। नया चार्ज टाल दिया गया है और नई तारीख नहीं आई है।',
    'पैसा कट गया पर स्कूल को नहीं मिला तो 5 दिन में अभिभावक के खाते में लौट आता है।',
  ],
  faqs: [
    {
      question: 'Can a parent pay from someone else’s UPI?',
      answer: 'Yes, and it happens often: an uncle, a grandparent or an employer pays. Ask for the admission number in the note, and write the receipt in the child’s name, with the payer’s name beside the reference.',
    },
    {
      question: 'Why does a large payment fail when the limit is higher?',
      answer: 'The parent’s own bank or UPI app may allow less in a day. Let them pay in two parts or by NEFT, and give one receipt for each credit.',
    },
  ],
  sources: [
    {
      label: 'NPCI directs members to comply with RBI’s UPI transaction limit decision',
      publisher: 'Business Standard, 2 January 2024',
      url: 'https://www.business-standard.com/finance/news/npci-directs-members-to-comply-with-rbi-s-upi-transaction-limit-decision-124010200986_1.html',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Centre defers implementation of proposed MDR framework for UPI transactions',
      publisher: 'News On AIR, 24 December 2026',
      url: 'https://newsonair.gov.in/centre-defers-implementation-of-proposed-mdr-framework-for-upi-transactions/',
      checkedOn: '2027-01-01',
    },
    {
      label: 'Failed UPI payment? Why some refunds take one day and others five days under RBI rules',
      publisher: 'Business Today, 27 December 2026',
      url: 'https://www.businesstoday.in/personal-finance/story/failed-upi-payment-why-some-refunds-take-one-day-and-others-five-days-under-rbi-rules-575762-2026-12-27',
      checkedOn: '2027-01-01',
    },
    {
      label: 'States and boards asked to take school fees through UPI and digital payments (PDF)',
      publisher: 'Ministry of Education, October 2025',
      url: 'https://dsel.education.gov.in/sites/default/files/update/PIB2177798.pdf',
      checkedOn: '2027-01-01',
    },
    {
      label: 'UPI merchant charges by category, planned from 15 October 2026 (PDF)',
      publisher: 'Canara Bank',
      url: 'https://www.canarabank.bank.in/documents/d/guest/upi-mdr-v1-0',
      checkedOn: '2027-01-01',
    },
    {
      label: 'UPI MDR explained: no charges for consumers',
      publisher: 'SCC Online, 16 September 2026',
      url: 'https://www.scconline.com/blog/post/2026/09/16/npci-released-upi-mdr-faqs-explained/',
      checkedOn: '2027-01-01',
    },
  ],
  nextStep: {
    title: 'Make the receipt while the statement is open',
    text: 'Type the student, the fee and the UPI reference. The parent copy and the office copy print on one page.',
    href: '/free-tools/fee-receipt-generator',
    label: 'Open the fee receipt maker',
  },
};
