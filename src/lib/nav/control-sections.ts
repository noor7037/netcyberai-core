import type { IconName } from '@/components/visual/Icons';
import type { ColorToken } from '@/lib/contracts/modules';
import { tOr, type Lang } from '@/lib/i18n';

// The Control panel's groups (C575, docs/43): the ONE table both the menu and every Control page banner read, so an
// area's colour and icon are the same in both places. Colour marks the group (docs/19 §3.2), never the single link;
// every area has its own icon. An area missing from this table falls into the last group (see controlSectionOf).
export type ControlSection = {
  id: 'overview' | 'schools' | 'learning' | 'messages' | 'platform';
  fallback: string; // the English label when the message file has none
  tone: readonly [ColorToken, ColorToken];
  areas: readonly { href: string; icon: IconName }[];
};

export const CONTROL_SECTIONS: readonly ControlSection[] = [
  {
    id: 'overview',
    fallback: 'Overview',
    tone: ['royal', 'electric'],
    areas: [
      { href: '/control', icon: 'dashboard' },
      { href: '/control/monitoring', icon: 'pulse' },
      { href: '/control/analytics', icon: 'chart' },
    ],
  },
  {
    id: 'schools',
    fallback: 'Schools and people',
    tone: ['azure', 'sapphire'],
    areas: [
      { href: '/control/schools', icon: 'school' },
      { href: '/control/onboarding', icon: 'admissions' },
      { href: '/control/leads', icon: 'bell' },
      { href: '/control/users', icon: 'users' },
      { href: '/control/tickets', icon: 'ticket' },
    ],
  },
  {
    id: 'learning',
    fallback: 'Learning and AI',
    tone: ['grape', 'violet'],
    areas: [
      { href: '/control/content', icon: 'academics' },
      { href: '/control/boards', icon: 'exams' },
      { href: '/control/ai', icon: 'sparkle' },
      { href: '/control/family', icon: 'parent' },
      { href: '/control/apps', icon: 'phone' },
    ],
  },
  {
    id: 'messages',
    fallback: 'Messages',
    tone: ['cyan', 'turquoise'],
    areas: [
      { href: '/control/messaging-cost', icon: 'finance' },
      { href: '/control/templates', icon: 'mail' },
      { href: '/control/whatsapp', icon: 'chat' },
    ],
  },
  {
    id: 'platform',
    fallback: 'Platform',
    tone: ['emerald', 'azure'],
    areas: [
      { href: '/control/billing-plans', icon: 'fees' },
      { href: '/control/integrations', icon: 'link' },
      { href: '/control/compliance', icon: 'compliance' },
      { href: '/control/audit-logs', icon: 'reports' },
      { href: '/control/system-settings', icon: 'operations' },
    ],
  },
];

export const sectionLabel = (s: ControlSection, lang: Lang): string => tOr(lang, `control.section.${s.id}`, s.fallback);

// The group an area belongs to. Support's link is the ticket queue itself (/control/support only redirects there);
// My account is not in the menu and sits with the Overview.
const ALIASES: Record<string, string> = { '/control/support': '/control/tickets', '/control/account': '/control' };
export function controlSectionOf(href: string): { section: ControlSection; icon: IconName } {
  const path = ALIASES[href] ?? href;
  for (const section of CONTROL_SECTIONS) {
    const area = section.areas.find((a) => a.href === path);
    if (area) return { section, icon: area.icon };
  }
  const last = CONTROL_SECTIONS[CONTROL_SECTIONS.length - 1];
  return { section: last, icon: 'operations' };
}

// What a Control page's banner takes from its area: the group's tone, the area's icon and the group's name as the
// eyebrow. Spread into ModulePage: <ModulePage {...controlHeader('/control/ai', lang)} title=… />; a later prop wins.
// The console's compact header (C576) on every Control page.
export function controlHeader(href: string, lang: Lang): { tone: ColorToken; icon: IconName; eyebrow: string; compact: true } {
  const { section, icon } = controlSectionOf(href);
  return { tone: section.tone[0], icon, eyebrow: sectionLabel(section, lang), compact: true };
}
