// The tabs of the Payroll page (C578), carried in the address as ?tab=. Plain constants, so the server page and the client view share them.
export const PAY_TABS = ['run', 'history', 'people', 'rules'] as const;
export type PayTab = (typeof PAY_TABS)[number];
