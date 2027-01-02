import type { MessageKey } from '@/lib/i18n';
import type { Form6Advisory } from './form6';
import type { Register } from './qualifications';

// The compliance checklist (C578): each requirement the compliance desk keeps, with its state read from the school's own
// records, its date when it has one, and the one place to act. Nothing here is a new rule: the register's own counts,
// the disclosure items, the SQAAF evidence and the Form 6 advisory, as the desk already works them out. A requirement
// whose records could not be read says "unknown", never a made-up good state.
export type ChecklistArea = 'staff' | 'public' | 'fees' | 'quality';
export type ChecklistState = 'ok' | 'attn' | 'unknown';
export type ChecklistRow = {
  id: string;
  area: ChecklistArea;
  title: MessageKey;
  state: ChecklistState;
  detail: { key: MessageKey; params?: Record<string, string | number> };
  due: string | null; // an ISO date when the requirement has one
  href: string;
  action: MessageKey;
};
export type ChecklistInput = {
  register: Register | null;
  disclosureCount: number | null;
  sqaaf: { standards: number; withEvidence: number } | null;
  form6: Form6Advisory | null;
};

const DESK = '/app/compliance/desk';

export function buildChecklist(i: ChecklistInput): ChecklistRow[] {
  const rows: ChecklistRow[] = [];
  if (i.register) {
    const r = i.register;
    const soonest = r.endings[0];
    rows.push({
      id: 'qualifications',
      area: 'staff',
      title: 'c578h.cl.qualifications',
      state: r.totals.staff === 0 ? 'unknown' : r.totals.withGaps > 0 || r.totals.passed > 0 || r.totals.ending > 0 ? 'attn' : 'ok',
      detail: r.totals.staff === 0 ? { key: 'c578h.cl.qualifications.none' } : { key: 'c578h.cl.qualifications.d', params: { recorded: r.totals.recorded, staff: r.totals.staff, gaps: r.totals.withGaps } },
      due: soonest?.until ?? null,
      href: DESK,
      action: 'c578h.cl.act.qualifications',
    });
    rows.push({
      id: 'tet',
      area: 'staff',
      title: 'c578h.cl.tet',
      state: r.totals.passed > 0 ? 'attn' : r.totals.ending > 0 ? 'attn' : 'ok',
      detail: { key: 'c578h.cl.tet.d', params: { ending: r.totals.ending, passed: r.totals.passed } },
      due: soonest?.until ?? null,
      href: DESK,
      action: 'c578h.cl.act.tet',
    });
  }
  if (i.disclosureCount !== null) {
    rows.push({
      id: 'disclosure',
      area: 'public',
      title: 'c578h.cl.disclosure',
      state: i.disclosureCount > 0 ? 'ok' : 'attn',
      detail: i.disclosureCount > 0 ? { key: 'c578h.cl.disclosure.d', params: { count: i.disclosureCount } } : { key: 'c578h.cl.disclosure.none' },
      due: null,
      href: DESK,
      action: 'c578h.cl.act.disclosure',
    });
  }
  if (i.form6?.jurisdictionApplies) {
    const f = i.form6;
    const unset = f.cpiState === 'unknown' || f.deadlineState === 'unknown';
    rows.push({
      id: 'form6',
      area: 'fees',
      title: 'c578h.cl.form6',
      state: f.deadlineState === 'past_deadline' || f.cpiState === 'above_advisory' ? 'attn' : unset || f.cpiState === 'no_comparison' ? 'unknown' : 'ok',
      detail:
        f.cpiState === 'above_advisory' ? { key: 'c578h.cl.form6.above' } : f.deadlineState === 'past_deadline' ? { key: 'c578h.cl.form6.past' } : unset ? { key: 'c578h.cl.form6.unset' } : f.cpiState === 'no_comparison' ? { key: 'c578h.cl.form6.noCompare' } : { key: 'c578h.cl.form6.within' },
      due: f.filingDeadline,
      href: DESK,
      action: 'c578h.cl.act.form6',
    });
  }
  if (i.sqaaf) {
    rows.push({
      id: 'sqaaf',
      area: 'quality',
      title: 'c578h.cl.sqaaf',
      state: i.sqaaf.standards === 0 ? 'unknown' : i.sqaaf.withEvidence === i.sqaaf.standards ? 'ok' : 'attn',
      detail: i.sqaaf.standards === 0 ? { key: 'c578h.cl.sqaaf.none' } : { key: 'c578h.cl.sqaaf.d', params: { done: i.sqaaf.withEvidence, standards: i.sqaaf.standards } },
      due: null,
      href: DESK,
      action: 'c578h.cl.act.sqaaf',
    });
  }
  return rows;
}
