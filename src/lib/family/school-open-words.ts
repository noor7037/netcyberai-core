import type { MessageKey } from '@/lib/i18n';
import { TIMETABLE_KEYS } from './marks-words';
import { SCHOOL_FEES_KEYS } from './school-fees-words';
import { SCHOOL_PTM_KEYS } from './school-ptm-keys';

// The words of the school's page without the parent PIN (C685, src/app/(family)/family/(app)/school), read on the server.
export const OPEN_SCHOOL_KEYS: MessageKey[] = [
  'fam.tab.home', 'fam.home.whoIsLearning', 'fam.school.title', 'fam.school.openNone', 'fam.school.openNotMatched', 'fam.school.openWaiting', 'fam.school.openRest', 'fam.school.openConnect',
  'c712.left.on', 'c712.left.noDate', 'fam.school.today', 'fam.school.present', 'fam.school.mark.present', 'fam.school.mark.absent', 'fam.school.mark.late', 'fam.school.mark.leave', 'fam.school.mark.none',
  'fam.school.pulse', 'fam.school.pulseNone', 'fam.school.pulseFor', 'fam.school.pulseUnderstood', 'fam.school.pulseNeedsHelp', 'fam.school.pulseAnswered',
  'fam.school.pulseHelpNote', 'fam.school.pulseReadOnly', 'fam.school.pulseClosed', 'fam.school.saveError',
  'fam.school.homework', 'fam.school.homeworkNone', 'fam.school.homeworkDue', 'fam.school.homeworkDone',
  'fam.school.notices', 'fam.school.noticesNone', 'fam.school.noticeSent', 'fam.school.events', 'fam.school.eventsNone', 'fam.school.eventCancelled',
  'fam.school.timetable', 'fam.school.timetableNone', 'fam.school.results', 'fam.school.resultsPin', 'fam.school.ptmCancelPin',
  'c689.tell.title', 'c689.tell.failed', 'c689.leave.open', 'c689.leave.from', 'c689.leave.to', 'c689.leave.why', 'c689.leave.why.sick', 'c689.leave.why.family', 'c689.leave.why.other',
  'c689.leave.send', 'c689.leave.done', 'c689.leave.told', 'c689.leave.takeBack', 'c689.leave.takenBack', 'c689.leave.already', 'c689.leave.badDays',
  'c689.say.openForm', 'c689.say.label', 'c689.say.send', 'c689.say.done', 'c689.say.open', 'c689.say.closed', 'c689.say.already', 'c689.say.tooMany', 'c689.event.yes', 'c689.event.no',
  ...TIMETABLE_KEYS,
  ...SCHOOL_PTM_KEYS,
  ...SCHOOL_FEES_KEYS,
];
