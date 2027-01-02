import type { Lang } from '@/lib/i18n';
import { pickWords } from '@/lib/i18n/pick';
import type { Words } from '@/lib/i18n/words';

// The words a page's client components show, picked on the server (C402): by key prefix, beside the shell's own
// (shell-words.ts). A page wraps its content in <WordsProvider words={pageWords(lang, route)}>; a route ending in
// `/*` is picked by that folder's layout, for every page under it. So no Control page carries the whole message table
// (scripts/check_family_budget.py holds every Control page under 250 kB), and a component the school app shares with
// Control reads the same picked words there. test/i18n/page-words.test.ts follows each page's client files and fails
// when one names a key nobody picks, or a Control page imports the table again. Server only: pickWords reads the table.
export const PAGE_WORDS = {
  '/control/account': ['account.devices.'],
  '/control/ai': ['control.ai.', 'control.video.'],
  '/control/ai/lab': ['control.ai.', 'fam.subject.'],
  '/control/apps': ['control.apps.'],
  '/control/analytics': ['control.m6.an.', 'control.m6.wa.col.', 'control.m6.retry', 'control.m6.noSchools'],
  '/control/audit-logs': ['control.audit.', 'control.m6.audit.'],
  '/control/compliance': ['control.m6.cmp.', 'control.m6.col.', 'control.m6.loadError', 'control.m6.retry', 'control.m6.never', 'control.m6.notSaved', 'control.m6.cancel'],
  '/control/integrations': ['control.m6.int.', 'control.m6.loadError', 'control.m6.retry', 'control.m6.never', 'c692.int.'],
  '/control/billing-plans': ['billing.', 'module.'],
  '/control/boards': ['boards.', 'fboards.', 'gs.', 'c721.boards.'],
  '/control/content': ['control.content.', 'control.english.', 'control.import.', 'control.queue.', 'control.video.', 'fam.english.track.'],
  '/control/content/coverage': ['control.coverage.', 'fam.subject.'],
  '/control/content/future': ['control.future.', 'fam.class.'],
  '/control/content/careers': ['control.careers.', 'fam.career.'],
  '/control/content/hubs': ['fam.class.', 'fam.hub.', 'gs.', 'hubs.'],
  '/control/content/responses': ['control.content.', 'control.prepare.', 'control.queue.', 'fam.subject.'],
  '/control/content/reports': ['control.queue.block.', 'control.reports.', 'fam.subject.'],
  // The studio shows a chapter as the Family reader does, so it picks the reader's words too.
  '/control/content/studio': [
    'ai.', 'control.studio.', 'fam.ai.', 'fam.block.', 'fam.check.', 'fam.choose.', 'fam.class.', 'fam.ctest.', 'fam.dataSaver.', 'fam.err.', 'fam.followUp.',
    'fam.homework.', 'fam.label.', 'fam.report.', 'fam.model.', 'fam.offline.', 'fam.plan.', 'fam.reader.', 'fam.tutor.', 'fam.understand.', 'fam.video.',
    'fam.voice.', 'fam.voiceOut.', 'fam.chat.', 'fam.subject.', 'fam.tutors.chattingWith', 'fam.tutors.change', 'fam.board.', 'fam.cite.', 'fam.sim.', 'fam.mdl.', 'fam.quiz.',
    'fam.sketch.', 'fam.draw.', 'fam.photo.', 'fam.timeline.', 'fam.word.', 'fam.lab.', 'fam.elab.', 'fam.solve.', 'fam.media.', 'fam.focus.',
  ],
  '/control/family': ['control.family.', 'fam.subject.', 'aitutors.lang.'],
  '/control/family/people': ['control.apps.'],
  '/control/messaging-cost': ['cost.'],
  '/control/monitoring': ['monitoring.jobs.'],
  '/control/onboarding/applications/[applicationId]': ['onb.apps.'],
  '/control/onboarding/provision': ['control.provision.', 'control.invite.', 'msheet.', 'c692.', 'c721.board.'],
  '/control/leads': ['control.leads.'],
  '/control/schools/[schoolId]': [
    'billing.form.', 'billing.source.', 'boards.err.', 'boards.school.', 'branding.', 'fee.', 'gs.bands.', 'gs.board.', 'gs.comp.', 'gs.types.',
    'login.', 'moduleOff.', 'modules.', 'onb.consent.', 'onb.flags.', 'onb.invite.', 'onb.pilot.', 'onb.stage.', 'rails.', 'set.', 'viewAs.', 'control.invite.', 'control.school.students.',
    'login.', 'moduleOff.', 'modules.', 'onb.consent.', 'onb.flags.', 'onb.invite.', 'onb.pilot.', 'onb.stage.', 'rails.', 'set.', 'viewAs.', 'control.invite.', 'control.school.staff.',
    'login.', 'moduleOff.', 'modules.', 'onb.consent.', 'onb.flags.', 'onb.invite.', 'onb.pilot.', 'onb.stage.', 'rails.', 'set.', 'viewAs.', 'control.invite.', 'control.school.attendance.',
    'login.', 'moduleOff.', 'modules.', 'onb.consent.', 'onb.flags.', 'onb.invite.', 'onb.pilot.', 'onb.stage.', 'rails.', 'set.', 'viewAs.', 'control.invite.', 'control.school.fees.', 'pay.method.',
    'school.aiPages.', 'control.school.books.',
  ],
  '/control/system-settings': ['control.sys.', 'control.m6.sys.', 'control.m6.reason', 'control.m6.notSaved', 'control.m6.save', 'control.m6.cancel', 'c692.sys.'],
  '/control/templates': ['tpl.', 'control.m6.tpl.', 'control.m6.reason', 'control.m6.notSaved', 'control.m6.save', 'control.m6.cancel', 'control.m6.loadError', 'control.m6.retry'],
  '/control/users': ['sprof.', 'staff.reset.', 'staff.logins.'],
  '/control/whatsapp': ['wa.', 'control.m6.wa.', 'control.m6.col.', 'control.m6.testSchool', 'control.m6.reason', 'control.m6.notSaved', 'control.m6.cancel', 'control.m6.loadError', 'control.m6.retry', 'control.m6.noSchools'],
  // The school app's pages that show a component Control shares.
  '/app/career': ['career.'],
  '/app/exams/*': ['gs.'],
  '/app/learning-genome': ['gs.'],
  '/app/settings': ['branding.', 'c690.', 'fee.failed', 'rails.', 'set.off', 'set.on'],
  // The master sheet (C568), the same component as Control's.
  '/app/setup/master-sheet': ['msheet.'],
  // C564: the school's own "Create a login" reads the Control dialog's words (login.*) and its own (staff.logins.).
  '/app/staff': ['sprof.open', 'staff.reset.', 'staff.logins.', 'login.create', 'login.field.', 'login.newPassword', 'login.shared.', 'login.copy', 'login.copied', 'login.share.', 'login.bad', 'c691.staff.'],
  '/design-system/shell/control': ['billing.form.', 'billing.source.', 'moduleOff.', 'modules.', 'school.aiPages.'],
} as const satisfies Record<string, readonly string[]>;

export type PageRoute = keyof typeof PAGE_WORDS;

export const pageWords = (lang: Lang, route: PageRoute): Words => pickWords(lang, [], PAGE_WORDS[route]);
