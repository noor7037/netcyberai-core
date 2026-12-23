// The student page's tabs (C578), in their order. The Fees tab is shown only to the roles that open the fee desk.
export const STUDENT_TABS = ['profile', 'family', 'attendance', 'marks', 'fees', 'documents', 'changes'] as const;
export type StudentTab = (typeof STUDENT_TABS)[number];
export const isStudentTab = (v: unknown): v is StudentTab => typeof v === 'string' && (STUDENT_TABS as readonly string[]).includes(v);
