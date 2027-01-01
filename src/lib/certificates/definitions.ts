// The nine school documents the free certificate studio makes, with the
// fields each needs. Every value lives only in the page's memory while
// the visitor works (see CertificateStudio): nothing here is stored.

export type CertType = 'transfer' | 'bonafide' | 'character' | 'marksheet' | 'study' | 'birth' | 'fee-receipt' | 'salary' | 'achievement';
export type TemplateId = 'classic' | 'formal' | 'modern' | 'celebration';

export interface CertField {
  id: string;
  label: string;
  kind: 'text' | 'date' | 'number' | 'textarea' | 'select';
  required?: boolean;
  options?: string[];
  help?: string;
  max?: number; // max characters
  // Kept for the school app's own register; the free tools neither ask for it nor put it in their list template.
  appOnly?: boolean;
}

export interface CertTable {
  id: string;
  label: string;
  columns: { id: string; label: string; kind: 'text' | 'number'; absent?: boolean }[]; // absent: takes AB as well as a number
  maxRows: number;
  optional?: boolean;
}

export interface CertDef {
  type: CertType;
  slug: string;
  name: string;
  docTitle: string;
  numberField: string; // the field holding the certificate number
  personField: string; // the field holding the student's or recipient's name
  fields: CertField[];
  tables?: CertTable[];
  templates: TemplateId[]; // the school app's own drawings (render.ts); none for a document only the free tools print
}

// School details shared by every document.
export const SCHOOL_FIELDS: CertField[] = [
  { id: 'schoolName', label: 'School name', kind: 'text', required: true, max: 90 },
  { id: 'affiliation', label: 'Affiliation number', kind: 'text', max: 40 },
  { id: 'schoolCode', label: 'School code', kind: 'text', max: 40 },
  { id: 'address', label: 'Address', kind: 'text', max: 140 },
  { id: 'phone', label: 'Phone', kind: 'text', max: 40 },
  { id: 'email', label: 'Email', kind: 'text', max: 80 },
  { id: 'place', label: 'Place (printed beside the date)', kind: 'text', max: 40 },
];

// One tap on a transfer certificate that fills two lines (sheet/data.ts outcomeLines).
export const OUTCOMES = ['Passed and promoted', 'Passed, course completed', 'Not promoted', 'Left during the year'];
const CONDUCT = ['Excellent', 'Very Good', 'Good', 'Satisfactory'];
const SIGN: CertField[] = [
  { id: 'signName', label: 'Signatory name', kind: 'text', max: 60 },
  { id: 'signTitle', label: 'Signatory designation', kind: 'text', max: 40 },
];

export const CERT_DEFS: CertDef[] = [
  {
    type: 'transfer',
    slug: 'transfer-certificate-generator',
    name: 'Transfer Certificate',
    docTitle: 'Transfer Certificate',
    numberField: 'number',
    personField: 'studentName',
    templates: ['classic', 'formal'],
    fields: [
      { id: 'number', label: 'TC number', kind: 'text', required: true, max: 30 },
      { id: 'admissionNo', label: 'Admission number', kind: 'text', required: true, max: 30 },
      { id: 'studentName', label: 'Name of the student', kind: 'text', required: true, max: 80 },
      { id: 'fatherName', label: 'Father’s or guardian’s name', kind: 'text', required: true, max: 80 },
      { id: 'motherName', label: 'Mother’s name', kind: 'text', max: 80 },
      { id: 'dob', label: 'Date of birth', kind: 'date', required: true, help: 'Printed in figures and in words.' },
      { id: 'gender', label: 'Gender', kind: 'select', options: ['', 'Female', 'Male', 'Other'] },
      { id: 'nationality', label: 'Nationality', kind: 'text', max: 30 },
      { id: 'category', label: 'Category', kind: 'select', options: ['', 'General', 'OBC', 'SC', 'ST', 'EWS', 'Other'] },
      { id: 'admissionDate', label: 'Date of first admission', kind: 'date' },
      { id: 'admissionClass', label: 'Class at first admission', kind: 'text', max: 30 },
      { id: 'lastClass', label: 'Class last studied', kind: 'text', required: true, max: 40 },
      { id: 'outcome', label: 'Result', kind: 'select', options: ['', ...OUTCOMES], help: 'Fills the examination and promotion lines for you.' },
      { id: 'boardResult', label: 'Last board or school exam and result', kind: 'text', max: 90 },
      { id: 'promotion', label: 'Qualified for promotion to a higher class', kind: 'text', max: 60, help: 'For example: Yes, to Class 9' },
      { id: 'failedBefore', label: 'Failed in the same class', kind: 'select', options: ['', 'No', 'Once', 'Twice or more'] },
      { id: 'subjectsStudied', label: 'Subjects studied', kind: 'text', max: 140 },
      { id: 'workingDays', label: 'Total working days', kind: 'number' },
      { id: 'daysPresent', label: 'Days present', kind: 'number' },
      { id: 'dues', label: 'All dues paid', kind: 'select', options: ['', 'Yes', 'No'], appOnly: true },
      { id: 'duesMonth', label: 'Fees paid up to (month)', kind: 'text', max: 40, help: 'Left off the certificate unless you fill it in.' },
      { id: 'concession', label: 'Fee concession, if any', kind: 'text', max: 60 },
      { id: 'scholarship', label: 'Scholarship, if any', kind: 'text', max: 60 },
      { id: 'ncc', label: 'NCC, Scout or Guide', kind: 'text', max: 60 },
      { id: 'activities', label: 'Games and activities', kind: 'text', max: 90 },
      { id: 'conduct', label: 'General conduct', kind: 'select', options: ['', ...CONDUCT] },
      { id: 'lastAttendance', label: 'Date of last attendance', kind: 'date' },
      { id: 'applicationDate', label: 'Date of application for certificate', kind: 'date' },
      { id: 'issueDate', label: 'Date of issue', kind: 'date', required: true },
      { id: 'reason', label: 'Reason for leaving', kind: 'text', required: true, max: 90 },
      { id: 'remarks', label: 'Any other remarks', kind: 'text', max: 120 },
      { id: 'pen', label: 'PEN (UDISE+ student number)', kind: 'text', max: 20, help: 'Helps the next school find the record. Never write an Aadhaar number.' },
      { id: 'preparedBy', label: 'Prepared by', kind: 'text', max: 60 },
      { id: 'checkedBy', label: 'Checked by', kind: 'text', max: 60 },
      ...SIGN,
    ],
  },
  {
    type: 'bonafide',
    slug: 'bonafide-certificate-generator',
    name: 'Bonafide Certificate',
    docTitle: 'Bonafide Certificate',
    numberField: 'number',
    personField: 'studentName',
    templates: ['classic', 'formal', 'modern'],
    fields: [
      { id: 'number', label: 'Certificate number', kind: 'text', required: true, max: 30 },
      { id: 'studentName', label: 'Student name', kind: 'text', required: true, max: 80 },
      { id: 'admissionNo', label: 'Admission number', kind: 'text', required: true, max: 30 },
      { id: 'dob', label: 'Date of birth', kind: 'date' },
      { id: 'parentName', label: 'Father’s or guardian’s name', kind: 'text', required: true, max: 80 },
      { id: 'relation', label: 'Student is the', kind: 'select', options: ['ward', 'son', 'daughter'] },
      { id: 'className', label: 'Class', kind: 'text', required: true, max: 20 },
      { id: 'section', label: 'Section', kind: 'text', max: 10 },
      { id: 'year', label: 'Academic year', kind: 'text', required: true, max: 20 },
      { id: 'status', label: 'Enrollment status', kind: 'select', options: ['is a bonafide student', 'was a bonafide student'] },
      { id: 'purpose', label: 'Purpose', kind: 'text', required: true, max: 90, help: 'For example: opening a bank account' },
      { id: 'issueDate', label: 'Date of issue', kind: 'date', required: true },
      ...SIGN,
    ],
  },
  {
    type: 'character',
    slug: 'character-certificate-generator',
    name: 'Character and Conduct Certificate',
    docTitle: 'Character Certificate',
    numberField: 'number',
    personField: 'studentName',
    templates: ['classic', 'formal'],
    fields: [
      { id: 'number', label: 'Certificate number', kind: 'text', required: true, max: 30 },
      { id: 'studentName', label: 'Student name', kind: 'text', required: true, max: 80 },
      { id: 'admissionNo', label: 'Admission number', kind: 'text', max: 30 },
      { id: 'parentName', label: 'Father’s or guardian’s name', kind: 'text', max: 80 },
      { id: 'className', label: 'Class', kind: 'text', max: 20 },
      { id: 'period', label: 'Academic period at the school', kind: 'text', required: true, max: 40, help: 'For example: 2019-20 to 2025-26' },
      { id: 'conduct', label: 'Conduct', kind: 'select', required: true, options: ['', ...CONDUCT] },
      { id: 'participation', label: 'Participation in school activities', kind: 'text', max: 120 },
      { id: 'discipline', label: 'Disciplinary remarks', kind: 'text', max: 120, help: 'Printed exactly as you type it. Left blank, the certificate says nothing about it.' },
      { id: 'purpose', label: 'Purpose', kind: 'text', max: 90 },
      { id: 'issueDate', label: 'Date of issue', kind: 'date', required: true },
      ...SIGN,
    ],
  },
  {
    type: 'marksheet',
    slug: 'report-card-generator',
    name: 'Report Card (school exams)',
    docTitle: 'Report Card',
    numberField: 'rollNo',
    personField: 'studentName',
    templates: ['classic', 'formal', 'modern'],
    fields: [
      { id: 'examName', label: 'Exam name', kind: 'text', required: true, max: 50 },
      { id: 'year', label: 'Academic year', kind: 'text', required: true, max: 20 },
      { id: 'studentName', label: 'Student name', kind: 'text', required: true, max: 80 },
      { id: 'admissionNo', label: 'Admission number', kind: 'text', max: 30 },
      { id: 'rollNo', label: 'Roll number', kind: 'text', required: true, max: 20 },
      { id: 'dob', label: 'Date of birth', kind: 'date' },
      { id: 'parentName', label: 'Parent’s or guardian’s name', kind: 'text', max: 80 },
      { id: 'className', label: 'Class', kind: 'text', required: true, max: 20 },
      { id: 'section', label: 'Section', kind: 'text', max: 10 },
      { id: 'grades', label: 'Grade scale (grade:lowest percentage)', kind: 'text', max: 120, help: 'Change to your board’s or school’s scale.' },
      { id: 'passPercent', label: 'Pass mark in each subject (percentage of maximum)', kind: 'number' },
      { id: 'attendance', label: 'Attendance', kind: 'text', max: 30, help: 'For example: 182 of 196 days' },
      { id: 'teacherRemarks', label: 'Class teacher’s remarks', kind: 'text', max: 140 },
      { id: 'nextStep', label: 'Next step for the child', kind: 'text', max: 140 },
      { id: 'principalRemarks', label: 'Principal’s remarks', kind: 'text', max: 140 },
      { id: 'issueDate', label: 'Date of issue', kind: 'date', required: true },
      { id: 'teacherName', label: 'Class teacher name', kind: 'text', max: 60 },
      ...SIGN,
    ],
    tables: [
      {
        id: 'subjects',
        label: 'Subjects and marks',
        maxRows: 14,
        columns: [
          { id: 'subject', label: 'Subject', kind: 'text' },
          { id: 'max', label: 'Maximum', kind: 'number' },
          { id: 'theory', label: 'Theory', kind: 'number', absent: true },
          { id: 'practical', label: 'Practical', kind: 'number', absent: true },
        ],
      },
      {
        id: 'coscholastic',
        label: 'Beyond the classroom',
        maxRows: 6,
        optional: true,
        columns: [
          { id: 'area', label: 'Area', kind: 'text' },
          { id: 'coGrade', label: 'Grade', kind: 'text' },
        ],
      },
    ],
  },
  {
    type: 'study',
    slug: 'study-certificate-generator',
    name: 'Study and Enrollment Certificate',
    docTitle: 'Study Certificate',
    numberField: 'number',
    personField: 'studentName',
    templates: ['classic', 'formal', 'modern'],
    fields: [
      { id: 'number', label: 'Certificate number', kind: 'text', required: true, max: 30 },
      { id: 'studentName', label: 'Student name', kind: 'text', required: true, max: 80 },
      { id: 'admissionNo', label: 'Admission number', kind: 'text', required: true, max: 30 },
      { id: 'dob', label: 'Date of birth', kind: 'date' },
      { id: 'parentName', label: 'Parent’s or guardian’s name', kind: 'text', required: true, max: 80 },
      { id: 'relation', label: 'Student is the', kind: 'select', options: ['ward', 'son', 'daughter'] },
      { id: 'className', label: 'Class', kind: 'text', required: true, max: 20 },
      { id: 'section', label: 'Section', kind: 'text', max: 10 },
      { id: 'year', label: 'Academic year', kind: 'text', required: true, max: 20 },
      { id: 'admissionDate', label: 'Date of admission', kind: 'date' },
      { id: 'status', label: 'Status', kind: 'select', options: ['is studying', 'studied'] },
      { id: 'purpose', label: 'Purpose', kind: 'text', required: true, max: 90 },
      { id: 'issueDate', label: 'Date of issue', kind: 'date', required: true },
      ...SIGN,
    ],
  },
  {
    type: 'birth',
    slug: 'date-of-birth-certificate-generator',
    name: 'Date of Birth Certificate (school record)',
    docTitle: 'Date of Birth Certificate',
    numberField: 'number',
    personField: 'studentName',
    templates: [],
    fields: [
      { id: 'number', label: 'Certificate number', kind: 'text', required: true, max: 30 },
      { id: 'studentName', label: 'Student name', kind: 'text', required: true, max: 80 },
      { id: 'parentName', label: 'Father’s or guardian’s name', kind: 'text', required: true, max: 80 },
      { id: 'motherName', label: 'Mother’s name', kind: 'text', max: 80 },
      { id: 'dob', label: 'Date of birth in the admission register', kind: 'date', required: true },
      { id: 'admissionNo', label: 'Admission number', kind: 'text', required: true, max: 30 },
      { id: 'proof', label: 'Paper the school saw at admission', kind: 'text', max: 60, help: 'Printed on the certificate. Leave it blank if the register does not say.' },
      { id: 'relation', label: 'Student is the', kind: 'select', options: ['ward', 'son', 'daughter'] },
      { id: 'className', label: 'Class', kind: 'text', max: 20 },
      { id: 'status', label: 'The student', kind: 'select', options: ['studies here now', 'studied here earlier'] },
      { id: 'purpose', label: 'Purpose', kind: 'text', max: 90 },
      { id: 'issueDate', label: 'Date of issue', kind: 'date', required: true },
      ...SIGN,
    ],
  },
  {
    type: 'fee-receipt',
    slug: 'fee-receipt-generator',
    name: 'Fee Payment Receipt',
    docTitle: 'Fee Receipt',
    numberField: 'number',
    personField: 'studentName',
    templates: ['classic', 'formal', 'modern'],
    fields: [
      { id: 'number', label: 'Receipt number', kind: 'text', required: true, max: 30 },
      { id: 'studentName', label: 'Student name', kind: 'text', required: true, max: 80 },
      { id: 'admissionNo', label: 'Admission number', kind: 'text', max: 30 },
      { id: 'className', label: 'Class', kind: 'text', max: 20 },
      { id: 'parentName', label: 'Parent’s name', kind: 'text', max: 80 },
      { id: 'year', label: 'Academic year', kind: 'text', max: 20 },
      { id: 'period', label: 'Fee period', kind: 'text', max: 40, help: 'For example: July to September 2026' },
      { id: 'discount', label: 'Discount', kind: 'number' },
      { id: 'lateFee', label: 'Late fee', kind: 'number' },
      { id: 'paid', label: 'Amount paid', kind: 'number', help: 'Leave it blank when the full amount was paid.' },
      { id: 'mode', label: 'Payment mode', kind: 'select', options: ['Cash', 'UPI', 'Card', 'Cheque', 'Bank transfer', 'Demand draft'] },
      { id: 'transactionId', label: 'Transaction or cheque number', kind: 'text', max: 40 },
      { id: 'paymentDate', label: 'Payment date', kind: 'date', required: true },
      { id: 'cashier', label: 'Received by (cashier)', kind: 'text', max: 60 },
      ...SIGN,
    ],
    tables: [
      {
        id: 'heads',
        label: 'Fee heads',
        maxRows: 12,
        columns: [
          { id: 'head', label: 'Fee head', kind: 'text' },
          { id: 'amount', label: 'Amount', kind: 'number' },
        ],
      },
    ],
  },
  {
    type: 'salary',
    slug: 'salary-slip-generator',
    name: 'Salary Slip',
    docTitle: 'Salary Slip',
    numberField: 'number',
    personField: 'employeeName',
    templates: [],
    fields: [
      { id: 'employeeName', label: 'Name', kind: 'text', required: true, max: 80 },
      { id: 'post', label: 'Post', kind: 'text', required: true, max: 50 },
      { id: 'month', label: 'Month', kind: 'text', required: true, max: 30 },
      { id: 'employeeNo', label: 'Employee number', kind: 'text', max: 30 },
      { id: 'workingDays', label: 'Working days in the month', kind: 'number' },
      { id: 'daysPaid', label: 'Days paid', kind: 'number' },
      { id: 'pfNo', label: 'UAN or PF number', kind: 'text', max: 30 },
      { id: 'mode', label: 'Paid by', kind: 'select', options: ['Bank transfer', 'Cheque', 'Cash', 'UPI'] },
      { id: 'paymentDate', label: 'Date paid', kind: 'date', required: true },
      { id: 'number', label: 'Slip number', kind: 'text', max: 30 },
      { id: 'note', label: 'Note on the slip', kind: 'text', max: 100 },
      ...SIGN,
    ],
    tables: [
      {
        id: 'earnings',
        label: 'Earnings',
        maxRows: 10,
        columns: [
          { id: 'earning', label: 'Earning', kind: 'text' },
          { id: 'earningAmount', label: 'Amount', kind: 'number' },
        ],
      },
      {
        id: 'deductions',
        label: 'Deductions',
        maxRows: 10,
        optional: true,
        columns: [
          { id: 'deduction', label: 'Deduction', kind: 'text' },
          { id: 'deductionAmount', label: 'Amount', kind: 'number' },
        ],
      },
    ],
  },
  {
    type: 'achievement',
    slug: 'achievement-certificate-generator',
    name: 'Achievement and Participation Certificate',
    docTitle: 'Certificate of Achievement',
    numberField: 'number',
    personField: 'recipientName',
    templates: ['celebration', 'modern', 'classic'],
    fields: [
      { id: 'kind', label: 'Certificate type', kind: 'select', options: ['Achievement', 'Participation', 'Merit', 'Excellence', 'Improvement', 'Appreciation'] },
      { id: 'number', label: 'Certificate number', kind: 'text', max: 30 },
      { id: 'recipientName', label: 'Student or teacher name', kind: 'text', required: true, max: 80 },
      { id: 'recipientRole', label: 'Recipient is a', kind: 'select', options: ['Student', 'Teacher'] },
      { id: 'className', label: 'Class (students)', kind: 'text', max: 20 },
      { id: 'award', label: 'Award or position', kind: 'text', max: 60, help: 'For example: First Prize, Most Improved' },
      { id: 'event', label: 'Event or reason', kind: 'text', required: true, max: 90 },
      { id: 'level', label: 'Level', kind: 'select', options: ['', 'Class', 'School', 'Inter-school', 'District', 'State', 'National', 'International'] },
      { id: 'eventDate', label: 'Event date', kind: 'date' },
      { id: 'year', label: 'Academic year', kind: 'text', max: 20 },
      { id: 'organizer', label: 'Organised by', kind: 'text', max: 80 },
      { id: 'issueDate', label: 'Date of issue', kind: 'date', required: true },
      { id: 'sign2Name', label: 'Second signatory name (optional)', kind: 'text', max: 60 },
      { id: 'sign2Title', label: 'Second signatory designation', kind: 'text', max: 40 },
      ...SIGN,
    ],
  },
];

export function findCertDef(typeOrSlug: string): CertDef | undefined {
  return CERT_DEFS.find((d) => d.type === typeOrSlug || d.slug === typeOrSlug);
}

export type CertValues = Record<string, string>;
export type CertRows = Record<string, Record<string, string>[]>;

// A processed image as a data URL (never an uploaded file) and its
// width/height ratio, used by the fit rules.
export interface CertImage {
  src: string;
  aspect: number;
}

export interface CertDoc {
  def: CertDef;
  template: TemplateId;
  values: CertValues; // school + document fields
  rows: CertRows;
  images: { logo?: CertImage; signature?: CertImage; stamp?: CertImage }; // memory only
  options: { stampBox: boolean; qr: boolean };
}

export function missingRequired(doc: CertDoc): string[] {
  const all = [...SCHOOL_FIELDS, ...doc.def.fields];
  const missing = all.filter((f) => f.required && !(doc.values[f.id] ?? '').trim()).map((f) => f.label);
  for (const t of doc.def.tables ?? []) {
    const rows = (doc.rows[t.id] ?? []).filter((r) => Object.values(r).some((x) => (x ?? '').trim()));
    if (rows.length === 0 && !t.optional) missing.push(t.label);
  }
  return missing;
}
