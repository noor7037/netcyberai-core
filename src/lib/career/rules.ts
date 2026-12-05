// Career Graph rules (C574, docs/17 row 30). Pure: no database, no session, no model call.
//
//   - Class 9 and above only (the one class order, src/lib/classes/class-order.ts).
//   - A student's marks are read against the student's OWN history only, never against classmates (the rule of
//     src/lib/genome). The input has no field for anyone else's marks.
//   - Clusters come from the ADOPTED framework only, each with the evidence rows it rests on. With no adopted
//     framework the answer is [] : the product never invents a cluster.
//   - A suggestion is a draft for a person to approve. Nothing here decides anything about a child.

import { classRank } from '@/lib/classes/class-order';

export const CAREER_RULE_VERSION = 1;

// The one class a school may first run this for.
export const CAREER_FROM_CLASS = 9;

export type OwnMark = { subject: string; percent: number; date: string };

export type FrameworkRule = {
  ruleId: string;
  fromClass: number;
  // What the framework's rule asks for: a cluster, the subjects the student's own marks must show (any of them),
  // the line each of those must reach, and the interests (any of them) the student gave.
  rule: { clusterId: string; subjects?: string[]; minPercent?: number; interests?: string[] };
};

export type CareerFramework = {
  frameworkId: string;
  status: 'draft' | 'adopted';
  clusters: { clusterId: string; name: string; sourceRef: string }[];
  rules: FrameworkRule[];
};

export type EvidenceRow =
  | { kind: 'marks'; subject: string; latestPercent: number; ownAveragePercent: number; examsCount: number; latestDate: string }
  | { kind: 'interest'; interest: string };

export type ClusterSuggestion = {
  frameworkId: string;
  clusterId: string;
  clusterName: string;
  ruleId: string;
  ruleVersion: number;
  evidence: EvidenceRow[];
};

const norm = (s: string) => s.trim().toLowerCase();

export function isCareerClass(classLevel: string | number): boolean {
  return classRank(String(classLevel), null) >= classRank(String(CAREER_FROM_CLASS), null) && classRank(String(classLevel), null) < 1000;
}

// The student's own marks in one subject, oldest first, as their own history.
function ownSeries(marks: readonly OwnMark[], subject: string): OwnMark[] {
  const key = norm(subject);
  return marks.filter((m) => norm(m.subject) === key && Number.isFinite(m.percent)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function suggestClusters(input: { classLevel: string | number; marks: readonly OwnMark[]; interests: readonly string[]; framework: CareerFramework | null | undefined }): ClusterSuggestion[] {
  const { framework } = input;
  if (!framework || framework.status !== 'adopted') return [];
  if (!isCareerClass(input.classLevel)) return [];
  const level = Number(String(input.classLevel).trim());
  const interests = new Set(input.interests.map(norm));
  const out: ClusterSuggestion[] = [];
  for (const r of framework.rules) {
    if (Number.isFinite(level) && r.fromClass > level) continue;
    const cluster = framework.clusters.find((c) => c.clusterId === r.rule.clusterId);
    if (!cluster) continue;
    const wantSubjects = r.rule.subjects ?? [];
    const wantInterests = r.rule.interests ?? [];
    // A rule that asks for nothing matches no one.
    if (wantSubjects.length === 0 && wantInterests.length === 0) continue;
    const evidence: EvidenceRow[] = [];
    for (const subject of wantSubjects) {
      const series = ownSeries(input.marks, subject);
      if (series.length === 0) continue;
      const latest = series[series.length - 1];
      if (typeof r.rule.minPercent === 'number' && latest.percent < r.rule.minPercent) continue;
      const average = series.reduce((sum, m) => sum + m.percent, 0) / series.length;
      evidence.push({ kind: 'marks', subject, latestPercent: latest.percent, ownAveragePercent: Math.round(average * 10) / 10, examsCount: series.length, latestDate: latest.date });
    }
    for (const interest of wantInterests) if (interests.has(norm(interest))) evidence.push({ kind: 'interest', interest });
    // Each part the rule names (subjects, interests) must show at least one row.
    const marksOk = wantSubjects.length === 0 || evidence.some((e) => e.kind === 'marks');
    const interestOk = wantInterests.length === 0 || evidence.some((e) => e.kind === 'interest');
    if (!marksOk || !interestOk) continue;
    out.push({ frameworkId: framework.frameworkId, clusterId: cluster.clusterId, clusterName: cluster.name, ruleId: r.ruleId, ruleVersion: CAREER_RULE_VERSION, evidence });
  }
  return out;
}

export const DECIDERS: readonly string[] = ['principal', 'school_admin'];
export const NOTE_MAX = 2000;
