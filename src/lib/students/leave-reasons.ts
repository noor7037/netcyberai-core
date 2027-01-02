// Why a child left (C700): one of six, never free text. Read by the screens and by src/lib/students/departures.ts; the
// database holds the same six (student_departures).
export const LEAVE_REASONS = ['another_school', 'finished', 'moved_away', 'fees', 'stopped_coming', 'other'] as const;
export type LeaveReason = (typeof LEAVE_REASONS)[number];
export const isLeaveReason = (v: unknown): v is LeaveReason => typeof v === 'string' && (LEAVE_REASONS as readonly string[]).includes(v);
