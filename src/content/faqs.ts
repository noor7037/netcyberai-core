import type { FaqItem } from '@/components/content/FaqBlock';

// Frequently asked questions for the conversion pages (Decision Log C79).
// Every answer states only what is true today; commercial promises match
// confirmed claims in src/content/pricing.ts.

const goLive: FaqItem = {
  question: 'How fast can our school go live?',
  answer:
    'In under 24 hours once your student list is ready as an Excel or CSV file. If your records are on paper or in old software, our team prepares and uploads them for you, free, and we agree a date together.',
};

const noExcel: FaqItem = {
  question: 'Our student data is not in Excel. Can you still onboard us?',
  answer:
    'Yes. Send photos of your registers or an export from your current software. Our team prepares the data, checks every row and uploads it for you at no cost.',
};

const training: FaqItem = {
  question: 'Do you train our teachers, office staff and accountants?',
  answer: 'Yes. Setup and staff training are free. We train each role on the screens it will use, and we are on WhatsApp when questions come up later.',
};

const dataSafe: FaqItem = {
  question: 'Is our school’s data safe?',
  answer:
    'Your data is stored in India, each school is kept separate by row-level security in the database, and nothing is sent to parents until you switch WhatsApp on. You own your data.',
};

// /book-demo, the one page for a school that wants to talk to us: what Get started and Start a pilot answered is here too.
export const BOOK_DEMO_FAQS: FaqItem[] = [
  {
    question: 'What happens after I send this form?',
    answer: 'A person on our team reads it and calls or messages you on the number you shared, to understand your school before suggesting anything.',
  },
  {
    question: 'Is the demo really free?',
    answer: 'Yes. The demo is free, with no obligation and no payment details asked. We show SchoolingRoot using your own classes and questions.',
  },
  {
    question: 'How long does a demo take, and who should join?',
    answer: 'Usually under an hour, on a video call or in person. The principal and whoever handles fees or admissions get the most from it.',
  },
  {
    question: 'Are there setup fees or a contract lock-in?',
    answer: 'No setup fees, and you can cancel anytime with no questions asked. Your first month is free, with full capabilities.',
  },
  goLive,
  noExcel,
  training,
  {
    question: 'If we start with a few classes, will parents get messages without our approval?',
    answer: 'No. Outbound WhatsApp starts switched off for every new school. It is turned on only when you decide you are ready.',
  },
  {
    question: 'Do we have to roll out to the whole school afterwards?',
    answer: 'No. Starting with a few classes is not a contract to expand. You review the results with us and decide what comes next.',
  },
  dataSafe,
];

export const FREE_TOOLS_FAQS: FaqItem[] = [
  {
    question: 'Are the free tools really free?',
    answer: 'Yes. Every tool and certificate generator is free and unlimited, with no login and no watermark, including certificates for a whole class from one CSV file.',
  },
  {
    question: 'Is anything I type sent to SchoolingRoot?',
    answer: 'No. The tools run in your browser and nothing is uploaded or saved on our side. Your school’s own details can be saved in this browser so every tool fills them in; student details stay in the tab unless you save them to a file.',
  },
  {
    question: 'Can I print or share the results?',
    answer: 'Yes. Every tool prints and downloads an A4 PDF, and calculators export CSV and share by WhatsApp or email with a link that carries numbers only.',
  },
  {
    question: 'What does SchoolingRoot add on top of the free tools?',
    answer: 'The full platform does these jobs automatically from your school’s own records: bulk certificates, sending them to parents on WhatsApp, fee reminders, attendance alerts and reports on a schedule.',
  },
];

export const PRODUCT_TOUR_FAQS: FaqItem[] = [
  {
    question: 'Is the data in the product tour real?',
    answer: 'No. The tour shows example data, so no real child or family appears anywhere on this website.',
  },
  {
    question: 'Are all the screens in the tour working today?',
    answer: 'The list above says which parts a school can use now, which wait for its WhatsApp number and which are in development.',
  },
  {
    question: 'Can I see it with my own school’s data?',
    answer: 'Yes. Book a free demo and we walk through SchoolingRoot with your own classes during onboarding.',
  },
  goLive,
];

// The home page's five.
export const HOME_FAQS: FaqItem[] = [
  {
    question: 'What is SchoolingRoot?',
    answer:
      'An AI-powered schooling ecosystem for Indian schools and families. The school app keeps one record for the principal, the office and the teachers. TopperRoot gives a child an AI tutor and study chapters at home. School Link joins the two when the school and the family want it.',
  },
  {
    question: 'Do parents need to install an app?',
    answer:
      'No. School updates are written for WhatsApp, and they start once the school’s own WhatsApp number is switched on. Parents who want to see attendance, homework and marks at any time, or want help with study at home, use TopperRoot.',
  },
  {
    question: 'What can we use from the first day?',
    answer:
      'Student records, attendance, homework, fees with receipts, exams, report cards and certificates. Messages to parents wait for your school’s WhatsApp number. The pricing page marks each part as available now or still being built.',
  },
  {
    question: 'How do we move from our registers or old software?',
    answer: goLive.answer,
  },
  {
    question: 'What if we want to stop?',
    answer: 'You can leave at any time, with no lock-in and no questions asked. The records belong to your school, and the main ones download as CSV files.',
  },
];
export const PRICING_SETUP_FAQ = noExcel;
