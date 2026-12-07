import type { Decision } from '@/components/control/console/Console';
import type { ControlInsights } from '@/lib/control/insights';
import type { LearningPatterns } from '@/lib/control/learning-patterns';
import type { Lang } from '@/lib/i18n';

// The pattern views of the Control dashboard (C577): extra panels at the end of the Learning and Schools tabs, the
// whole Parents and staff tab, and the decisions these patterns add to Decide today.

type Props = { p: LearningPatterns; ins: ControlInsights; lang: Lang };

export function patternDecisions(_p: LearningPatterns, _ins: ControlInsights, _lang: Lang): Decision[] {
  return [];
}

export function LearningPatternPanels(_props: Props) {
  return null;
}

export function SchoolPatternPanels(_props: Props) {
  return null;
}

export function PeoplePanels(_props: Props) {
  return null;
}
