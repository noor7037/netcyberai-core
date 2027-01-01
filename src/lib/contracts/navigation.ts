import type { IconName } from '@/components/visual/Icons';
import { isModuleEnabled, type SchoolEntitlements } from './entitlements';
import { isParkedFor } from './parked';
import { CHILD_HELP_MODULES, FREQUENT_TASKS, FREQUENT_WORK, OFF_MENU_MODULES, MODULE_GROUPS, MODULE_REGISTRY, moduleById, type ColorToken, type FrequentTask, type ModuleDefinition, type ModuleGroupId, type ModuleId, type ModuleStatus, type Phase, type SchoolRole } from './modules';

// Navigation (Decision Log C110): the school app's sidebar is computed from
// the registry, the signed-in role and the school's entitlements. The
// app shell renders it (8 collapsible groups, 17 §2) and never keeps
// its own list. Badges carry numbers computed by the server only; the
// demo's badge strings ("124 new", "90 sec") never reach the product.

export type NavBadge =
  | { kind: 'count'; value: number; tone: 'neutral' | 'alert' | 'action' }
  | { kind: 'percent'; value: number; tone: 'neutral' | 'success' | 'alert' }
  | { kind: 'new' };

export type NavItem = {
  moduleId: ModuleId;
  label: string;
  href: string;
  icon: IconName;
  status: ModuleStatus;
  // For a module not built yet: when it arrives (the page at `href` says so).
  phase: Phase;
  badge?: NavBadge;
  mobilePriority?: number;
  // A task inside the module (C235-B, Frequent work): its own address and name.
  task?: FrequentTask;
  // "Children who need help" (C690): one link for four pages; `also` are the other pages it is highlighted on.
  childHelp?: true;
  also?: string[];
};

export type NavGroup = {
  id: ModuleGroupId;
  label: string;
  tone: readonly [ColorToken, ColorToken];
  items: NavItem[];
};

// `frequent`: the role's Frequent work (C235-B), the modules and tasks of FREQUENT_WORK the role has and the school
// has switched on, in that order. Each is also in `groups`, under its own group.
export type Navigation = { groups: NavGroup[]; frequent: NavItem[] };

// The tabs of "Children who need help" (C690): those of the four this role may open and the school has, in tab order.
export function childHelpTabs(role: SchoolRole, entitlements: SchoolEntitlements): ModuleId[] {
  return CHILD_HELP_MODULES.filter((id) => moduleById(id).roles.includes(role) && isModuleEnabled(entitlements, id));
}

// Groups keep the 17 §2 order; empty groups are left out.
export function buildNavigation(
  role: SchoolRole,
  entitlements: SchoolEntitlements,
  badges: Partial<Record<ModuleId, NavBadge>> = {}
): Navigation {
  const item = (m: ModuleDefinition): NavItem => ({
    moduleId: m.id,
    label: m.label,
    href: m.href,
    icon: m.icon,
    status: m.status,
    phase: m.phase,
    ...(m.mobilePriority ? { mobilePriority: m.mobilePriority } : {}),
    ...(badges[m.id] ? { badge: badges[m.id] } : {}),
  });
  const listed = (m: ModuleDefinition) =>
    m.roles.includes(role) && isModuleEnabled(entitlements, m.id) && !isParkedFor(entitlements, m.id) && !OFF_MENU_MODULES.includes(m.id);
  // The one link that stands for the four: it opens the first tab that is on.
  const tabs = childHelpTabs(role, entitlements);
  const childHelp: NavItem | null = tabs.length
    ? { ...item(moduleById(tabs[0])), label: 'Children who need help', icon: 'earlyWarning', childHelp: true, also: tabs.slice(1).map((id) => moduleById(id).href) }
    : null;
  const inMenu = (m: ModuleDefinition): NavItem[] => {
    if (!listed(m)) return [];
    if (!CHILD_HELP_MODULES.includes(m.id)) return [item(m)];
    return m.id === tabs[0] ? [childHelp!] : [];
  };
  const groups = [...MODULE_GROUPS]
    .sort((a, b) => a.order - b.order)
    .map((g) => ({ id: g.id, label: g.label, tone: g.tone, items: MODULE_REGISTRY.filter((m) => m.group === g.id).flatMap(inMenu) }))
    .filter((g) => g.items.length > 0);
  const frequent = FREQUENT_WORK[role].flatMap((w): NavItem[] => {
    if (!('task' in w) && CHILD_HELP_MODULES.includes(w.module)) return childHelp ? [childHelp] : [];
    const task = 'task' in w ? FREQUENT_TASKS[w.task] : null;
    const m = moduleById('task' in w ? FREQUENT_TASKS[w.task].module : w.module);
    if (!listed(m)) return [];
    const { mobilePriority: _bar, ...link } = item(m);
    if (!('task' in w)) return [link];
    const { badge: _badge, ...plain } = link;
    return [{ ...plain, label: task!.label, href: task!.href, task: w.task }];
  });
  return { groups, frequent };
}

// The phone bottom bar (C121): the navigation's items that carry a mobile
// priority, lowest first, at most `max`; everything else stays in the menu.
export function bottomNavItems(nav: Navigation, max = 4): NavItem[] {
  return nav.groups
    .flatMap((g) => g.items)
    .filter((i) => i.mobilePriority !== undefined)
    .sort((a, b) => a.mobilePriority! - b.mobilePriority!)
    .slice(0, max);
}
