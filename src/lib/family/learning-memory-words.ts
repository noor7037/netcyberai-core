import type { MessageKey } from '@/lib/i18n';
import { SUBJECT_IDS } from '@/lib/contracts/subjects';

// The words the Parent Area's "What the tutor remembers" card needs (C655); a plain module so the server page can read
// the list.
export const LEARNING_MEMORY_KEYS: MessageKey[] = [
  'fam.memory.title',
  'fam.memory.lead',
  'fam.memory.list',
  'fam.memory.none',
  'fam.memory.delete',
  'fam.memory.deleteLabel',
  'fam.memory.confirm',
  'fam.memory.keep',
  ...SUBJECT_IDS.map((s) => `fam.subject.${s}` as MessageKey),
  'fam.err.network',
];
