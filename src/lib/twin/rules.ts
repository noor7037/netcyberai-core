import type { SchoolRole } from '@/lib/contracts/modules';

// Digital Twin v1 (C571, docs/29 section 3): what-ifs worked out from the school's OWN records, as a range with every
// assumption written down. Pure rules, no database and no language model. A line of words is a message key and its
// numbers, so the screen says it in the person's language and a stored run reads the same years later.

export const TWIN_ROLES: readonly SchoolRole[] = ['principal', 'school_admin'];
export const TWIN_KINDS = ['fee_change', 'hiring', 'attendance_target'] as const;
export type TwinKind = (typeof TWIN_KINDS)[number];
export const isTwinKind = (v: unknown): v is TwinKind => (TWIN_KINDS as readonly unknown[]).includes(v);

// How much history a what-if needs before it says anything (a school with less is told so, never given a figure).
export const MIN_FULL_YEARS = 2;
export const MIN_ATTENDANCE_WEEKS = 4;
export const ATTENDANCE_WEEKS = 12;
export const RUNS_LISTED = 20;

export type Line = { key: string; params?: Record<string, string | number> };
export type DataWindow = { from: string; to: string };

export type TwinResult = {
  kind: TwinKind;
  // The range. Its unit depends on the kind: fee_change money in minor units (paise), hiring periods a teacher a
  // week, attendance_target extra present-days a week. Null when notEnoughData is set.
  low: number | null;
  high: number | null;
  unit: 'minor' | 'periods_per_week' | 'present_days_per_week';
  basis: Line;
  assumptions: Line[];
  notEnoughData?: Line;
  // True when the principal typed the figure the range rests on ("Your assumption").
  yourAssumption?: boolean;
  // Further numbers the result card shows beside the range.
  detail: Record<string, number | string | null>;
  window: DataWindow;
};

export type TwinInput =
  | { kind: 'fee_change'; percent: number; headId?: string; classId?: string; ownLeavingPercent?: number }
  | { kind: 'hiring'; teachers: number; subjectId?: string }
  | { kind: 'attendance_target'; targetPercent: number };

export type ParsedInput = { ok: true; input: TwinInput } | { ok: false; field: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const optId = (v: unknown): { ok: true; value?: string } | { ok: false } => (v === undefined || v === null || v === '' ? { ok: true } : typeof v === 'string' && UUID.test(v) ? { ok: true, value: v } : { ok: false });

// The request body of a question, checked. `field` names what to fix.
export function parseInput(kind: unknown, raw: unknown): ParsedInput {
  const body = typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  if (kind === 'fee_change') {
    const percent = num(body.percent);
    if (percent === null || percent < -50 || percent > 100) return { ok: false, field: 'percent' };
    const head = optId(body.headId);
    if (!head.ok) return { ok: false, field: 'headId' };
    const cls = optId(body.classId);
    if (!cls.ok) return { ok: false, field: 'classId' };
    const own = body.ownLeavingPercent === undefined || body.ownLeavingPercent === null || body.ownLeavingPercent === '' ? undefined : num(body.ownLeavingPercent);
    if (own === null || (own !== undefined && (own < 0 || own > 100))) return { ok: false, field: 'ownLeavingPercent' };
    return { ok: true, input: { kind, percent, ...(head.value ? { headId: head.value } : {}), ...(cls.value ? { classId: cls.value } : {}), ...(own !== undefined ? { ownLeavingPercent: own } : {}) } };
  }
  if (kind === 'hiring') {
    const teachers = num(body.teachers);
    if (teachers === null || !Number.isInteger(teachers) || teachers < 1 || teachers > 50) return { ok: false, field: 'teachers' };
    const subject = optId(body.subjectId);
    if (!subject.ok) return { ok: false, field: 'subjectId' };
    return { ok: true, input: { kind, teachers, ...(subject.value ? { subjectId: subject.value } : {}) } };
  }
  if (kind === 'attendance_target') {
    const targetPercent = num(body.targetPercent);
    if (targetPercent === null || targetPercent < 1 || targetPercent > 100) return { ok: false, field: 'targetPercent' };
    return { ok: true, input: { kind, targetPercent } };
  }
  return { ok: false, field: 'kind' };
}
