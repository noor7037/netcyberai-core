// The weeks of an improvement group (C669): seven days each from its first day, the last one shorter. Pure dates, shared by
// the school's view and the family's card so both count the same week.

const DAY = 86_400_000;
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const plus = (iso: string, n: number) => new Date(at(iso) + n * DAY).toISOString().slice(0, 10);

// The week of a group a day falls in, from 1; null outside the group's dates.
export function weekOf(startsOn: string, endsOn: string, day: string): number | null {
  return day < startsOn || day > endsOn ? null : Math.floor((at(day) - at(startsOn)) / DAY / 7) + 1;
}
export const weekFrom = (startsOn: string, week: number) => plus(startsOn, (week - 1) * 7);
