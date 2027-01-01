import type { Form6Advisory } from './form6';
import type { Register, StaffEntry } from './qualifications';

// The compliance desk's one list (C691): what is missing or ends soon, the most urgent first, and what is done. No new
// rule: the register's own gaps and endings, the Form 6 advisory, the disclosure items kept and the SQAAF evidence,
// as the desk already reads them. What was never entered is said as not entered, and nothing is "done" unless the data
// shows it.

export type DeskInput = {
  register: Register;
  disclosureCount: number;
  sqaaf: { standards: number; withEvidence: number };
  form6: Form6Advisory | null; // null: it could not be read
};

export type DeskItem =
  | { kind: 'teacher'; id: string; staff: StaffEntry }
  | { kind: 'noStaff'; id: string }
  | { kind: 'deadlinePassed' | 'deadlineSoon' | 'deadlineEntered'; id: string; date: string }
  | { kind: 'deadlineMissing' | 'cpiMissing' | 'cpiEntered' | 'feeAbove' | 'form6Failed'; id: string }
  | { kind: 'disclosureMissing'; id: string }
  | { kind: 'disclosureEntered'; id: string; count: number }
  | { kind: 'sqaafMissing' | 'sqaafDone'; id: string; left: number; standards: number };

// The four parts of the desk, and one thing's own form. The address after "#" names what is open.
export const DESK_PARTS = ['qualifications', 'disclosure', 'form6', 'sqaaf'] as const;
export type DeskView = 'list' | (typeof DESK_PARTS)[number] | 'add-disclosure' | 'cpi' | 'deadline' | `teacher-${string}`;

export function deskView(hash: string): DeskView {
  const v = hash.replace(/^#/, '');
  return (DESK_PARTS as readonly string[]).includes(v) || v === 'add-disclosure' || v === 'cpi' || v === 'deadline' || v.startsWith('teacher-') ? (v as DeskView) : 'list';
}

// Where an item's one button goes.
export function itemView(item: DeskItem): DeskView {
  switch (item.kind) {
    case 'teacher': return `teacher-${item.staff.user_id}`;
    case 'noStaff': return 'qualifications';
    case 'deadlinePassed':
    case 'deadlineSoon':
    case 'deadlineEntered':
    case 'deadlineMissing': return 'deadline';
    case 'cpiMissing':
    case 'cpiEntered': return 'cpi';
    case 'feeAbove':
    case 'form6Failed': return 'form6';
    case 'disclosureMissing': return 'add-disclosure';
    case 'disclosureEntered': return 'disclosure';
    default: return 'sqaaf';
  }
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

// The order: what has already ended, then what ends soon (soonest first), then what was never entered.
export function deskList(input: DeskInput): { todo: DeskItem[]; done: DeskItem[] } {
  const ranked: { item: DeskItem; rank: number; days: number }[] = [];
  const done: DeskItem[] = [];
  const add = (item: DeskItem, rank: number, days = 0) => ranked.push({ item, rank, days });
  const { register, form6, sqaaf } = input;

  if (!register.staff.length) add({ kind: 'noStaff', id: 'no-staff' }, 4);
  for (const staff of register.staff) {
    const item: DeskItem = { kind: 'teacher', id: staff.user_id, staff };
    const soonest = staff.endings.length ? Math.min(...staff.endings.map((e) => e.days)) : null;
    if (soonest !== null) add(item, soonest < 0 ? 0 : 2, soonest);
    else if (!staff.qualification) add(item, 4);
    else if (staff.gaps.length) add(item, 5);
    else done.push(item);
  }

  if (!form6) add({ kind: 'form6Failed', id: 'form6' }, 3);
  else if (form6.jurisdictionApplies) {
    const date = form6.filingDeadline ? String(form6.filingDeadline).slice(0, 10) : null;
    if (!date) add({ kind: 'deadlineMissing', id: 'deadline' }, 6);
    else if (form6.deadlineState === 'past_deadline') add({ kind: 'deadlinePassed', id: 'deadline', date }, 1);
    else if (daysBetween(register.today, date) <= register.settings.window) add({ kind: 'deadlineSoon', id: 'deadline', date }, 2, daysBetween(register.today, date));
    else done.push({ kind: 'deadlineEntered', id: 'deadline', date });
    if (form6.cpiPercent === null) add({ kind: 'cpiMissing', id: 'cpi' }, 6);
    else done.push({ kind: 'cpiEntered', id: 'cpi' });
    if (form6.cpiState === 'above_advisory') add({ kind: 'feeAbove', id: 'fee-above' }, 3);
  }

  if (input.disclosureCount === 0) add({ kind: 'disclosureMissing', id: 'disclosure' }, 7);
  else done.push({ kind: 'disclosureEntered', id: 'disclosure', count: input.disclosureCount });

  const left = sqaaf.standards - sqaaf.withEvidence;
  if (left > 0) add({ kind: 'sqaafMissing', id: 'sqaaf', left, standards: sqaaf.standards }, 8);
  else if (sqaaf.standards > 0) done.push({ kind: 'sqaafDone', id: 'sqaaf', left: 0, standards: sqaaf.standards });

  // Equal items keep the order they came in: the register's is by name.
  return { todo: ranked.sort((a, b) => a.rank - b.rank || a.days - b.days).map((r) => r.item), done };
}
