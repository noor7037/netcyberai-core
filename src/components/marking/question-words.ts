import { QUESTION_KINDS } from '@/lib/contracts/marking';
import type { MessageKey } from '@/lib/i18n';
import type { QuestionForm } from '@/lib/marking/question-form';
import { firstProblem } from '@/lib/marking/question-form';
import { errorWords, type Reply, type T } from './parts';

// The words the two question screens share (the full editor, and "Check copies"): a question's kinds, and which field of
// which question is wrong, as this screen or the server found it.

export const KIND_KEYS: Record<(typeof QUESTION_KINDS)[number], MessageKey> = {
  objective: 'mk.kind.objective',
  short: 'mk.kind.short',
  long: 'mk.kind.long',
  numerical: 'mk.kind.numerical',
  diagram: 'mk.kind.diagram',
};
export const FIELD_KEYS: Record<string, MessageKey> = {
  label: 'mk.field.label',
  component: 'mk.field.component',
  maxMarks: 'mk.field.maxMarks',
  choiceGroup: 'mk.field.choiceGroup',
  unitId: 'mk.field.unitId',
  kind: 'mk.field.kind',
  prompt: 'mk.field.prompt',
  answerKey: 'mk.field.answerKey',
  steps: 'mk.field.steps',
  twice: 'mk.field.twice',
  question: 'mk.field.question',
  options: 'pp.field.options',
  correct: 'pp.field.correct',
  section: 'pp.field.section',
  difficulty: 'pp.field.difficulty',
};

export type QuestionNote = { ok: boolean; text: string; at?: number };

// The first mistake in the rows as typed, in words; null when they may be sent.
export function formsNote(t: T, forms: readonly QuestionForm[], parts: readonly string[], counts: Readonly<Record<string, string>>): QuestionNote | null {
  const wrong = firstProblem(forms, parts, counts);
  if (!wrong) return null;
  const where = wrong.at >= 0 ? t('mk.err.question_n', { n: wrong.at + 1 }) : '';
  const what = wrong.field === 'too_many' ? t('mk.err.too_many') : wrong.field === 'group_count' ? t('mk.err.group_count') : t(FIELD_KEYS[wrong.field] ?? 'mk.field.question');
  return { ok: false, text: `${where} ${what}`.trim(), at: wrong.at >= 0 ? wrong.at : undefined };
}

// The server's refusal of the rows, in words.
export function refusedNote(t: T, r: Reply): QuestionNote {
  const at = typeof r.body?.at === 'number' ? r.body.at : undefined;
  const field = typeof r.body?.field === 'string' ? r.body.field : '';
  const where = at !== undefined ? t('mk.err.question_n', { n: at + 1 }) : '';
  const what = r.body?.code === 'question' && field && FIELD_KEYS[field] ? t(FIELD_KEYS[field]) : errorWords(t, r);
  return { ok: false, text: `${where} ${what}`.trim(), at };
}
