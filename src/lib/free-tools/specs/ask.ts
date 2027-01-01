import type { FieldDef, ToolSpec, Values } from '../engine';

// The boxes each planner asks first: what its answer cannot do without. Everything else waits under "More details" at
// its neutral starting value, and never keeps the example's figure once the visitor has typed.
export const ASK: Record<string, readonly string[]> = {
  'school-fee-planner': ['annualFee', 'students', 'plan', 'onTime'],
  'attendance-recovery-planner': ['present', 'absent', 'remaining', 'target'],
  'school-capacity-planner': ['classrooms', 'unit', 'roomArea', 'grades'],
  'timetable-clash-checker': ['entries', 'absent', 'absentDay'],
  'school-payroll-planner': ['staff', 'students'],
  'fee-leakage-calculator': ['students', 'fee', 'overdue', 'online', 'reminder'],
  'admission-revenue-planner': ['seats', 'continuing', 'enquiries', 'toApp', 'toAdmit', 'annualFee'],
  'teacher-workload-planner': ['teachers'],
  'school-operations-cost-calculator': ['students', 'fee', 'payroll', 'rent', 'utilities'],
};

export function splitSpec(spec: ToolSpec): { ask: FieldDef[]; more: { title: ToolSpec['groups'][number]['title']; fields: FieldDef[] }[] } {
  const ids = ASK[spec.slug] ?? spec.groups.flatMap((g) => g.fields.map((f) => f.id));
  const all = spec.groups.flatMap((g) => g.fields);
  return {
    ask: ids.map((id) => all.find((f) => f.id === id)).filter((f): f is FieldDef => Boolean(f)),
    more: spec.groups.map((g) => ({ title: g.title, fields: g.fields.filter((f) => !ids.includes(f.id)) })).filter((g) => g.fields.length),
  };
}

// The first thing typed ends the example: the boxes in sight keep their figures for the visitor to replace, and the
// folded ones go back to neutral, so no example figure is ever left working out of sight.
export function leaveExample(spec: ToolSpec, example: Values): Values {
  const ids = ASK[spec.slug];
  if (!ids) return example;
  return { ...example, ...Object.fromEntries(Object.entries(spec.defaults).filter(([id]) => !ids.includes(id))) };
}
