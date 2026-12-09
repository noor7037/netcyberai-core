// Which slides of the founder's masterclass deck (public/showcase/schoolingroot-masterclass.html, C606) each product and
// role page shows. Each id is a slide's own id in the deck; test/content/deck-slides.test.ts checks they all exist.
export const MASTERCLASS = '/showcase/schoolingroot-masterclass.html';
export const FILM = '/showcase/schoolingroot-film.html';

export type DeckSlide = { id: string; caption: string };

export const PAGE_SLIDES: Record<string, DeckSlide[]> = {
  'school-management': [
    { id: 'w15-office', caption: 'The office: fees, admissions and certificates' },
    { id: 'w09-syllabus', caption: 'One click sets up the whole school on day one' },
  ],
  'ai-insights': [
    { id: 'w13-early', caption: 'Early Warning names the children who need help' },
    { id: 'w14-ask', caption: 'Ask SchoolingRoot a question in plain words' },
  ],
  'parent-engagement': [
    { id: 'wa-all', caption: 'WhatsApp on the school’s own number' },
    { id: 'fam-p-daily', caption: 'The daily note and homework, for the parent' },
  ],
  'family-app': [
    { id: 'fam-s-home', caption: 'What the child sees: Home' },
    { id: 'w43-tutor', caption: 'The AI tutor at 9:20 PM' },
  ],
  'focus-lock': [
    { id: 'fam-s-focus', caption: 'What the child sees: Focus Lock' },
    { id: 'w54-focus', caption: 'Focus Lock in the parent area' },
  ],
  'fees-billing': [
    { id: 'w16-fees', caption: 'Fees without awkward calls' },
    { id: 'wa-pay', caption: 'Pay the fee inside the WhatsApp chat' },
  ],
  'attendance-safety': [
    { id: 'w25-attendance', caption: 'Attendance in the first period' },
    { id: 'w11-absence', caption: 'Chronic absence, seen early' },
  ],
  academics: [
    { id: 'w24-taught', caption: 'What was taught today' },
    { id: 'w34-paper', caption: 'Every paper made only from what was taught' },
  ],
  communication: [
    { id: 'wa-all', caption: 'WhatsApp on the school’s own number' },
    { id: 'fam-p-notices', caption: 'Notices and PTM booking' },
  ],
  'compliance-security': [
    { id: 'w56-privacy', caption: 'Trust, inside the parent area' },
    { id: 'w61-sendgate', caption: 'A messaging limit for every school' },
  ],
  'reports-analytics': [
    { id: 'w10-dash', caption: 'The principal’s morning' },
    { id: 'w37-reportcards', caption: 'Report cards in one click' },
  ],
  principal: [
    { id: 'w10-dash', caption: 'The principal’s morning' },
    { id: 'w13-early', caption: 'Early Warning names the children who need help' },
  ],
  'school-admin': [
    { id: 'w08-register', caption: 'Monday, 8 AM in the school office' },
    { id: 'w15-office', caption: 'The office: fees, admissions and certificates' },
  ],
  teacher: [
    { id: 'w23-onephone', caption: 'A teacher’s whole day on one phone' },
    { id: 'w27-copilot', caption: 'Teacher Copilot' },
  ],
  finance: [
    { id: 'payroll', caption: 'Payroll at month end' },
    { id: 'w16-fees', caption: 'Fees without awkward calls' },
  ],
  admissions: [
    { id: 'w15-office', caption: 'The office: fees, admissions and certificates' },
    { id: 'w18-certificate', caption: 'Certificates without the queue' },
  ],
  'multi-school': [
    { id: 'w62-control', caption: 'A new school set up on one screen' },
    { id: 'w10-dash', caption: 'The principal’s morning' },
  ],
  cbse: [
    { id: 'w09-syllabus', caption: 'One click sets up the whole school on day one' },
    { id: 'w34-paper', caption: 'Every paper made only from what was taught' },
  ],
  'budget-private-schools': [
    { id: 'w64-free', caption: 'The small school with no budget' },
    { id: 'w15-office', caption: 'The office: fees, admissions and certificates' },
  ],
  families: [
    { id: 'fam-p-results', caption: 'The result, with the checked copy' },
    { id: 'fam-p-daily', caption: 'The daily note and homework, for the parent' },
  ],
};

export const slideSrc = (id: string) => `${MASTERCLASS}?slide=${encodeURIComponent(id)}&embed`;
