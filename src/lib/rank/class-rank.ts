// Class rank (C640, founder 2026-12-16): a child's place in their class by overall percent, for staff always and for
// the child's own family only when the school turns it on. Equal percents share a place and the next place skips
// ("1, 2, 2, 4"). A child with no overall (a paper not entered, absent, exempt) has no place and is not counted in
// "of". The one place this is worked out, so every screen says the same.

export type Place = { place: number; of: number };

export function classPlaces<T>(items: readonly T[], idOf: (item: T) => string, percentOf: (item: T) => number | null): Map<string, Place> {
  const scored = items.map((item) => ({ id: idOf(item), p: percentOf(item) })).filter((x): x is { id: string; p: number } => x.p !== null && Number.isFinite(x.p));
  const by = [...scored].sort((a, b) => b.p - a.p);
  const out = new Map<string, Place>();
  by.forEach((x, i) => {
    const place = i > 0 && by[i - 1].p === x.p ? (out.get(by[i - 1].id) as Place).place : i + 1;
    out.set(x.id, { place, of: by.length });
  });
  return out;
}
