import { EMAIL_RE, countryCodeOf, toE164, type PhoneValue } from '@/lib/leads/contact';

// The website's one enquiry form (src/components/marketing/EnquiryForm.tsx): what each door asks, how it is checked,
// and the one body it sends to /api/public/leads. Every door asks a school for three things: a name, a WhatsApp number,
// and the school with its city in one field. Email is never required.
//   demo      /book-demo, with a folded "Help us prepare" block of taps
//   callback  /contact#callback
//   quote     /pricing#quote, which also needs the number of students
//   contact   /contact, a message from a school, a parent or anyone else
//
// The optional taps are asked before the send, never after it. A follow-up after the send would need a public write to a
// stored lead, and the public role may only insert and read leads (20260925061202_leads_table.sql), which is how it
// should stay.

export type EnquiryKind = 'demo' | 'callback' | 'quote' | 'contact';
export type Enquirer = 'school' | 'parent' | 'other';

export const ENQUIRERS: readonly { value: Enquirer; label: string; orgType: string }[] = [
  { value: 'school', label: 'School', orgType: 'School' },
  { value: 'parent', label: 'Parent', orgType: 'Parent' },
  { value: 'other', label: 'Other', orgType: 'Other' },
];

// leads.school_name may not be empty, and a parent is never asked for a school. The server writes these words there, so
// Control shows plainly that no school was given; org_type holds who wrote.
const NO_SCHOOL: Readonly<Record<string, string>> = { Parent: 'Parent enquiry', Other: 'General enquiry' };
export const noSchoolNameFor = (orgType: string | null): string | null => (orgType !== null && Object.hasOwn(NO_SCHOOL, orgType) ? NO_SCHOOL[orgType] : null);
export const isNoSchoolName = (schoolName: string): boolean => Object.values(NO_SCHOOL).includes(schoolName);

type Choice = { value: string; label: string };
// Kept in preferred_time, as words Control shows as they are, beside the day the request arrived.
export const CALL_WHEN: readonly Choice[] = [
  { value: 'Call today', label: 'Today' },
  { value: 'Call tomorrow', label: 'Tomorrow' },
  { value: 'Call this week', label: 'This week' },
];
export const STUDENT_BANDS: readonly Choice[] = [
  { value: 'Under 200', label: 'Under 200' },
  { value: '200-500', label: '200 to 500' },
  { value: '500-1,000', label: '500 to 1,000' },
  { value: '1,000-2,500', label: '1,000 to 2,500' },
  { value: '2,500+', label: 'Over 2,500' },
];
export const HEADACHES: readonly Choice[] = ['Fees', 'Exams and report cards', 'Talking to parents', 'Paperwork'].map((v) => ({ value: v, label: v }));
export const START_WITH: readonly Choice[] = ['A few classes first', 'The whole school'].map((v) => ({ value: v, label: v }));

export type EnquiryValues = {
  enquirer: Enquirer;
  contactName: string;
  phone: PhoneValue;
  schoolName: string;
  message: string;
  contactEmail: string;
  callWhen: string;
  studentCountBand: string;
  headache: string;
  startWith: string;
};
export type EnquiryErrors = Partial<Record<keyof EnquiryValues, string>>;

const asksSchool = (kind: EnquiryKind, v: EnquiryValues) => kind !== 'contact' || v.enquirer === 'school';

// In the order the fields show, so the first error is the first field to go back to.
export function checkEnquiry(kind: EnquiryKind, v: EnquiryValues): EnquiryErrors {
  const e: EnquiryErrors = {};
  if (!v.contactName.trim()) e.contactName = 'Please enter your name.';
  if (!toE164(countryCodeOf(v.phone), v.phone.phone)) e.phone = 'Please check the number and the country code.';
  if (asksSchool(kind, v) && !v.schoolName.trim()) e.schoolName = 'Please enter your school and its city.';
  if (kind === 'quote' && !v.studentCountBand) e.studentCountBand = 'Please choose the number of students.';
  if (kind === 'contact' && !v.message.trim()) e.message = 'Please write your message.';
  if (v.contactEmail.trim() && !EMAIL_RE.test(v.contactEmail.trim())) e.contactEmail = 'Please check the email address, or leave it empty.';
  return e;
}

const SOURCE = { demo: 'book_demo', callback: 'callback', quote: 'quote', contact: 'contact' } as const;

// Only what this door showed is sent.
export function enquiryBody(kind: EnquiryKind, v: EnquiryValues, website: string): Record<string, unknown> {
  const body: Record<string, unknown> = {
    source: SOURCE[kind],
    contactName: v.contactName,
    contactPhone: v.phone.phone,
    countryCode: countryCodeOf(v.phone),
    website,
  };
  if (asksSchool(kind, v)) body.schoolName = v.schoolName;
  if (kind === 'contact') {
    body.orgType = ENQUIRERS.find((x) => x.value === v.enquirer)?.orgType;
    body.requirements = v.message;
  }
  if (kind === 'demo' || kind === 'callback') body.preferredTime = v.callWhen;
  if (kind === 'demo' || kind === 'quote') body.studentCountBand = v.studentCountBand;
  if (kind === 'demo') {
    body.requirements = [v.headache && `Biggest headache: ${v.headache}`, v.startWith && `Start with: ${v.startWith}`].filter(Boolean).join('\n');
  }
  if (kind === 'demo' || kind === 'contact') body.contactEmail = v.contactEmail;
  return body;
}
