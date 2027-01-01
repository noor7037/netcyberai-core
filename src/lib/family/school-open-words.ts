import type { MessageKey } from '@/lib/i18n';
import { TIMETABLE_KEYS } from './marks-words';
import { SCHOOL_FEES_KEYS } from './school-fees-words';
import { SCHOOL_PTM_KEYS } from './school-ptm-keys';

// The words of the school's page without the parent PIN (C685, src/app/(family)/family/(app)/school), read on the server.
export const OPEN_SCHOOL_KEYS: MessageKey[] = [
  'fam.tab.home', 'fam.home.whoIsLearning', 'fam.school.title', 'fam.school.openNone', 'fam.school.openNotMatched', 'fam.school.openWaiting', 'fam.school.openRest', 'fam.school.openConnect',
  'fam.school.today', 'fam.school.present', 'fam.school.mark.present', 'fam.school.mark.absent', 'fam.school.mark.late', 'fam.school.mark.leave', 'fam.school.mark.none',
  'fam.school.pulse', 'fam.school.pulseNone', 'fam.school.pulseFor', 'fam.school.pulseUnderstood', 'fam.school.pulseNeedsHelp', 'fam.school.pulseAnswered',
  'fam.school.pulseHelpNote', 'fam.school.pulseReadOnly', 'fam.school.pulseClosed', 'fam.school.saveError',
  'fam.school.homework', 'fam.school.homeworkNone', 'fam.school.homeworkDue', 'fam.school.homeworkDone',
  'fam.school.notices', 'fam.school.noticesNone', 'fam.school.noticeSent', 'fam.school.events', 'fam.school.eventsNone', 'fam.school.eventCancelled',
  'fam.school.timetable', 'fam.school.timetableNone', 'fam.school.results', 'fam.school.resultsPin', 'fam.school.ptmCancelPin',
  ...TIMETABLE_KEYS,
  ...SCHOOL_PTM_KEYS,
  ...SCHOOL_FEES_KEYS,
];
