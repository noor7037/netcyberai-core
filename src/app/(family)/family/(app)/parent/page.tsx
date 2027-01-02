import { familyClaims } from '@/lib/family/db';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChapterRequestPanel } from '@/components/family/ChapterRequestPanel';
import { ChildSyllabusEditor, StudyPrioritiesSection } from '@/components/family/parent/LazyLearning';
import { listRequests, readSourceModes } from '@/lib/family/chapter-requests';
import { FamIcon } from '@/components/family/FamIcon';
import { GateFrame } from '@/components/family/GateFrame';
import { FocusSection } from '@/components/family/FocusSection';
import { ParentArea, type ParentNeed } from '@/components/family/ParentArea';
import { PARENT_APP_KEYS } from '@/components/family/parent/keys';
import { ChildPhoneSection } from '@/components/family/ChildPhoneSection';
import { AutoPlaySection } from '@/components/family/AutoPlaySection';
import { AUTOPLAY_KEYS } from '@/lib/family/autoplay-words';
import { loadChildSettings } from '@/lib/family/child-settings';
import { HomePlanSection, type PlanSubject } from '@/components/family/HomePlanSection';
import { NotifySection } from '@/components/family/NotifySection';
import { vapidPublicKey } from '@/lib/family/web-push';
import { SchoolSection } from '@/components/family/SchoolSection';
import { SCHOOL_FEES_KEYS } from '@/lib/family/school-fees-words';
import { practiceWeeks } from '@/lib/family/practice-share';
import { activeLinks, linkedSchool, notifyOff, practiceGroupsFor, schoolOverview, studyBrainFor } from '@/lib/family/school';
import type { PriorityChild } from '@/components/family/StudyPrioritiesSection';
import { STUDY_PRIORITY_KEYS } from '@/lib/family/study-priority-words';
import { listPriorities } from '@/lib/family/study-priorities';
import { LearningMemorySection, type MemoryChild } from '@/components/family/LearningMemorySection';
import { listLearningMemory } from '@/lib/family/learning-memory';
import { LEARNING_MEMORY_KEYS } from '@/lib/family/learning-memory-words';
import { PinGate } from '@/components/family/PinGate';
import { LinkRow } from '@/components/family/ui/LinkRow';
import { TutorToday, type TutorTodayRow } from '@/components/family/TutorToday';
import { tutorDay } from '@/lib/family/tutor-meter';
import { UNCAPPED_LEFT } from '@/lib/ai/daily-cap';
import { classSubjects, readFamilyCatalog } from '@/lib/family/catalog';
import { listChildPhones } from '@/lib/family/child-phone';
import { homePlan, plusOpen } from '@/lib/family/home-plan';
import { subjectAccess } from '@/lib/family/modules';
import { CHILD_FORM_KEYS } from '@/lib/family/child-words';
import { SCHOOL_PTM_KEYS } from '@/lib/family/school-ptm-keys';
import { SCHOOL_CERTIFICATE_KEYS } from '@/lib/family/school-certificate-keys';
import { listSyllabi } from '@/lib/family/child-syllabus';
import { isPrePrimary, listFamilyBoards, syllabusBoardOf } from '@/lib/family/children';
import { SUBJECT_IDS } from '@/lib/family/subjects';
import type { Subject } from '@/lib/contracts/subjects';
import { calmCard, openSubjects, parentWeek } from '@/lib/family/learning';
import { readFamilySwitches, switchOn } from '@/lib/family/flags';
import { focusTimeLabel, parentFocus } from '@/lib/family/focus';
import { focusOnPlay } from '@/lib/family/focus-play';
import { parentHabit } from '@/lib/family/habit';
import { answeredPurposes, consentsToRenew } from '@/lib/family/consent';
import { familyPageRead, requireFamilyPage } from '@/lib/family/server';
import { indiaDate } from '@/lib/time/india';
import { familyStates } from '@/lib/family/states';
import { AssistantLogo } from '@/components/mcp/AssistantLogo';
import { ASSISTANTS } from '@/lib/mcp/assistant-names';
import { familyWords } from '@/lib/family/words';
import { t, type MessageKey } from '@/lib/i18n';

// The parent area (feature P2; docs/34 §9.1 rule 1; M1-2, C248): behind the parent PIN, always. What a parent reads
// from school every day is also at /family/school, without it (C685).
const GATE_KEYS: MessageKey[] = [
  'fam.app.name',
  'fam.pin.enterTitle', 'fam.pin.enterLead', 'fam.pin.enter', 'fam.pin.open', 'fam.pin.forgot', 'fam.pin.resetLead', 'fam.pin.resetSend', 'fam.pin.resetSent',
  'fam.pin.resetSave', 'fam.pin.new', 'fam.pin.again', 'fam.pin.mismatch', 'fam.signIn.code', 'fam.common.cancel', 'fam.err.pinWrong', 'fam.err.wait',
  'fam.err.format', 'fam.err.too_simple', 'fam.err.wrong', 'fam.err.locked', 'fam.err.expired', 'fam.err.none', 'fam.err.rate_limited',
  'fam.err.email_unavailable', 'fam.err.network', 'fam.err.no_pin', 'fam.err.not_signed_in',
];
const PLAN_KEYS: MessageKey[] = [
  'fam.homePlan.allNights',
  'fam.homePlan.title', 'fam.homePlan.lead', 'fam.homePlan.notes', 'fam.homePlan.notesHelp', 'fam.homePlan.subject', 'fam.homePlan.chosen', 'fam.homePlan.make',
  'fam.homePlan.noTopics', 'fam.homePlan.errTopics', 'fam.homePlan.errNote', 'fam.homePlan.night', 'fam.homePlan.done', 'fam.homePlan.tonight',
  'fam.homePlan.yourNotes', 'fam.homePlan.stop', 'fam.homePlan.stopNote', 'fam.homePlan.stopYes', 'fam.homePlan.ask', 'fam.homePlan.asked',
  'fam.homePlan.askNoConsent', 'fam.school.saveError', 'fam.common.cancel',
];
const PHONE_KEYS: MessageKey[] = [
  'fam.phone.title', 'fam.phone.lead', 'fam.phone.link', 'fam.phone.code', 'fam.phone.how', 'fam.phone.done', 'fam.phone.wrong', 'fam.phone.linked', 'fam.phone.lastSeen',
  'fam.phone.remove', 'fam.phone.tooMany', 'fam.school.saveError',
];
const NOTIFY_KEYS: MessageKey[] = [
  'fam.notify.title', 'fam.notify.lead', 'fam.notify.homework', 'fam.notify.notices', 'fam.notify.results', 'fam.notify.tonight', 'fam.notify.future_deadline', 'fam.notify.future_new', 'fam.notify.on', 'fam.notify.off', 'fam.school.saveError',
  'fam.push.title', 'fam.push.unsupported', 'fam.push.blocked', 'fam.push.isOn', 'fam.push.turnOn', 'fam.push.turnOff',
];
const AREA_KEYS: MessageKey[] = [
  'fam.notify.on', 'fam.notify.off',
  'fam.parent.title', 'fam.parent.back', 'fam.parent.children', 'fam.parent.edit', 'fam.parent.childSaved', 'fam.parent.remove', 'fam.parent.removeConfirm', 'fam.parent.removeYes',
  'fam.parent.answersShow', 'fam.parent.answersNone', 'fam.parent.answerRight', 'fam.parent.answerWrong', 'fam.parent.delete', 'fam.parent.deleteAll',
  'fam.parent.privacy', 'fam.parent.privacyIntro',
  'fam.parent.tab.learning', 'fam.parent.tab.account', 'fam.parent.view.settings', 'fam.notify.center.title', ...PARENT_APP_KEYS,
  'fam.parent.needs.title', 'fam.parent.needs.none', 'fam.parent.needs.open', 'fam.parent.needs.requestsDeclined', 'fam.parent.needs.requestsOpen', 'fam.parent.needs.renew', 'fam.parent.needs.consent', 'fam.parent.needs.meeting',
  'fam.parent.learningEmpty', 'fam.parent.goChildren',
  ...SCHOOL_PTM_KEYS,
  'fam.school.title', 'fam.school.lead', 'fam.school.code', 'fam.school.another', 'fam.school.codeHelp', 'fam.school.connect', 'fam.school.badCode', 'fam.school.tooMany', 'fam.school.connected', 'fam.school.noChildren', 'fam.school.today', 'c712.left.on', 'c712.left.noDate', 'fam.school.homework', 'fam.school.homeworkNone', 'fam.school.homeworkDue', 'fam.school.homeworkDone', 'fam.school.notices', 'fam.school.noticesNone', 'fam.school.noticeSent', 'fam.school.events', 'fam.school.eventsNone', 'fam.school.eventCancelled', 'fam.school.timetable', 'fam.school.timetableNone', 'fam.school.results', 'fam.school.resultsNone', 'fam.school.resultPublished', 'fam.school.resultOverall', 'fam.school.resultRemark', 'fam.school.resultNotComplete', 'fam.rc.title', 'fam.rc.get', 'fam.rc.getFor', 'fam.rc.notYet', 'fam.w21m4.pb', 'fam.w21m4.mi', 'fam.marks.open', 'fam.marks.openSubject', 'fam.schoolProgress.open', 'fam.marks.timetable', 'fam.marks.timetableNone', 'fam.marks.seat', 'fam.school.pulse', 'fam.school.pulseNone', 'fam.school.pulseFor', 'fam.school.pulseUnderstood', 'fam.school.pulseNeedsHelp', 'fam.school.pulseAnswered', 'fam.school.pulseHelpNote', 'fam.school.pulseReadOnly', 'fam.school.pulseClosed', 'fam.school.mark.present', 'fam.school.mark.absent', 'fam.school.mark.late', 'fam.school.mark.leave', 'fam.school.mark.none', 'fam.school.present', 'fam.school.due', 'fam.school.whichChild', 'fam.school.notLinked', 'fam.school.awaiting', 'fam.school.addChildFirst', 'fam.school.saveError', 'fam.school.saved', 'fam.school.save', 'fam.school.disconnect', 'fam.school.disconnectNote', 'fam.school.disconnectYes', 'fam.consent.more', 'fam.parent.withdrawNote',
  ...SCHOOL_CERTIFICATE_KEYS,
  'fam.school.title', 'fam.school.lead', 'fam.school.code', 'fam.school.another', 'fam.school.codeHelp', 'fam.school.connect', 'fam.school.badCode', 'fam.school.tooMany', 'fam.school.connected', 'fam.school.noChildren', 'fam.school.today', 'fam.school.homework', 'fam.school.homeworkNone', 'fam.school.homeworkDue', 'fam.school.homeworkDone', 'fam.school.notices', 'fam.school.noticesNone', 'fam.school.noticeSent', 'fam.school.events', 'fam.school.eventsNone', 'fam.school.eventCancelled', 'fam.school.timetable', 'fam.school.timetableNone', 'fam.school.results', 'fam.school.resultsNone', 'fam.school.resultPublished', 'fam.school.resultOverall', 'fam.school.resultRemark', 'fam.school.resultNotComplete', 'fam.rc.title', 'fam.rc.get', 'fam.rc.getFor', 'fam.rc.notYet', 'fam.marks.open', 'fam.marks.openSubject', 'fam.schoolProgress.open', 'fam.marks.timetable', 'fam.marks.timetableNone', 'fam.marks.seat', 'fam.school.pulse', 'fam.school.pulseNone', 'fam.school.pulseFor', 'fam.school.pulseUnderstood', 'fam.school.pulseNeedsHelp', 'fam.school.pulseAnswered', 'fam.school.pulseHelpNote', 'fam.school.pulseReadOnly', 'fam.school.pulseClosed', 'fam.school.mark.present', 'fam.school.mark.absent', 'fam.school.mark.late', 'fam.school.mark.leave', 'fam.school.mark.none', 'fam.school.present', 'fam.school.due', 'fam.school.whichChild', 'fam.school.notLinked', 'fam.school.awaiting', 'fam.school.addChildFirst', 'fam.school.saveError', 'fam.school.saved', 'fam.school.save', 'fam.school.disconnect', 'fam.school.disconnectNote', 'fam.school.disconnectYes', 'fam.consent.more', 'fam.parent.withdrawNote',
  'fam.consent.short.study_core', 'fam.consent.short.english_programme', 'fam.consent.short.photo_input', 'fam.consent.short.voice_practice', 'fam.consent.short.offers', 'fam.consent.short.school_link', 'fam.parent.needs.schoolLink', 'fam.consent.short.practice_share', 'fam.consent.purpose.practice_share', 'fam.parent.needs.practiceShare', 'fam.parent.needs.practiceDays', 'fam.parent.needs.practiceDay', 'fam.parent.needs.practiceNone', 'fam.parent.needs.checked', 'fam.parent.needs.yes', 'fam.parent.needs.notNow',
  'fam.parent.language', 'fam.parent.signOutTitle', 'fam.parent.signOut', 'fam.parent.signOutAll', 'fam.parent.deleteAccount', 'fam.parent.deleteAccountLead',
  'fam.parent.deleteAccountWord', 'fam.parent.deleteAccountYes', 'fam.consent.purpose.study_core', 'fam.class.label', 'fam.class.nursery', 'fam.class.lkg', 'fam.class.ukg', 'fam.common.cancel', 'fam.lang.label',
  ...SUBJECT_IDS.map((id) => `fam.subject.${id}` as MessageKey), 'fam.parent.ov.title', 'fam.parent.ov.from', 'fam.parent.ov.attendance', 'fam.parent.ov.attendanceNone', 'fam.parent.ov.fees', 'fam.parent.ov.feesNone', 'fam.parent.ov.results', 'fam.parent.ov.resultsNone', 'fam.parent.ov.homework', 'fam.parent.ov.homeworkNone',
  'fam.err.confirm', 'fam.err.bad_request', 'fam.parent.freeSubject', 'fam.parent.freeSubjectTooSoon',
  'fam.calm.title', 'fam.calm.nothingYet', 'fam.calm.week', 'fam.calm.mastered', 'fam.calm.recent', 'fam.profile.title',
  'fam.consent.purpose.english_programme', 'fam.english.parent.section', 'fam.english.parent.open', 'fam.tech.parent.section', 'fam.consent.purpose.photo_input', 'fam.consent.changed.photo_input', 'fam.consent.purpose.voice_practice', 'fam.consent.purpose.offers',
  // m2-3: the habit section.
  'fam.habit.parent.title', 'fam.habit.parent.goal', 'fam.habit.parent.goalHelp', 'fam.habit.parent.goalOption', 'fam.habit.parent.jarTitle', 'fam.habit.parent.jarNone',
  'fam.habit.parent.reward', 'fam.habit.parent.target', 'fam.habit.parent.jarSet', 'fam.habit.parent.jarProgress', 'fam.habit.parent.jarFullNote', 'fam.habit.parent.given',
  'fam.habit.parent.jarRemove', 'fam.habit.parent.noMoney', 'fam.habit.parent.summaryTitle', 'fam.habit.parent.sumDays', 'fam.habit.parent.sumMastered',
  'fam.habit.parent.sumMasteredNone', 'fam.habit.parent.sumSupport', 'fam.habit.parent.sumSupportNone', 'fam.habit.parent.talkTitle', 'fam.habit.parent.talk.0',
  'fam.habit.parent.talk.1', 'fam.habit.parent.talk.2', 'fam.habit.parent.talk.3', 'fam.habit.parent.talkNone', 'fam.err.goal_bad', 'fam.err.reward_bad',
  'fam.err.target_bad', 'fam.err.jar_exists', 'fam.err.jar_not_full', 'fam.err.jar_full', 'fam.err.not_found', 'fam.err.consent_required',
];

// M2b-1 (C305): the Focus Lock's phones and notices (src/components/family/FocusSection.tsx).
const FOCUS_KEYS: MessageKey[] = [
  'fam.focus.title', 'fam.focus.lead', 'fam.focus.none', 'fam.focus.phoneFor', 'fam.focus.phoneForNone', 'fam.focus.lastReport', 'fam.focus.noReport',
  'fam.focus.state.on', 'fam.focus.state.off', 'fam.focus.state.permissions', 'fam.focus.notices', 'fam.focus.notice.stopped', 'fam.focus.notice.permissions',
  'fam.focus.notice.clock', 'fam.focus.seen', 'fam.focus.remove', 'fam.focus.removeConfirm', 'fam.focus.removeYes', 'fam.common.cancel', 'fam.err.network',
  'fam.focus.app.browser', 'fam.focus.app.title', 'fam.focus.app.what', 'fam.focus.app.install', 'fam.focus.app.key', 'fam.focus.app.failed', 'fam.focus.app.connectLead',
  'fam.focus.app.soon', 'fam.focus.app.who', 'fam.focus.app.done', 'fam.focus.app.connecting', 'fam.focus.app.connect', 'fam.err.off', 'fam.err.unknown_device',
  'fam.err.not_found', 'fam.err.bad_request', 'fam.err.parent_pin_required',
];

// C230-AB: a parent's own syllabus for a child (src/components/family/ChildSyllabusEditor.tsx).
const SYLLABUS_KEYS: MessageKey[] = [
  'fam.syllabus.title', 'fam.syllabus.lead', 'fam.syllabus.child', 'fam.syllabus.subject', 'fam.syllabus.none', 'fam.syllabus.add', 'fam.syllabus.replace',
  'fam.syllabus.fromPhotos', 'fam.syllabus.fromPdf', 'fam.syllabus.err.not_a_pdf', 'fam.syllabus.err.no_text', 'fam.syllabus.err.encrypted', 'fam.syllabus.err.too_long', 'fam.syllabus.typeIt', 'fam.syllabus.privacy', 'fam.syllabus.reading', 'fam.syllabus.saving', 'fam.syllabus.draftWaiting',
  'fam.syllabus.check', 'fam.syllabus.discard', 'fam.syllabus.draftNote', 'fam.syllabus.chapter', 'fam.syllabus.topic', 'fam.syllabus.topicOf',
  'fam.syllabus.addChapter', 'fam.syllabus.addTopic', 'fam.syllabus.moveUp', 'fam.syllabus.moveDown', 'fam.syllabus.removeItem', 'fam.syllabus.morePhotos',
  'fam.syllabus.fillAll', 'fam.syllabus.save', 'fam.syllabus.savedNote', 'fam.syllabus.count', 'fam.syllabus.edit', 'fam.syllabus.delete',
  'fam.syllabus.deleteConfirm', 'fam.syllabus.deleteYes', 'fam.syllabus.consent', 'fam.syllabus.err.not_a_photo', 'fam.syllabus.err.too_big',
  'fam.syllabus.err.personal_info', 'fam.syllabus.err.unreadable', 'fam.syllabus.err.nothing_found', 'fam.syllabus.err.too_many_photos',
  'fam.syllabus.err.too_many', 'fam.syllabus.err.title_bad', 'fam.syllabus.err.empty', 'fam.syllabus.err.subject_bad', 'fam.syllabus.err.not_for_class',
  'fam.syllabus.err.ai_not_switched_on', 'fam.syllabus.err.ai_cap_reached', 'fam.syllabus.err.ai_failed', 'fam.err.network', 'fam.err.parent_pin_required',
  'fam.err.not_found', 'fam.err.consent_required', 'fam.err.bad_request',
];

// S3 (C376): asking for a chapter and choosing the source (src/components/family/ChapterRequestPanel.tsx).
const REQUEST_KEYS: MessageKey[] = [
  'fam.request.title', 'fam.request.lead', 'fam.request.child', 'fam.request.subject', 'fam.request.chapterName', 'fam.request.pdf', 'fam.request.privacy',
  'fam.request.send', 'fam.request.sent', 'fam.request.yours', 'fam.request.none', 'fam.request.declined', 'fam.request.withdraw', 'fam.request.sourceTitle',
  'fam.request.sourceLead', 'fam.request.source.all', 'fam.request.source.catalog', 'fam.request.source.school', 'fam.request.source.parent',
  'fam.request.err.duplicate', 'fam.request.err.too_many', 'fam.request.err.not_a_pdf', 'fam.request.err.too_big', 'fam.request.err.encrypted', 'fam.request.err.too_long',
  'fam.request.err.personal_info', 'fam.request.err.storage_unavailable', 'fam.request.err.not_ready', 'fam.request.err.bad_request',
  'fam.status.received', 'fam.status.digitizing', 'fam.status.published', 'fam.err.network', 'fam.err.parent_pin_required', 'fam.err.not_found', 'fam.err.consent_required',
];

// One child after the other: each read holds a savepoint on the family's single connection.
async function modesOf(db: Parameters<typeof readSourceModes>[0], accountId: string, children: { childId: string }[]) {
  const out: Record<string, Awaited<ReturnType<typeof readSourceModes>>> = {};
  for (const c of children) out[c.childId] = await readSourceModes(db, accountId, c.childId);
  return out;
}

export default async function FamilyParentPage() {
  const page = await requireFamilyPage();
  if (!page) redirect('/family/sign-in');
  const lang = page.parentLang;
  // A child's own phone (C342): the parent area is on the parent's phone.
  if (page.session.device) {
    return (
      <div lang={lang} data-parent-on-parent-phone>
        <GateFrame app={t(lang, 'fam.app.name')} title={t(lang, 'fam.parent.title')}>
          <p className="text-base text-slate">{t(lang, 'fam.phone.parentHere')}</p>
        </GateFrame>
      </div>
    );
  }
  if (!page.parentMode) {
    const school = (await familyPageRead(page, (db) => activeLinks(db, page.session.accountId))).length > 0;
    return (
      <div lang={lang}>
        <PinGate
          w={familyWords(lang, GATE_KEYS)}
          school={
            school && (
              <LinkRow href="/family/school" icon="sheet" data-pin-school="">
                {t(lang, 'fam.pin.schoolOpen')}
              </LinkRow>
            )
          }
        />
      </div>
    );
  }
  const calm = await familyPageRead(page, async (db) => Promise.all(page.children.map((c) => calmCard(db, page.session.accountId, c.childId, indiaDate(), lang))));
  // Each child's week (C506): answers checked per day, per subject, and the latest topics. Counts only.
  const weeks = await familyPageRead(page, (db) => Promise.all(page.children.map((c) => parentWeek(db, page.session.accountId, c.childId, indiaDate(), lang))));
  // Each child's class subjects (C264), for the free-subject choice; a subject open to every child (C298) is open
  // already, so it is not offered.
  const subjects = await familyPageRead(page, async (db) => {
    const openToAll = await openSubjects(db);
    return (await Promise.all(page.children.map((c) => classSubjects(db, { board: syllabusBoardOf(c), classLevel: c.classLevel, stream: c.stream })))).map((list) => list.filter((s) => !openToAll.includes(s)));
  });
  // The English course (C274): its consent and reports show when Control has the course switched on.
  const switches = await familyPageRead(page, (db) => readFamilySwitches(db, page.session.accountId));
  const english = switches && switchOn(switches, 'english_programme') ? { granted: page.consents.english_programme } : null;
  // Photo questions (M2-6, C280): asked when the homework helper or the tutor (whose Attach file needs it, S2) is on; a
  // yes already given stays withdrawable. A yes on the older notice is asked again, and the row says why (C230-AP).
  const renew = (await familyPageRead(page, (db) => consentsToRenew(db, page.session.accountId))).includes('photo_input');
  const photo = switches && (switchOn(switches, 'homework') || switchOn(switches, 'understand') || page.consents.photo_input || renew) ? { granted: page.consents.photo_input, renew } : null;
  // Voice input (M2-7, C281): its consent shows when Control has voice input switched on; a yes already given stays
  // withdrawable even when the module is off.
  const voice = switches && (switchOn(switches, 'voice_input') || page.consents.voice_practice) ? { granted: page.consents.voice_practice } : null;
  // The habit section (M2-3, C277) when Control has the habit module switched on.
  const habit = switches && switchOn(switches, 'habit') ? await familyPageRead(page, (db) => Promise.all(page.children.map((c) => parentHabit(db, page.session.accountId, c.childId, indiaDate(), lang)))) : null;
  // Your school (C230-AA): each active link read as the guardian; a link the school has closed meanwhile is not shown.
  const links = await familyPageRead(page, (db) => activeLinks(db, page.session.accountId));
  const answered = links.length > 0 ? await familyPageRead(page, (db) => answeredPurposes(db, page.session.accountId)) : null;
  const schoolAnswered = answered?.has('school_link') ?? false;
  // Children's own phones (M2b-2, C342).
  const phones = await familyPageRead(page, (db) => listChildPhones(db, page.session.accountId));
  const phoneLinking = !!switches && switchOn(switches, 'focus_lock');
  // What the app tells the parent about (M3-8a, C338), once a school is connected or the home plan is open to them.
  const off = await familyPageRead(page, (db) => notifyOff(db, page.session.accountId));
  const claims = familyClaims(page.session);
  // C669: the school's running one-month practice groups of these children, and this week's days.
  const practiceGroups = page.consents.study_core && links.length > 0 ? await practiceGroupsFor(claims, links) : [];
  const practice = page.consents.practice_share && practiceGroups.length > 0 ? await familyPageRead(page, (db) => practiceWeeks(db, page.session.accountId, practiceGroups, indiaDate())) : [];
  const schools = (await Promise.all(links.map(async (l) => ({ l, school: await linkedSchool(claims, l.linkId, l.children.map((c) => c.studentId)) })))).flatMap(({ l, school }) => (school ? [{ linkId: l.linkId, schoolId: l.schoolId, school, pairs: l.children }] : []));
  // The home plan after a parent-teacher meeting (M3-7, C337; Plus): with the module on and Control's Family Plus open
  // for the pilot. Each child's open plan; with none, the catalog of each subject the child can open, to choose from.
  const plans = await familyPageRead(page, async (db) => {
    if (!switches || !switchOn(switches, 'home_plan') || !(await plusOpen(db, page.session.accountId))) return null;
    const openToAll = await openSubjects(db);
    return Promise.all(
      page.children
        .filter((c) => !isPrePrimary(c.classLevel))
        .map(async (c) => {
          const plan = await homePlan(db, page.session.accountId, c, indiaDate(), lang);
          const subjects: PlanSubject[] = [];
          if (!plan) {
            for (const s of await classSubjects(db, { board: syllabusBoardOf(c), classLevel: c.classLevel, stream: c.stream })) {
              if (!subjectAccess(c, s as Subject, openToAll).open) continue;
              const cat = await readFamilyCatalog(db, { board: syllabusBoardOf(c), classLevel: c.classLevel, subject: s, lang });
              if (cat) subjects.push({ subject: s, name: familyWords(lang, [`fam.subject.${s}` as MessageKey])[`fam.subject.${s}`], chapters: cat.chapters.map((ch) => ({ title: ch.title, topics: ch.topics })) });
            }
          }
          return { childId: c.childId, firstName: c.firstName, plan, linked: links.some((l) => l.children.some((k) => k.childId === c.childId)), subjects };
        })
    );
  });
  // C230-AB: each child's class subjects (all of them: an own syllabus can be given for any), and the syllabi saved or
  // waiting to be checked. Nursery, LKG and UKG have no subjects yet, so they are not offered.
  const own = await familyPageRead(page, async (db) => ({
    childList: await Promise.all(
      page.children.filter((c) => !isPrePrimary(c.classLevel)).map(async (c) => ({ childId: c.childId, firstName: c.firstName, subjects: await classSubjects(db, { board: syllabusBoardOf(c), classLevel: c.classLevel, stream: c.stream }) }))
    ),
    syllabi: await listSyllabi(db, page.session.accountId),
    // S3 (C376): the chapters the parent asked for, and the source each child's subject reads.
    requests: await listRequests(db, page.session.accountId),
    modes: await modesOf(db, page.session.accountId, page.children),
  }));
  // The Focus Lock (M2b-1, C305): shown when Control has it switched on for this family, or a phone is still set up.
  const focusRead = await familyPageRead(page, (db) => parentFocus(db, page.session.accountId));
  const focusPlay = await familyPageRead(page, (db) => focusOnPlay(db));
  const focus =
    (switches && switchOn(switches, 'focus_lock')) || focusRead.devices.length > 0
      ? {
          devices: focusRead.devices.map((d) => ({ deviceId: d.deviceId, names: d.childNames, lastReport: d.lastReportAt ? focusTimeLabel(d.lastReportAt, lang) : null, lockOn: d.lockOn, permissionsOk: d.permissionsOk })),
          notices: focusRead.notices.map((n) => ({ noticeId: n.noticeId, deviceId: n.deviceId, kind: n.kind, time: focusTimeLabel(n.at, lang) })),
        }
      : null;
  // w16-b4 start
  // Today's use of the tutor against the plan, per child (counts only); while testing mode lifts every cap, the counts alone.
  const tutorToday: TutorTodayRow[] = (
    await familyPageRead(page, (db) => Promise.all(page.children.filter((c) => !isPrePrimary(c.classLevel)).map(async (c) => ({ c, day: await tutorDay(db, page.session.accountId, c.childId, indiaDate()) }))))
  )
    .map(({ c, day }) => ({
      uncapped: day.limits.textTurns >= UNCAPPED_LEFT,
      childId: c.childId,
      firstName: c.firstName,
      text: day.used.textTurns,
      textMax: day.limits.textTurns,
      voice: day.voiceMinutesUsed,
      voiceMax: day.limits.voiceMinutes,
      photo: day.used.photoDoubts,
      photoMax: day.limits.photoDoubts,
      multiplier: day.limits.plus ? day.limits.multiplier : 1,
    }));
  // w16-b4 end
  // v21: each child's "read answers aloud by themselves" (the parent's switch, on by default). One child after the other.
  const autoPlay = await familyPageRead(page, async (db) => {
    const out: { childId: string; firstName: string; autoPlay: boolean }[] = [];
    for (const c of page.children) out.push({ childId: c.childId, firstName: c.firstName, autoPlay: (await loadChildSettings(db, page.session.accountId, c.childId)).autoPlay });
    return out;
  });
  // Slice 3 (docs/48): each child's study priorities and the school's part of the Daily Brain (counts and subject names).
  const priorityKids: PriorityChild[] = [];
  if (page.consents.study_core) {
    const own = await familyPageRead(page, async (db) => {
      const out: { c: (typeof page.children)[number]; subjects: Subject[]; priorities: Awaited<ReturnType<typeof listPriorities>> }[] = [];
      for (const c of page.children.filter((k) => !isPrePrimary(k.classLevel))) {
        out.push({ c, subjects: (await classSubjects(db, { board: syllabusBoardOf(c), classLevel: c.classLevel, stream: c.stream })) as Subject[], priorities: await listPriorities(db, page.session.accountId, c.childId) });
      }
      return out;
    });
    for (const k of own) {
      const day = await studyBrainFor(claims, links, k.c.childId).catch(() => null);
      priorityKids.push({
        childId: k.c.childId,
        firstName: k.c.firstName,
        subjects: k.subjects,
        priorities: k.priorities,
        school: day ? { missed: day.missed.length, weak: [...new Set(day.needsWork.map((n) => n.subject))].slice(0, 4) } : null,
      });
    }
  }
  // C655: what the tutor remembers of each child, subject by subject.
  const memoryKids: MemoryChild[] = page.consents.study_core
    ? await familyPageRead(page, async (db) => {
        const out: MemoryChild[] = [];
        for (const c of page.children.filter((k) => !isPrePrimary(k.classLevel))) out.push({ childId: c.childId, firstName: c.firstName, notes: await listLearningMemory(db, page.session.accountId, c.childId) });
        return out;
      })
    : [];
  // What needs the parent now (W6-F): one line and one action each.
  const needs: ParentNeed[] = [];
  const declined = own.requests.filter((r) => r.status === 'declined').length;
  const preparing = own.requests.filter((r) => r.status === 'received' || r.status === 'digitizing').length;
  if (!page.consents.study_core) needs.push({ kind: 'consent' });
  if (renew) needs.push({ kind: 'renew' });
  // C617: a linked family is asked once, Yes / Not now, before the tutor uses school days and marks.
  if (page.consents.study_core && links.length > 0 && !schoolAnswered) needs.push({ kind: 'school_link' });
  // C669: asked once while such a group runs; after the yes, one tap a week until it is checked.
  const inGroup = (g: { childId: string; subject: string }) => ({ name: page.children.find((c) => c.childId === g.childId)?.firstName ?? '', subject: t(lang, `fam.subject.${g.subject}` as MessageKey) });
  if (practiceGroups.length > 0 && !answered?.has('practice_share')) {
    // One yes covers every child in such a group, so the question names them all.
    const all = practiceGroups.map(inGroup);
    needs.push({ kind: 'practice_share', name: [...new Set(all.map((g) => g.name))].join(', '), subject: [...new Set(all.map((g) => g.subject))].join(', ') });
  }
  for (const p of practice) if (!p.checked) needs.push({ kind: 'practice_week', n: p.days, childId: p.childId, groupId: p.groupId, ...inGroup(p) });
  if (declined > 0) needs.push({ kind: 'requests_declined', n: declined });
  if (preparing > 0) needs.push({ kind: 'requests_open', n: preparing });
  for (const c of plans ?? []) if (c.linked && c.plan && !c.plan.followupAsked) needs.push({ kind: 'meeting', name: c.firstName });
  return (
    <div lang={lang} className="flex min-h-screen flex-col">
      <ParentArea
        english={english}
        tech={!!switches && switchOn(switches, 'tech_lab')}
        photo={photo}
        voice={voice}
        offers={{ granted: page.consents.offers }}
        schoolLink={links.length > 0 ? { granted: page.consents.school_link } : null}
        practiceShare={practiceGroups.length > 0 || page.consents.practice_share ? { granted: page.consents.practice_share } : null}
        habit={habit}
        calm={calm}
        weeks={weeks}
        w={familyWords(lang, [...AREA_KEYS, ...CHILD_FORM_KEYS])}
        lang={lang}
        children={page.children.map((c, i) => ({ subjects: subjects[i], childId: c.childId, firstName: c.firstName, classLevel: c.classLevel, board: c.board, language: c.language, style: c.style, stateCode: c.stateCode, stream: c.stream ?? undefined, freeSubject: c.freeSubject }))}
        states={familyStates(lang)}
        boards={await familyPageRead(page, (db) => listFamilyBoards(db, lang))}
        studyCore={page.consents.study_core}
        needs={needs}
        schoolNumbers={schoolOverview(schools, indiaDate())}
        slots={{
          // 2026-12-16 redesign: the assistant and the Learning Vault on Home, side by side on a wide screen.
          tools: (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* docs/51 (C635): the parent's own assistant, read only, one child per connection, on its own page. */}
              <Link href="/family/parent/assistants" data-assistants-link className="fam-card fam-press flex flex-col gap-3 bg-white p-4">
                <span className="flex items-center gap-2" aria-hidden="true">
                  {ASSISTANTS.map((a) => (
                    <span key={a.id} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-slate/10">
                      <AssistantLogo id={a.id} className="h-5 w-5" />
                    </span>
                  ))}
                </span>
                <span className="flex items-center gap-3">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-base font-bold text-slate">{t(lang, 'fam.mcp.title')}</span>
                    <span className="text-sm text-slate">
                      {ASSISTANTS.filter((a) => a.status === 'open').map((a, i) => (
                        <span key={a.id}>
                          {i > 0 && ', '}
                          <span data-host>{a.name}</span>
                        </span>
                      ))}
                    </span>
                  </span>
                  <FamIcon name="next" className="h-5 w-5 shrink-0 text-slate" />
                </span>
              </Link>
              {/* S2 (C375): the Learning Vault, each child's questions to the tutor and their files, with a clear. */}
              {page.children.length > 0 && (
                <Link href="/family/parent/vault" data-vault-link className="fam-card fam-press flex flex-col gap-3 bg-white p-4">
                  <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-lesson-butter text-lesson-butter-deep">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="5" width="18" height="15" rx="2" />
                      <path d="M3 10h18M10 14h4" />
                    </svg>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-base font-bold text-slate">{t(lang, 'fam.vault.open')}</span>
                      <span className="text-sm text-slate">{t(lang, 'fam.vault.openLead')}</span>
                    </span>
                    <FamIcon name="next" className="h-5 w-5 shrink-0 text-slate" />
                  </span>
                </Link>
              )}
            </div>
          ),
          week: <TutorToday rows={tutorToday} lang={lang} />,
          childSettings: (
            <>
              <StudyPrioritiesSection w={familyWords(lang, STUDY_PRIORITY_KEYS)} children={priorityKids} />
              <LearningMemorySection w={familyWords(lang, LEARNING_MEMORY_KEYS)} children={memoryKids} />
            </>
          ),
          // The phones row shows only when there is something in it.
          children:
            (page.children.length > 0 && (phoneLinking || phones.length > 0)) || focus ? (
            <>
            {/* Behind the Focus Lock's switch (C230-AF): with it off, only phones already linked are listed, to remove. */}
            {page.children.length > 0 && (phoneLinking || phones.length > 0) && (
              <ChildPhoneSection w={familyWords(lang, PHONE_KEYS)} lang={lang} children={page.children.map((c) => ({ childId: c.childId, firstName: c.firstName }))} phones={phones} canLink={phoneLinking} />
            )}
            {focus && (
              <FocusSection
                w={familyWords(lang, FOCUS_KEYS)}
                devices={focus.devices}
                notices={focus.notices}
                kids={page.children.map((c) => ({ childId: c.childId, firstName: c.firstName }))}
                canSetUp={phoneLinking}
                onPlay={focusPlay === true}
                lang={lang}
              />
            )}
            </>
            ) : null,
          school: (
            <>
            <SchoolSection w={familyWords(lang, [...AREA_KEYS, ...CHILD_FORM_KEYS, ...SCHOOL_FEES_KEYS])} lang={lang} links={schools} children={page.children.map((c) => ({ childId: c.childId, firstName: c.firstName }))} />
            {plans && plans.length > 0 && <HomePlanSection w={familyWords(lang, PLAN_KEYS)} lang={lang} children={plans} />}
            </>
          ),
          notify: schools.length > 0 || (plans && plans.length > 0) ? <NotifySection w={familyWords(lang, NOTIFY_KEYS)} off={off} publicKey={vapidPublicKey()} /> : null,
          // One row each on Me (2026-12-16): reading answers aloud, asking for a chapter, and the child's own syllabus.
          learning: [
            ...(page.children.length > 0 ? [{ id: 'autoplay', title: t(lang, 'fam.parent.autoPlay.title'), icon: 'chat' as const, body: <AutoPlaySection w={familyWords(lang, AUTOPLAY_KEYS)} children={autoPlay} /> }] : []),
            ...(own.childList.length > 0 && page.consents.study_core
              ? [{ id: 'requests', title: t(lang, 'fam.request.title'), icon: 'book' as const, body: <ChapterRequestPanel w={familyWords(lang, [...REQUEST_KEYS, ...SUBJECT_IDS.map((id) => `fam.subject.${id}` as MessageKey)])} childList={own.childList} requests={own.requests} modes={own.modes} /> }]
              : []),
            ...(own.childList.length > 0
              ? [{ id: 'syllabus', title: t(lang, 'fam.syllabus.title'), icon: 'check' as const, body: <ChildSyllabusEditor w={familyWords(lang, [...SYLLABUS_KEYS, ...SUBJECT_IDS.map((id) => `fam.subject.${id}` as MessageKey), 'fam.common.cancel'])} childList={own.childList} syllabi={own.syllabi} studyCore={page.consents.study_core} /> }]
              : []),
          ],
        }}
      />
    </div>
  );
}
