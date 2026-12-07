import type { Sql } from '@/lib/jobs/types';

// Patterns in learning, schools and people for the Control dashboard (C577), read from the records Control may see
// (never marks, exams or the Early Warning flags, C209). Children are counted, never named. Filled in by the C577
// patterns slice.

export type LearningPatterns = Record<string, never>;

export async function loadLearningPatterns(_db: Sql): Promise<LearningPatterns> {
  return {};
}
