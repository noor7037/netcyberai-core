import { withBackendConnection, withPlatformService } from '@/lib/auth/db';
import { requestEmailCode } from '@/lib/auth/account';
import { inviteUserToSchool } from '@/lib/auth/admin-actions';
import { emailSenderFromEnv } from '@/lib/email/sender';
import { markProvisioned } from '@/lib/onboarding/applications';
import { inviteSendHandler } from '@/lib/onboarding/invitations';
import { COMPLAINT_ESCALATE_JOB, complaintEscalateHandler } from '@/lib/complaints/complaints';
import { BILLING_NIGHTLY_JOB, billingNightlyHandler } from '@/lib/control/billing-nightly';
import { EVENT_REMIND_JOB, eventRemindHandler } from '@/lib/events/events';
import { HOMEWORK_FOLLOW_UP_JOB, homeworkFollowUpHandler } from '@/lib/homework/follow-up';
import { feesNightlyHandler } from '@/lib/fees/nightly';
import { PTM_APP_REMIND_JOB, PTM_REMIND_JOB, ptmAppRemindHandler, ptmRemindHandler } from '@/lib/ptm/ptm';
import { bulkRunHandler } from '@/lib/frameworks/bulk-engine';
import { ticketNotifyHandler } from '@/lib/support/tickets';
import { whatsappSendHandler, WHATSAPP_SEND_JOB } from '@/lib/whatsapp/gate';
import { AI_SMOKE_JOB, CONTENT_PREPARE_JOB, aiSmokeHandler, contentPrepareHandler } from './ai-jobs';
import { AI_HEALTH_PROBE_JOB, aiHealthProbeHandler } from '@/lib/ai/gateway/probe';
import { AI_UPKEEP_JOB, aiUpkeepHandler } from '@/lib/ai/gateway/upkeep';
import { CHAT_RETENTION_JOB, chatRetentionHandler } from '@/lib/family/chat-retention';
import { LEARNING_MEMORY_JOB, learningMemoryHandler } from '@/lib/family/learning-memory';
import { AI_OPS_DAILY_JOB, TUTOR_PARENT_REPORT_JOB, TUTOR_QUIZ_JOB } from '@/lib/ai/agents/jobs';
import { aiOpsDailyHandler } from '@/lib/ai/ops-daily';
import { FUTURE_EXPIRE_JOB, futureExpireHandler } from '@/lib/future/expire';
import { enqueueWeeklyReports, parentReportHandler } from '@/lib/family/parent-report';
import { log } from '@/lib/observability/log';
import { DEMO_SETUP_JOB, demoSetupHandler } from './demo-setup';
import { PUSH_SCAN_JOB, pushScanHandler } from '@/lib/family/push';
import { quizJobHandler } from '@/lib/family/quiz';
import { AI_SESSION_QUIZ_SERVED } from '@/lib/family/quiz-served';
import { CERTIFICATE_READY_JOB_TYPE, certificateReadyHandler } from '@/lib/family/certificate-ready';
import { markingGroupHandler, markingMarkHandler, markingReadHandler } from '@/lib/marking/pipeline';
import { MARKING_GROUP_JOB, MARKING_MARK_JOB, MARKING_READ_JOB } from '@/lib/marking/queue';
import { PICTURES_SWEEP_JOB, picturesSweepHandler } from '@/lib/marking/retention';
import { RESULT_PDFS_SWEEP_JOB, resultPdfsSweepHandler } from '@/lib/marking/checked-pdf-store';
import { ONLINE_MARK_JOB, ONLINE_SWEEP_JOB, onlineMarkHandler, onlineSweepHandler } from '@/lib/online/mark';
import { PAPERS_MAKE_JOB, papersMakeHandler } from '@/lib/papers/make';
import { reportCardJobHandler } from '@/lib/exams/report-card-files';
import { REPORT_CARD_JOB } from '@/lib/exams/report-card-queue';
import { emailSendHandler } from './email-handler';
import { LEAD_REPLY_JOB, leadReplyHandler } from '@/lib/leads/reply';
import { recordHandledTypes } from './handled-types';
import { jobQueue } from './pg-queue';
import { runJobs, KICK_BUDGET_MS, RUN_BATCH_CAP, type RunSummary } from './runner';
import { AUTOMATION_NIGHTLY_JOB, automationNightlyHandler } from '@/lib/automation/job';
import { NIGHTLY_CHECK_JOB, PRESENCE_JOB, WEEKLY_CHECK_UP_JOB, auditorWeeklyHandler, earlyWarningNightlyHandler, staffPresenceCloseHandler } from './school-checks';
import { asSchool } from './school-context';
import { EVENING_JOB, assistantDay, eveningSummaryHandler } from '@/lib/summary/job';
import { PENDING_SWEEP_JOB, pendingSweepHandler } from './pending-sweep';
import { familyTutorFileStorage, supabaseFileStorage } from '@/lib/storage/supabase-file-storage';
import { storageHealth } from '@/lib/observability/storage-health';
import type { JobHandler, Sql } from './types';

// Every job type and its handler, wired to production services (C97).
// The WhatsApp job's handler lives in the send-gate itself
// (src/lib/whatsapp/gate.ts): nothing else may call a provider, which
// scripts/check_whatsapp_send_gate.py enforces for all of src/.

const platform = withPlatformService as <T>(fn: (db: Sql) => Promise<T>) => Promise<T>;

export function productionHandlers(): Record<string, JobHandler> {
  return {
    'email.send': emailSendHandler({ sender: emailSenderFromEnv, platform }),
    // W12-F: a reply to a website lead (the automatic first reply, or one typed in Control → Leads), recorded once sent.
    [LEAD_REPLY_JOB]: leadReplyHandler({ sender: emailSenderFromEnv, platform }),
    'invite.send': inviteSendHandler({
      platform,
      queue: jobQueue,
      inviteUser: inviteUserToSchool,
      sendPasswordEmail: (email, redirectTo) => requestEmailCode(email, 'reset', redirectTo),
      markProvisioned,
    }),
    // Bulk actions above their syncLimit (C112).
    'bulk.run': bulkRunHandler({ platform }),
    // A new support ticket: the founder's email (C127).
    'ticket.notify': ticketNotifyHandler({ platform, queue: jobQueue }),
    // One queued WhatsApp message (C185): every rule read again at the moment of sending, through the one gate. The
    // store holds a message's document until it is sent (C366).
    [WHATSAPP_SEND_JOB]: whatsappSendHandler({ platform: withPlatformService, queue: jobQueue, storage: supabaseFileStorage }),
    // Each night after midnight in India: overdue dues, late fees where a school has them on, the reconciliation check (C163).
    'fees.nightly': feesNightlyHandler({ platform, queue: jobQueue }),
    // The day before a parent-teacher meeting: each booked parent is reminded (C193).
    [PTM_REMIND_JOB]: ptmRemindHandler({ platform: withPlatformService, queue: jobQueue }),
    // W21-M7: a certificate made ready reaches the linked families by email (src/lib/family/certificate-ready.ts).
    [CERTIFICATE_READY_JOB_TYPE]: certificateReadyHandler({ platform, queue: jobQueue }),
    // W20-E: the Family app's email the day before, for a booking made in the app that still stands.
    [PTM_APP_REMIND_JOB]: ptmAppRemindHandler({ platform: withPlatformService, queue: jobQueue }),
    // The day before a school event: everyone invited who did not say no (C194).
    [EVENT_REMIND_JOB]: eventRemindHandler({ platform: withPlatformService, queue: jobQueue }),
    // C544: each morning in India after quiet hours, homework due the school day before and marked not done, one
    // WhatsApp message per child and guardian, through the send-gate's outbox.
    [HOMEWORK_FOLLOW_UP_JOB]: homeworkFollowUpHandler({ platform, queue: jobQueue }),
    // A complaint still open at its due time is passed to the principal (C195).
    [COMPLAINT_ESCALATE_JOB]: complaintEscalateHandler({ platform: withPlatformService, queue: jobQueue }),
    // Each night after midnight in India: a school past its paid-until day goes into grace, then read-only (C204).
    [BILLING_NIGHTLY_JOB]: billingNightlyHandler({ platform }),
    // Each night after midnight in India, one job a school with Early Warning on: the check "Check now" runs, in the
    // school's own session as its office sees it, with no person (C210).
    [NIGHTLY_CHECK_JOB]: earlyWarningNightlyHandler({ asSchool }),
    // Early each Monday in India, one job a school with the auditor on: the week's check-up, the same way (C210).
    [WEEKLY_CHECK_UP_JOB]: auditorWeeklyHandler({ asSchool }),
    // C570: each night at 00:40 in India, one job a school with Automation OS on: the rules it switched on, in the school's own session, with no person. Cards and drafts only; nothing is sent.
    [AUTOMATION_NIGHTLY_JOB]: automationNightlyHandler({ asSchool }),
    // C572: each night after midnight in India, one job a school with staff presence on: the day just ended is closed (absent and on-leave rows), never on a day the school does not work.
    [PRESENCE_JOB]: staffPresenceCloseHandler({ asSchool }),
    // C626: each evening at 19:00 in India, one job a school: the principal's evening summary by email, counted in the school's own session with no person.
    [EVENING_JOB]: eveningSummaryHandler({ asSchool, platform, queue: jobQueue, assistants: (schoolId, now) => withBackendConnection((db) => assistantDay(db, schoolId, now)) }),
    // Each hour: every school's record documents sent and never confirmed, older than 15 minutes, are removed (C237).
    [PENDING_SWEEP_JOB]: pendingSweepHandler({ platform, storage: supabaseFileStorage, storageWorks: async () => (await storageHealth()) === 'ok' }),
    // W2 (C316): the AI smoke test, and preparing chapters' explanations for review one line per run.
    [AI_SMOKE_JOB]: aiSmokeHandler({ platform }),
    // G5 (C373): every 15 minutes, each provider in a route is asked its free key check (never a paid answer).
    [AI_HEALTH_PROBE_JOB]: aiHealthProbeHandler({ platform }),
    // W5-7 (C394): each hour, the AI spend alert to the founders and the ledger's 90-day retention.
    [AI_UPKEEP_JOB]: aiUpkeepHandler({ platform, queue: jobQueue }),
    // C652 (C645): each day at 03:00 in India, a child's tutor turns older than 90 days go, their files first.
    [CHAT_RETENTION_JOB]: chatRetentionHandler({
      platform,
      storage: familyTutorFileStorage,
      storageWorks: async () => (await storageHealth()) === 'ok',
      note: (c) => log(c.deferred ? 'warn' : 'info', 'family.chat_retention', { turns: c.turns, turnsWithFiles: c.filesTurns, filesDeferred: c.deferred }),
    }),
    // C655: once a chat has been quiet, the tutor's learning memory of that child and subject is rewritten, in the
    // family's own session. The log line holds the outcome, nothing of the child's.
    [LEARNING_MEMORY_JOB]: learningMemoryHandler({ platform, note: (outcome) => log('info', 'family.memory', { outcome }) }),
    [CONTENT_PREPARE_JOB]: contentPrepareHandler({ platform, queue: jobQueue }),
    // W16-A1: the Tutor's slow work (src/lib/ai/agents/jobs.ts); the parent report is a long job (./runner.ts).
    // W16-B3: the weekly parent report, one job an account, in the family's own session (src/lib/family/parent-report.ts).
    [TUTOR_PARENT_REPORT_JOB]: parentReportHandler({ platform, queue: jobQueue }),
    // W16-B4: the daily look at the tutor's use (src/lib/ai/ops-daily.ts), each night after midnight in India. On a Sunday
    // it also queues the week's parent reports (W16-B3's enqueueWeeklyReports), after its own work.
    [AI_OPS_DAILY_JOB]: aiOpsDailyHandler({ platform, queue: jobQueue, weeklyReports: (db, queue, week) => enqueueWeeklyReports({ platform: async (fn) => fn(db), queue }, week) }),
    // Future tab (15 Nov 2026): each night after midnight in India, listings move on from their dates, closed ones are archived
    // (never deleted) and yearly series are copied forward as 'expected' for review (src/lib/future/expire.ts).
    [FUTURE_EXPIRE_JOB]: futureExpireHandler({ platform }),
    // W16-B1: a quiz from a session at its end, in the conversation's own family session (src/lib/family/quiz.ts). The log
    // line holds the outcome and the attempt, nothing of the child's.
    // C636: while the Quick quiz is stopped its job ends at once and asks no model (no child's words leave for it).
    [TUTOR_QUIZ_JOB]: AI_SESSION_QUIZ_SERVED ? quizJobHandler({ platform, note: (facts) => log('info', 'tutor.quiz', facts) }) : async () => log('info', 'tutor.quiz', { outcome: 'stopped' }),
    // W2 item 1 (C324): the internal demo pilot's school on the test database, built through the app's own functions.
    [DEMO_SETUP_JOB]: demoSetupHandler({ platform, queue: jobQueue }),
    // Every ten minutes: a linked family's browsers hear of new homework, notices and results, and tonight's practice
    // or plan once an evening, each account inside its own family session (M3-8b, C339).
    [PUSH_SCAN_JOB]: pushScanHandler({ platform }),
    // AM-2 (C347): AI answer-sheet marking, in the school's own session as its office sees it, with no person (the
    // 'marking.pipeline' school job). Reading a run of pages and marking a script wait for the AI: the runner starts at
    // most one of those a run (./runner.ts, LONG_JOB_TYPES). Making the scripts is quick.
    [MARKING_READ_JOB]: markingReadHandler({ asSchool, queue: jobQueue, storage: supabaseFileStorage }),
    [MARKING_GROUP_JOB]: markingGroupHandler({ asSchool, queue: jobQueue }),
    [MARKING_MARK_JOB]: markingMarkHandler({ asSchool, queue: jobQueue, storage: supabaseFileStorage }),
    // C230-AG: answer-sheet pictures deleted after the school's days (and pages taken out), hourly, as the platform.
    [PICTURES_SWEEP_JOB]: picturesSweepHandler({ platform, storage: supabaseFileStorage, storageWorks: async () => (await storageHealth()) === 'ok' }),
    // aq-5 begin
    // C366: the checked papers' PDFs kept for WhatsApp, deleted once sent and at the latest after seven days, hourly.
    [RESULT_PDFS_SWEEP_JOB]: resultPdfsSweepHandler({ platform, storage: supabaseFileStorage, storageWorks: async () => (await storageHealth()) === 'ok' }),
    // aq-5 end
    // AQ-4 (C365): an online test's script, made and marked in the school's marking session (its written answers wait
    // for the AI, so it is a long job: ./runner.ts); and every two minutes, as the platform, attempts past their
    // deadline are timed out and ended attempts without a script are queued.
    [ONLINE_MARK_JOB]: onlineMarkHandler({ asSchool }),
    [ONLINE_SWEEP_JOB]: onlineSweepHandler({ platform }),
    // aq-2 begin
    // AQ-2 (C362, C363): a question paper's questions made from what was taught, from the school's bank first and the
    // AI for the rest, in the school's own session as its office sees it, with no person. A long job (./runner.ts).
    [PAPERS_MAKE_JOB]: papersMakeHandler({ asSchool }),
    // aq-2 end
    // W14-F: each child's report card made as a file when the class is published, in the school's own session as its
    // office sees it, with no person (the 'exams.report_cards' school job).
    [REPORT_CARD_JOB]: reportCardJobHandler({ asSchool, storage: supabaseFileStorage }),
  };
}

// The sweeper. First it writes down the job types this deployed code can run (C210, ./handled-types.ts): the
// database queues a scheduled school check only once its type is on that list, so nothing is queued before the code
// that runs it is deployed. A write is made only when the list changed. If it fails, the jobs still run.
export async function runDueJobs(): Promise<RunSummary> {
  const handlers = productionHandlers();
  try {
    await recordHandledTypes(platform, Object.keys(handlers));
  } catch (err) {
    console.error('[jobs] could not record the job types this code runs', err instanceof Error ? err.name : 'error');
  }
  return runJobs({ handlers, limit: RUN_BATCH_CAP, longJobs: true });
}

// Right after a request commits: run the jobs it just enqueued, within a
// short budget. Never throws; whatever is not done here the sweeper does.
export async function kickJobs(idempotencyKeys: string[]): Promise<void> {
  if (!idempotencyKeys.length) return;
  try {
    await runJobs({ handlers: productionHandlers(), onlyKeys: idempotencyKeys, limit: idempotencyKeys.length, budgetMs: KICK_BUDGET_MS });
  } catch (err) {
    console.error('[jobs] kick failed; the sweeper will retry', err instanceof Error ? err.name : 'error');
  }
}
