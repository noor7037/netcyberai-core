import type { Faq } from './catalog';

// The common questions, on /support. The pages that used to live under /resources were folded into the page that answers
// the same need (FOLDED_PAGES in next.config.js): an empty page that says "coming" helps nobody.
//
// This file stays light and does not import the prices: it must not add weight to pages that only need a link.
export const supportQuestions: Faq[] = [
  { question: 'Do parents need to install an app?', answer: 'No. School updates come to parents on WhatsApp, once Meta approves the school’s own number. A family that also wants the tutor and the chapters at home can use TopperRoot.' },
  { question: 'Who owns the data?', answer: 'The school. The principal and the school admin can download the main records as CSV files today, on every paid plan. One file holding everything is planned but not live yet.' },
  { question: 'How do we start?', answer: 'We set up your school, bring in your student list and train your staff, free. Messages to parents stay off until you are ready, and you can begin with a few classes.' },
  { question: 'What does it cost?', answer: 'Starter, Growth and Compass are priced for each enrolled student, monthly or yearly with two months free. Today’s prices and a calculator are on the Pricing page. The first month is free and there is no setup fee.' },
  { question: 'What can a school use today?', answer: 'Each product page lists what works today, what waits for your WhatsApp number and what is not built yet. The pricing page has the whole list, plan by plan.' },
  { question: 'Are teachers or children ranked?', answer: 'No. There is no teacher score and no class rank. A child is compared only with their own past.' },
];

// The old section list. Nothing is listed under /resources any more; kept empty for the footer, which still maps over it.
export const resourceSections: { slug: string; name: string }[] = [];
