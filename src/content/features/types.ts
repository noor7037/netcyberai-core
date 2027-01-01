import type { IconName } from '@/components/visual/Icons';
import type { ModuleAvailability } from '@/content/pricing';
import type { ModuleId } from '@/lib/contracts/modules';
import type { PictureKey } from '@/components/catalog/pictures';
import type { Tone } from '@/lib/semantic';

export type FeatureJob = 'teach' | 'examine' | 'fees' | 'parents' | 'office' | 'home';

// One feature's public page, /features/<slug> (C533, supervisor 20 Nov 2026). Facts only from
// docs/website/ECOSYSTEM_FACTS.md and the feature's own code. A school feature names its `module`: its status is shown
// from src/content/module-status.ts, never written in the text. A family feature has no module.
export type FeatureDetail = {
  slug: string;
  audience: 'school' | 'family';
  module?: ModuleId;
  // Whether a school can use it: shown on the card and the page, in the words of src/content/pricing.ts.
  stage?: ModuleAvailability;
  // The menu and index card.
  name: string;
  blurb: string;
  icon: IconName;
  tone: Tone;
  // The job it helps with: the groups of /features.
  job: FeatureJob;
  // The page.
  title: string;
  lead: string;
  // SEO, at most 160 characters.
  metaDescription: string;
  // A drawn example of the screen, where there is one (src/components/catalog/pictures.tsx).
  picture?: PictureKey;
  howItWorks: { title: string; detail: string }[];
  whatYouGet: string[];
  // Built, and starts with the school's approved WhatsApp number.
  whatsapp?: string[];
  faqs: { question: string; answer: string }[];
  // Other feature slugs.
  related: string[];
};

// The slugs, fixed before the pages are written so every file can link to them.
export const SCHOOL_FEATURE_SLUGS = ['ai-answer-sheet-marking', 'omr-bubble-sheets', 'online-tests', 'question-paper-generator', 'report-cards-hpc', 'whatsapp-fee-recovery-upi', 'daily-learning-pulse-hinglish', 'digital-tc-character-bonafide-pipeline'] as const;
export const FAMILY_FEATURE_SLUGS = [
  'family-ai-tutor',
  'check-my-work',
  'study-chapters-labs',
  'english-speaking-practice',
  'future-careers-exams-schemes',
  'parent-controls-progress',
  'school-link',
] as const;
