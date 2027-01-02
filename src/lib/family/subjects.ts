// The subjects a child can study (Wave A step 2a, C264). M1 had two, fixed in code; a child of any class now studies
// the subjects of their class: those the catalog released to everyone holds for the child's syllabus board and class,
// and, until the catalog has them, the school subjects every board teaches at that stage, so a typed question can be
// asked in them. A subject is one of the known ids below: each has its name in both message files
// (`fam.subject.<id>`). Safe for the phone: no database or message file is imported here.

export { SUBJECT_IDS, isSubject, type Subject } from '@/lib/contracts/subjects';
import { SUBJECT_IDS, type Subject } from '@/lib/contracts/subjects';

// The school subjects of each stage (NCF 2023's stages), in the order the Study page shows them. A board that divides a
// stage's subjects differently says so here (C272): ICSE (CISCE) teaches Classes 9 and 10 as Physics, Chemistry and
// Biology, and History and Civics with Geography, not as Science and Social Science.
// Classes 11 and 12 can be narrowed to a stream (S4, C377): the subjects of Science, Commerce or Humanities, with the
// languages every stream keeps. No stream chosen (or a class below 11) keeps the whole stage, as before.
export const STREAMS = ['science', 'commerce', 'humanities'] as const;
export type Stream = (typeof STREAMS)[number];
export const isStream = (v: unknown): v is Stream => (STREAMS as readonly unknown[]).includes(v);
export const STREAM_FROM_CLASS = 11;
const STREAM_SUBJECTS: Record<Stream, readonly Subject[]> = {
  science: ['mathematics', 'physics', 'chemistry', 'biology', 'biotechnology', 'computer_science', 'informatics_practices', 'english', 'hindi', 'sanskrit', 'physical_education'],
  commerce: ['mathematics', 'accountancy', 'business_studies', 'economics', 'computer_science', 'informatics_practices', 'english', 'hindi', 'sanskrit', 'physical_education'],
  humanities: ['history', 'geography', 'political_science', 'economics', 'psychology', 'sociology', 'home_science', 'fine_arts', 'informatics_practices', 'english', 'hindi', 'sanskrit', 'physical_education'],
};
// Every subject taught in Classes 11 and 12, in the order the Study page shows them.
const SENIOR_SUBJECTS: readonly Subject[] = [
  'mathematics', 'physics', 'chemistry', 'biology', 'biotechnology', 'accountancy', 'business_studies', 'economics', 'history', 'geography', 'political_science',
  'psychology', 'sociology', 'home_science', 'fine_arts', 'computer_science', 'informatics_practices', 'english', 'hindi', 'sanskrit', 'physical_education',
];

// ISC (CISCE) lists only the subjects its catalog file holds; its other subjects appear when the catalog has them.
const ISC_SUBJECTS: readonly Subject[] = ['mathematics', 'physics', 'chemistry', 'biology', 'accountancy', 'business_studies', 'economics', 'history', 'geography', 'political_science', 'english', 'hindi'];

// C720: a state's own board (`ST-<state>`, children.ts syllabusBoardOf) teaches the state's languages as school subjects,
// after English. Only the languages most of its schools teach; a family adds any other subject with its chapters
// (Parent, "Your child's own syllabus"). Tamil Nadu's board teaches Tamil and English, so Hindi has no tab there.
const STATE_LANGUAGES: Record<string, readonly Subject[]> = {
  AP: ['telugu'], AS: ['assamese'], CH: ['punjabi'], GA: ['konkani', 'marathi'], GJ: ['gujarati'], JK: ['urdu'], KA: ['kannada'], KL: ['malayalam'], LD: ['malayalam'],
  MH: ['marathi'], ML: ['khasi', 'garo'], MN: ['manipuri'], MZ: ['mizo'], OR: ['odia'], PB: ['punjabi'], PY: ['tamil'], SK: ['nepali'], TG: ['telugu'], TN: ['tamil'], TR: ['bengali'], WB: ['bengali'],
};
const NO_HINDI = new Set(['TN', 'PY']);
const stateOf = (board?: string): string | null => (board?.startsWith('ST-') ? board.slice(3) : null);
const notTaught = (board?: string): readonly Subject[] => (NO_HINDI.has(stateOf(board) ?? '') ? ['hindi', 'hindi_b'] : []);

export function stageSubjects(classLevel: number, board?: string, stream?: Stream | null): Subject[] {
  const list = stageList(classLevel, board, stream);
  const own = STATE_LANGUAGES[stateOf(board) ?? ''];
  if (!own || list.length === 0) return list;
  const at = list.indexOf('english') + 1;
  return [...list.slice(0, at), ...own, ...list.slice(at)].filter((x) => !notTaught(board).includes(x));
}

function stageList(classLevel: number, board?: string, stream?: Stream | null): Subject[] {
  if (classLevel <= 0) return [];
  if (classLevel <= 2) return ['mathematics', 'english', 'hindi'];
  if (classLevel <= 5) return ['mathematics', 'evs', 'english', 'hindi'];
  if (classLevel >= 9 && classLevel <= 10 && board === 'CISCE') return ['mathematics', 'physics', 'chemistry', 'biology', 'history', 'geography', 'english', 'hindi'];
  if (classLevel <= 10) return ['mathematics', 'science', 'social_science', 'english', 'hindi'];
  return (board === 'CISCE' ? ISC_SUBJECTS : SENIOR_SUBJECTS).filter((x) => !stream || STREAM_SUBJECTS[stream].includes(x));
}

// The stage's subjects first, then any other known subject the catalog holds for the class.
export function subjectsOfClass(classLevel: number, catalogSubjects: readonly string[], board?: string, stream?: Stream | null): Subject[] {
  const stage = stageSubjects(classLevel, board, stream);
  if (classLevel <= 0) return [];
  // Another stream's subjects are not added back from the catalog; any other subject it holds is.
  const whole = stageSubjects(classLevel, board);
  const extra = SUBJECT_IDS.filter((s) => catalogSubjects.includes(s) && !stage.includes(s) && !whole.includes(s) && !notTaught(board).includes(s));
  return [...stage, ...extra];
}

// C503: a subject the model named that this class does not list is taught as the nearest one the class has, never
// refused: Science and EVS are one family (with Physics, Chemistry, Biology), Social Science another (with EVS, History,
// Geography, Civics, Economics). The tab the child is in wins inside a family, and is the answer when the class has
// none of the family (Classes 1 and 2 have no EVS: a curious question is taught in the open subject). null: nothing near.
const FAMILIES: readonly (readonly Subject[])[] = [
  ['science', 'evs', 'physics', 'chemistry', 'biology', 'biotechnology', 'physical_science'],
  ['social_science', 'evs', 'history', 'geography', 'political_science', 'economics', 'psychology', 'sociology'],
];
export function nearSubject(named: Subject, ofClass: readonly Subject[], tab?: string | null): Subject | null {
  if (ofClass.includes(named)) return named;
  let inFamily = false;
  for (const family of FAMILIES) {
    if (!family.includes(named)) continue;
    inFamily = true;
    const here = family.filter((s) => ofClass.includes(s));
    if (here.length > 0) return here.find((s) => s === tab) ?? here[0];
  }
  // Only a Science or Social Science question falls back to the open tab; Accountancy in Class 5 is still another subject.
  return inFamily ? (ofClass.find((s) => s === tab) ?? null) : null;
}
