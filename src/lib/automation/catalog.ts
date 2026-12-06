import type { StaffRole } from '@/lib/auth/types';

// Automation OS v1 (C570, docs/29 section 3): the prebuilt rules, who may do what, and the one job name. A rule is a fixed
// piece of code the app ships; the school only switches it on or off and tunes what its settings allow. A rule's actions
// are a card for a person, or a draft that waits for the principal: never a message by itself, and no language model.

export const AUTOMATION_NIGHTLY_JOB = 'automation.nightly';

export const RULE_KEYS = ['absent_3_days'] as const;
export type RuleKey = (typeof RULE_KEYS)[number];
export const isRuleKey = (v: unknown): v is RuleKey => typeof v === 'string' && (RULE_KEYS as readonly string[]).includes(v);

// The principal and the school admin read the rules, the runs and the waiting drafts, and switch rules on or off; only the
// principal decides a draft (the same as telling a family about a chronic absence).
export const RULE_ROLES: readonly string[] = ['principal', 'school_admin'];
export const DECIDE_ROLES: readonly string[] = ['principal'];
export const canSwitch = (role: StaffRole | string) => RULE_ROLES.includes(role);

// What a rule's settings may hold. A rule with no setting takes none. Anything else is refused, never stored.
export type RuleSettings = { familyDraft?: boolean };
export function cleanSettings(key: RuleKey, raw: unknown): { ok: true; settings: RuleSettings } | { ok: false } {
  if (raw === undefined) return { ok: true, settings: {} };
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false };
  const o = raw as Record<string, unknown>;
  if (key === 'absent_3_days') {
    const extra = Object.keys(o).filter((k) => k !== 'familyDraft');
    if (extra.length > 0 || (o.familyDraft !== undefined && typeof o.familyDraft !== 'boolean')) return { ok: false };
    return { ok: true, settings: o.familyDraft === undefined ? {} : { familyDraft: o.familyDraft } };
  }
  return { ok: false };
}

export type RunOutcome = 'done' | 'nothing' | 'failed';
export type RuleCounts = Record<string, number>;
