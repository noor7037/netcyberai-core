import type { MessageKey } from '@/lib/i18n';
import { SUBJECT_IDS } from '@/lib/contracts/subjects';
import { STUDY_SKILLS } from './study-priorities';

// The words the Parent Area's study priorities and school progress need (Slice 3, docs/48); a plain module so the server
// page can read the list.
export const STUDY_PRIORITY_KEYS: MessageKey[] = [
  'fam.prio.title',
  'fam.prio.lead',
  'fam.prio.school',
  'fam.prio.missed',
  'fam.prio.weak',
  'fam.prio.noSchool',
  'fam.prio.list',
  'fam.prio.none',
  'fam.prio.subject',
  'fam.prio.skill',
  'fam.prio.add',
  'fam.prio.remove',
  'fam.prio.added',
  'fam.prio.removed',
  'fam.prio.limit',
  'fam.prio.err.already',
  'fam.prio.err.too_many',
  'fam.err.network',
  'fam.err.not_found',
  'fam.err.bad_request',
  'fam.err.parent_pin_required',
  ...STUDY_SKILLS.map((s) => `fam.prio.skill.${s}` as MessageKey),
  ...SUBJECT_IDS.map((s) => `fam.subject.${s}` as MessageKey),
];
