// The AI screen's tab ids, in a plain module so the server page can read them.
export const AI_TABS = ['overview', 'features', 'services', 'usage', 'changes'] as const;
export type AiTab = (typeof AI_TABS)[number];
