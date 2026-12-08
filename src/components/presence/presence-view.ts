import type { ShownState } from '@/lib/staff/presence-rules';
import type { MessageKey } from '@/lib/i18n';

// How a day is drawn, in one place (C578): the register's Today rows and Month grid, the profile's Presence tab.
// The legend and every square read the same table, so a colour never means two things. Colour is never the only
// sign: each square also carries a letter, and says its state when read aloud.

export type DayKind = ShownState | 'weekend' | 'holiday';

export const DAY_KEY: readonly DayKind[] = ['present', 'late', 'absent', 'on_leave', 'holiday', 'weekend'];

export const DAY_LETTER: Record<DayKind, string> = { present: 'P', late: 'L', absent: 'A', on_leave: 'V', holiday: 'H', weekend: 'W', not_working: '–', not_marked: '', not_tracked: '' };

export const DAY_SQUARE: Record<DayKind, string> = {
  present: 'border-emerald bg-emerald/20 text-slate',
  late: 'border-amber bg-amber/30 text-slate',
  absent: 'border-coral bg-coral/30 text-slate',
  on_leave: 'border-azure bg-azure/20 text-slate',
  holiday: 'border-violet bg-violet/15 text-slate',
  weekend: 'border-slate/10 bg-slate/10 text-slate/70',
  not_working: 'border-slate/10 bg-slate/10 text-slate/70',
  not_marked: 'border-slate/20 bg-white text-slate/70',
  not_tracked: 'border-dashed border-slate/20 bg-white text-slate/70',
};

export const DAY_WORD: Record<DayKind, MessageKey> = {
  present: 'c578d.day.present',
  late: 'c578d.day.late',
  absent: 'c578d.day.absent',
  on_leave: 'c578d.day.leave',
  holiday: 'c578d.day.holiday',
  weekend: 'c578d.day.weekend',
  not_working: 'c578d.day.closed',
  not_marked: 'c578d.day.notMarked',
  not_tracked: 'c578d.day.notTracked',
};

// A whole day's kind from the register's state and why the school is closed (null when it is open).
export const dayKind = (state: ShownState, closed: 'weekend' | 'holiday' | null): DayKind => (state === 'not_working' ? closed ?? 'not_working' : state);
