import { schoolOfJob, type AsSchool } from '@/lib/jobs/school-context';
import type { JobHandler } from '@/lib/jobs/types';
import { indiaDate } from '@/lib/time/india';
import { AUTOMATION_NIGHTLY_JOB } from './catalog';
import { runAutomation, type AutomationResult } from './engine';

// automation.nightly (C570): each night after midnight in India, one job a school whose Automation OS module is on (the
// c570 migration queues it): the rules the school switched on, in the school's own session as its office sees it, with no
// person. A second run the same night changes nothing. Nothing reaches a parent from here.
export { AUTOMATION_NIGHTLY_JOB };

type Deps = { asSchool: AsSchool; now?: () => Date; onDone?: (schoolId: string, result: AutomationResult) => void };

export function automationNightlyHandler(deps: Deps): JobHandler {
  return async (job) => {
    const now = (deps.now ?? (() => new Date()))();
    const schoolId = schoolOfJob(job, 'date', indiaDate(now));
    const result = await deps.asSchool(schoolId, AUTOMATION_NIGHTLY_JOB, (db) => runAutomation(db, schoolId, now));
    deps.onDone?.(schoolId, result);
  };
}
