// The public site's menu and footer: one short list of plain links. The header and footer run in every page's browser
// bundle, so this file imports nothing; nav.test.ts checks that every address is a real page and no redirect.

export interface NavLink {
  href: string;
  label: string;
  note?: string;
  // The app's own mark, for the four products.
  mark?: string;
  // The link's words are Hindi.
  hi?: true;
}

export const NAV_APPS: NavLink[] = [
  { href: '/products/school-management', label: 'School app', note: 'For the principal and the office', mark: '/brand/schoolingroot-icon.svg' },
  { href: '/solutions/teacher', label: 'TeacherRoot', note: 'The teacher’s day, on a phone', mark: '/brand/teacherroot-icon.svg' },
  { href: '/topperroot', label: 'TopperRoot', note: 'AI tutor and chapters for a child', mark: '/brand/topperroot-icon.svg' },
  { href: '/products/focus-lock', label: 'Focus Lock', note: 'Study first, then games', mark: '/brand/focuslock-icon.svg' },
];

export const NAV_JOBS: NavLink[] = [
  { href: '/products/fees-billing', label: 'Fees and receipts' },
  { href: '/products/academics', label: 'Exams and report cards' },
  { href: '/products/attendance-safety', label: 'Attendance' },
  { href: '/products/parent-engagement', label: 'Parents and messages' },
  { href: '/products/compliance-security', label: 'Compliance' },
];

export const NAV_TOOLS: NavLink[] = [
  { href: '/free-tools/transfer-certificate-generator', label: 'Transfer certificate', note: 'Hindi and English' },
  { href: '/free-tools/report-card-generator', label: 'Report card', note: 'Totals and grades worked out' },
  { href: '/free-tools/fee-receipt-generator', label: 'Fee receipt', note: 'Parent and office copies' },
  { href: '/free-tools/bonafide-certificate-generator', label: 'Bonafide certificate', note: 'Two on a page' },
  { href: '/free-tools/student-data-check', label: 'Student data check', note: 'For UDISE+ and APAAR' },
  { href: '/free-tools/lesson-plan-worksheet-maker', label: 'Lesson plan and worksheet', note: 'For teachers' },
];

export const NAV_PLAIN: NavLink[] = [
  { href: '/pricing', label: 'Pricing' },
  { href: '/blog', label: 'Blog' },
  { href: '/topperroot', label: 'For parents' },
];

export const FOOTER_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: 'Products',
    links: [...NAV_APPS.map(({ href, label }) => ({ href, label })), { href: '/product-tour', label: 'Product tour' }],
  },
  {
    title: 'For schools',
    links: [
      { href: '/free-tools', label: 'Free tools' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/book-demo', label: 'Book a demo' },
      { href: '/brochure', label: 'Brochure' },
    ],
  },
  {
    title: 'Read',
    links: [
      { href: '/blog', label: 'Blog' },
      { href: '/help', label: 'Help guides' },
      { href: '/hi/school-management-software', label: 'स्कूल मैनेजमेंट सॉफ्टवेयर', hi: true },
      { href: '/hi/school-fee-software', label: 'स्कूल फीस सॉफ्टवेयर', hi: true },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/security/data-ownership', label: 'Your data' },
      { href: '/login', label: 'Log in' },
    ],
  },
];
