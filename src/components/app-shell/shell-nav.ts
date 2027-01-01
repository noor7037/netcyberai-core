import { shellForRole } from '@/lib/auth/guards';
import { moduleById, type ModuleStatus, type Phase, type SchoolRole } from '@/lib/contracts/modules';
import { bottomNavItems, type NavBadge, type Navigation, type NavItem } from '@/lib/contracts/navigation';
import { t, tOr, type Lang } from '@/lib/i18n';
import { CONTROL_SECTIONS, controlSectionOf, sectionLabel } from '@/lib/nav/control-sections';

// What the shell draws (C121): groups of links. The school app's groups
// come from buildNavigation (registry × role × entitlements, 17 §2); the
// Control plane passes its own. A module not built yet carries its phase,
// so the menu can say "Soon" without a date.

import type { ShellGroup, ShellItem } from './shell-active';
export { activeHref, type ShellGroup, type ShellItem } from './shell-active';

const NOT_BUILT: readonly ModuleStatus[] = ['planned', 'foundation', 'spec-v0'];

// Labels are looked up in the message files (`module.<id>`, `nav.task.<task>`,
// `group.<id>`, `control.nav.<page>`); the registry's English label is the fallback.
export function toShellItem(i: NavItem, lang: Lang = 'en'): ShellItem {
  return {
    href: i.href,
    label: i.childHelp ? t(lang, 'c690.menu.children') : i.task ? tOr(lang, `nav.task.${i.task}`, i.label) : tOr(lang, `module.${i.moduleId}`, i.label),
    icon: i.icon,
    ...(i.also?.length ? { also: i.also } : {}),
    ...(i.badge ? { badge: i.badge } : {}),
    ...(NOT_BUILT.includes(i.status) ? { comingIn: i.phase } : {}),
  };
}

export function toShellGroups(nav: Navigation, lang: Lang = 'en'): ShellGroup[] {
  return nav.groups.map((g) => ({ id: g.id, label: tOr(lang, `group.${g.id}`, g.label), tone: g.tone, items: g.items.map((i) => toShellItem(i, lang)) }));
}


// The school app's menu (C235-B), like a school app's menu is read: the Home
// items (My Day, everyone's home, docs/19 rule 2, which holds the office's
// numbers too, so the Dashboard has no item of its own (C688); Settings for
// the office, who alone open it from here), then the role's Frequent
// work, then All modules: every module of the role under its group. The
// teacher's phone keeps its bottom bar: My Day and the day-to-day modules.
export type SchoolShellMenu = { home: ShellItem[]; frequent: ShellItem[]; groups: ShellGroup[]; bottom?: ShellItem[] };
export function schoolShellMenu(nav: Navigation, role: SchoolRole, lang: Lang = 'en'): SchoolShellMenu {
  const office = shellForRole(role) === 'office';
  const myDay: ShellItem = { href: '/app/my-day', label: t(lang, 'myDay.title'), icon: 'check' };
  const settings: ShellItem = { href: '/app/settings', label: t(lang, 'shell.settings'), icon: 'operations' };
  const groups = toShellGroups(nav, lang);
  const homeModules = groups.find((g) => g.id === 'home')?.items ?? [];
  const home = [myDay, ...homeModules.filter((i) => i.href !== '/app/dashboard'), ...(office ? [settings] : [])];
  const bottom =
    shellForRole(role) === 'teacher'
      ? [myDay, ...bottomNavItems(nav).map((i) => toShellItem(i, lang)).filter((i) => i.href !== '/app/dashboard')].slice(0, 4)
      : undefined;
  // A frequent item keeps its group's colour, as it has under All modules.
  const frequent = nav.frequent.map((i) => ({ ...toShellItem(i, lang), tone: moduleById(i.moduleId).tone[0] }));
  return { home, frequent, groups: groups.filter((g) => g.id !== 'home'), ...(bottom ? { bottom } : {}) };
}

// The message key of a Control link's label. Support's link is the ticket queue; its label keeps the key it has had.
export const controlNavKey = (href: string): string =>
  `control.nav.${href === '/control' ? 'dashboard' : href === '/control/tickets' ? 'support' : href.replace('/control/', '')}`;

// The Control plane's menu (C575, docs/43): five groups from CONTROL_SECTIONS, the same table every Control page
// banner reads. Colour marks the group (docs/19 §3.2): every link's tile is its group's tone, and every link has its
// own icon. A link the table does not place falls into the last group, so nothing in `nav` is ever dropped.
// `rewrite` lets a development preview point an item at itself.
export function controlShellGroups(nav: readonly { href: string; label: string }[], rewrite: (href: string) => string = (h) => h, lang: Lang = 'en'): ShellGroup[] {
  const key = controlNavKey;
  const back = new Map(nav.map((n) => [rewrite(n.href), n.href]));
  const rank = (s: (typeof CONTROL_SECTIONS)[number], href: string) => {
    const i = s.areas.findIndex((a) => a.href === back.get(href));
    return i < 0 ? s.areas.length : i;
  };
  const byId = new Map(CONTROL_SECTIONS.map((s) => [s.id, [] as ShellItem[]]));
  for (const n of nav) {
    const { section, icon } = controlSectionOf(n.href);
    byId.get(section.id)!.push({ href: rewrite(n.href), label: tOr(lang, key(n.href), n.label), icon });
  }
  return CONTROL_SECTIONS.filter((s) => byId.get(s.id)!.length > 0).map((s) => ({ id: `control-${s.id}`, label: sectionLabel(s, lang), tone: s.tone, items: byId.get(s.id)!.sort((a, b) => rank(s, a.href) - rank(s, b.href)) }));
}
