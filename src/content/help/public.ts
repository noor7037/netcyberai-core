import { HELP_ARTICLES, HELP_CATEGORIES, type HelpArticle } from './articles';

// The guides anyone can read at /help (the same text signed-in staff read in the app). They are written for a school's own
// people, name no person and hold no school's data. Left out, each for its reason:
const NOT_PUBLIC: Readonly<Record<string, string>> = {
  'set-up-authenticator': 'How a lost second step is put right is told to signed-in staff only.',
  'send-staff-reset-code': 'How one person resets another’s sign-in is told to signed-in staff only.',
  'whatsapp-settings': 'Names the access keys of a school’s WhatsApp account.',
  'connect-an-assistant': 'Not switched on for real schools yet; the public page is /features/connect-ai-assistant.',
  'register-your-school': 'The page it describes is sent to a school after its demo, never listed.',
  'career-graph': 'Switched off until its framework and the legal review are done.',
  'add-a-school-tutor': 'About what linked families see; /topperroot speaks to them.',
  // Named in docs/website/ECOSYSTEM_FACTS.md as not for the public site.
  'twin-what-if': 'Not presented as a product.',
  'automation-approvals': 'Not presented as a product.',
  'run-payroll': 'Not presented as a product.',
  'read-my-payslip': 'Not presented as a product.',
};

export const publicHelp: readonly HelpArticle[] = HELP_ARTICLES.filter((a) => !(a.slug in NOT_PUBLIC));
export const publicHelpArticle = (slug: string) => publicHelp.find((a) => a.slug === slug);
export const notPublicSlugs = Object.keys(NOT_PUBLIC);
export const publicHelpGroups = HELP_CATEGORIES.map((c) => ({ id: c.id, title: c.label.en, articles: publicHelp.filter((a) => a.category === c.id) })).filter((g) => g.articles.length > 0);

// A search description of 150 to 160 characters from the guide's own first words: cut at a word where one ends in time.
export function helpDescription(a: HelpArticle): string {
  const whole = [a.summary.en, ...a.steps.map((s) => s.en)].join(' ');
  if (whole.length <= 160) return whole;
  const atWord = whole.slice(0, 160).replace(/[\s,;:]*\s\S*$/, '');
  return `${atWord.length >= 149 ? atWord : whole.slice(0, 159)}…`;
}

// The guide's first paragraph: its summary, and where a very short one starts.
export function helpLead(a: HelpArticle): string {
  const start = a.start ? ` In the school app, start at ${a.start.label.en}.` : '';
  const enough = (t: string) => t.trim().split(/\s+/).length >= 15;
  if (enough(a.summary.en)) return a.summary.en;
  return enough(a.summary.en + start) ? a.summary.en + start : `${a.summary.en} ${a.steps[0].en}`;
}
