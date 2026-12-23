// Digital Twin v1 (C571, docs/29 section 3): three what-ifs on the school's own records, each a range with its
// assumptions and data window, kept in twin_runs. Rules only: no language model. Start with rules.ts.
export * from './rules';
export { attendanceTarget, feeChange, hiring, type AttendanceHistory, type FeeHistory, type HiringHistory } from './scenarios';
export { computeTwin, recentRuns, runTwin, twinOptions, type StoredRun, type Who } from './store';
