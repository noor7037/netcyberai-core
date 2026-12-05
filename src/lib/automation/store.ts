import type { PoolClient } from 'pg';
import { writeAuditLog } from '@/lib/audit/log';
import type { StaffRole } from '@/lib/auth/types';
import { classOrderSql } from '@/lib/classes/class-order';
import { classLabel } from '@/lib/frameworks/class-label';
import { RULE_KEYS, canSwitch, cleanSettings, type RuleKey, type RuleSettings } from './catalog';

// Automation OS v1 (C570): what the three tabs read, and the one write a rule has (on or off, and its few settings). Row
// level security decides who reads and writes (the c570 migration); these checks say it in words first.

type Actor = { schoolId: string; userId: string; role: StaffRole };

export type RuleView = { key: RuleKey; enabled: boolean; settings: RuleSettings; updatedAt: string | null };
export async function listRules(db: PoolClient, schoolId: string): Promise<RuleView[]> {
  const stored = new Map((await db.query(`select key, enabled, settings, updated_at from automation_rules where school_id = $1`, [schoolId])).rows.map((r) => [r.key as string, r]));
  return RULE_KEYS.map((key) => {
    const r = stored.get(key);
    return { key, enabled: Boolean(r?.enabled), settings: (r?.settings ?? {}) as RuleSettings, updatedAt: r ? new Date(r.updated_at).toISOString() : null };
  });
}

export type SetRuleResult = { ok: true; rule: RuleView } | { ok: false; reason: 'not_allowed' | 'bad_settings' | 'nothing_to_change' };
export async function setRule(db: PoolClient, actor: Actor, key: RuleKey, change: { enabled?: unknown; settings?: unknown }): Promise<SetRuleResult> {
  if (!canSwitch(actor.role)) return { ok: false, reason: 'not_allowed' };
  if (change.enabled === undefined && change.settings === undefined) return { ok: false, reason: 'nothing_to_change' };
  if (change.enabled !== undefined && typeof change.enabled !== 'boolean') return { ok: false, reason: 'bad_settings' };
  const settings = change.settings === undefined ? null : cleanSettings(key, change.settings);
  if (settings && !settings.ok) return { ok: false, reason: 'bad_settings' };
  const before = (await listRules(db, actor.schoolId)).find((r) => r.key === key);
  const enabled = (change.enabled as boolean | undefined) ?? before?.enabled ?? false;
  const nextSettings = settings && settings.ok ? settings.settings : before?.settings ?? {};
  await db.query(
    `insert into automation_rules (school_id, key, enabled, settings, updated_by) values ($1, $2, $3, $4::jsonb, $5)
     on conflict (school_id, key) do update set enabled = excluded.enabled, settings = excluded.settings, updated_by = excluded.updated_by, updated_at = now()`,
    [actor.schoolId, key, enabled, JSON.stringify(nextSettings), actor.userId]
  );
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'automation.rule_set', targetType: 'automation_rules', targetId: undefined, beforeState: { key, enabled: before?.enabled ?? false, settings: before?.settings ?? {} }, afterState: { key, enabled, settings: nextSettings } });
  return { ok: true, rule: (await listRules(db, actor.schoolId)).find((r) => r.key === key) as RuleView };
}

export type RunView = { runId: string; ruleKey: RuleKey; runDate: string; startedAt: string; outcome: 'done' | 'nothing' | 'failed'; counts: Record<string, number>; error: string | null };
export const RUN_ROWS_MAX = 100;
export async function listRuns(db: PoolClient, schoolId: string, limit = RUN_ROWS_MAX): Promise<RunView[]> {
  const { rows } = await db.query(
    `select run_id, rule_key, run_date::text as run_date, started_at, outcome, counts, error from automation_runs where school_id = $1 order by started_at desc, run_id limit $2`,
    [schoolId, Math.min(limit, RUN_ROWS_MAX)]
  );
  return rows.map((r) => ({ runId: r.run_id, ruleKey: r.rule_key, runDate: r.run_date, startedAt: new Date(r.started_at).toISOString(), outcome: r.outcome, counts: r.counts ?? {}, error: r.error ?? null }));
}

export type GateReason = { status: string; reason: string | null };
export type DraftResult = { queued: number; held: number; withoutNumber: number; reasons: GateReason[] };
export type DraftView = {
  draftId: string; ruleKey: RuleKey; studentId: string; studentName: string; className: string; body: string;
  state: 'waiting' | 'approved' | 'rejected' | 'sent'; createdAt: string; decidedAt: string | null; result: DraftResult | null;
};
// The waiting drafts first (oldest first), then the latest decided ones.
export async function listDrafts(db: PoolClient, schoolId: string, decidedLimit = 20): Promise<DraftView[]> {
  const { rows } = await db.query(
    `(select d.*, s.name as student_name, c.name as class_name, c.section from automation_drafts d
        join students s on s.school_id = d.school_id and s.student_id = d.student_id
        join classes c on c.school_id = d.school_id and c.class_id = d.class_id
       where d.school_id = $1 and d.state = 'waiting' order by d.created_at, c.name, c.section, s.name, d.draft_id)
     union all
     (select d.*, s.name as student_name, c.name as class_name, c.section from automation_drafts d
        join students s on s.school_id = d.school_id and s.student_id = d.student_id
        join classes c on c.school_id = d.school_id and c.class_id = d.class_id
       where d.school_id = $1 and d.state <> 'waiting' order by d.decided_at desc, d.draft_id limit $2)`,
    [schoolId, decidedLimit]
  );
  return rows.map((r) => ({
    draftId: r.draft_id, ruleKey: r.rule_key, studentId: r.student_id, studentName: r.student_name, className: classLabel(r.class_name, r.section) ?? '', body: r.body, state: r.state,
    createdAt: new Date(r.created_at).toISOString(), decidedAt: r.decided_at ? new Date(r.decided_at).toISOString() : null, result: (r.result ?? null) as DraftResult | null,
  }));
}

// The class teacher's own open cards (what My Day shows): row level security keeps a teacher to the cards that are theirs.
export type CardView = { cardId: string; studentId: string; studentName: string; className: string; days: number; endedOn: string };
export async function listOpenCards(db: Pick<PoolClient, 'query'>, schoolId: string, userId: string): Promise<CardView[]> {
  const { rows } = await db.query(
    `select k.card_id, k.student_id, s.name as student_name, c.name as class_name, c.section, k.evidence
       from automation_cards k join students s on s.school_id = k.school_id and s.student_id = k.student_id
       join classes c on c.school_id = k.school_id and c.class_id = k.class_id
      where k.school_id = $1 and k.for_user_id = $2 and k.state = 'open' order by ${classOrderSql('c')}, s.name, k.card_id`,
    [schoolId, userId]
  );
  return rows.map((r) => ({ cardId: r.card_id, studentId: r.student_id, studentName: r.student_name, className: classLabel(r.class_name, r.section) ?? '', days: Number(r.evidence?.days ?? 0), endedOn: String(r.evidence?.endedOn ?? '') }));
}
