// The tabs of the Parent engagement pages (C578 school f): one tab in the address (?tab=), every other part of the
// address kept, so a dashboard number's filter (?state=&from=&to=, ?show=) survives a click on a tab.
export type TabSpec<Id extends string = string> = { id: Id; label: string; count?: number | null };

export function readTab<Id extends string>(value: unknown, allowed: readonly Id[]): Id | null {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as Id) : null;
}

// The address of a tab on `path`: the other query parts of `search` stay, `tab` is set, and the parts that belong
// to a different tab are dropped.
export function tabHref(path: string, search: Record<string, string | undefined>, tab: string, keep: readonly string[] = []): string {
  const q = new URLSearchParams();
  for (const k of keep) if (search[k]) q.set(k, String(search[k]));
  q.set('tab', tab);
  return `${path}?${q.toString()}`;
}
