import type { IconName } from '@/components/visual/Icons';
import type { ColorToken, Phase } from '@/lib/contracts/modules';
import type { NavBadge } from '@/lib/contracts/navigation';

// What the shell draws, and the link that is the page (C121), with nothing of the message table (C401): the shell is
// a client component, and shell-nav.ts (which names the links on the server) reads the whole table.

// `tone` colours this item's icon tile; without it the group's tone is used.
export type ShellItem = { href: string; label: string; icon?: IconName; tone?: ColorToken; badge?: NavBadge; comingIn?: Phase; also?: string[] };
export type ShellGroup = { id: string; label: string; tone: readonly [ColorToken, ColorToken]; items: ShellItem[] };

// The link that matches the page: exact, or the closest parent route. A link
// with a query (a task of Frequent work) is never the page itself. A link that
// stands for several pages (`also`, C690) is the page on each of them.
export function activeHref(groups: readonly Pick<ShellGroup, 'items'>[], pathname: string): string | null {
  const here = (h: string) => pathname === h || pathname.startsWith(`${h}/`);
  const matches = groups.flatMap((g) => g.items.flatMap((i) => [i.href, ...(i.also ?? [])].filter(here).map((hit) => ({ href: i.href, hit }))));
  return matches.sort((a, b) => b.hit.length - a.hit.length)[0]?.href ?? null;
}
