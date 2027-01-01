// The example on the home page: one child's record and what four people see of it. The child and the receipt are the
// ones printed on the fee receipt example (certificate-examples.ts), so the two pictures agree.
export const homeRecord = {
  child: { name: 'Sana Qureshi', initials: 'SQ', className: 'Class 9 A' },
  office: { title: 'Fee received', detail: 'Receipt 3318' },
  teacher: { title: 'Attendance marked', detail: '38 of 40 present' },
  student: { title: 'Today’s study', detail: 'Linear polynomials' },
  parent: { title: 'Present today', detail: 'Maths homework: page 42' },
} as const;

// The example in the parent area on /topperroot, in the app's own words (the fam.calm.* and fam.consent.short.* lines).
export const parentAreaExample = {
  child: 'Sana',
  className: 'Class 9',
  week: { answers: 42, right: 31, topics: 6 },
  recent: ['Linear polynomials', 'Cell structure', 'Reported speech'],
  consents: [
    { name: 'Learning', on: true },
    { name: 'English course', on: true },
    { name: 'Photos and files', on: true },
    { name: 'Voice', on: false },
  ],
} as const;
