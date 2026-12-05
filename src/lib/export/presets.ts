// The days a "Download data" choice stands for (C567). Pure date arithmetic on India's calendar days (YYYY-MM-DD), so
// the screen and the tests agree. `today` is the server's day in India; the school's current session comes from Setup.

export const RANGE_PRESETS = ['all', 'today', 'week', 'month', 'session', 'custom'] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

const DAY_MS = 86_400_000;
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export type SessionDays = { startDate: string; endDate: string } | null;

// The days for a preset: { from, to } both included, or null for "all days" (and for "this session" when the school
// has no current session, which the screen then does not offer). "This week" runs from Monday to today.
export function presetRange(preset: Exclude<RangePreset, 'custom'>, today: string, session: SessionDays): { from: string; to: string } | null {
  if (preset === 'all') return null;
  if (preset === 'today') return { from: today, to: today };
  if (preset === 'week') {
    const weekday = new Date(at(today)).getUTCDay(); // 0 = Sunday
    return { from: iso(at(today) - ((weekday + 6) % 7) * DAY_MS), to: today };
  }
  if (preset === 'month') return { from: `${today.slice(0, 7)}-01`, to: today };
  return session ? { from: session.startDate, to: session.endDate } : null;
}
