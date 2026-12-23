import { checkBlock, type Block } from './blocks';
import { bookPassages } from './book-search';
import { evaluateEquation } from './arithmetic-check';
import { readLearningMemory } from './learning-memory';
import { TOOL_NAMES, type ToolName } from './live-relay-core';

// The live tutor's tools (docs/54 §3, C656). Every input is the model's and is checked as one; every answer is data,
// small, and only about this child's own board, class and subject.

// The teaching blocks a live voice may draw: plain structured data our own renderer draws. No photographs, videos,
// links, quizzes or drawings from text.
export const LIVE_BOARD_TYPES: readonly string[] = ['key_points', 'worked_example', 'table', 'steps', 'timeline', 'diagram', 'mind_map', 'number_line', 'fraction_model'];
const BOARD_JSON_MAX = 4000;

export function boardBlock(args: Record<string, unknown>): Block | null {
  const text = args.block;
  if (typeof text !== 'string' || text.length > BOARD_JSON_MAX) return null;
  try {
    const raw = JSON.parse(text) as { type?: unknown } | null;
    if (!raw || typeof raw.type !== 'string' || !LIVE_BOARD_TYPES.includes(raw.type)) return null;
    return checkBlock(raw);
  } catch {
    return null;
  }
}

export function checkMaths(args: Record<string, unknown>) {
  const line = typeof args.equation === 'string' ? args.equation.slice(0, 200) : '';
  const e = line ? evaluateEquation(line) : null;
  return e ? { checked: true, right: e.right, correct_value: e.expected, stated: e.stated } : { checked: false, note: 'This could not be checked. Say you are not certain rather than confirming it.' };
}

// The learning memory (docs/54 §4 layer one, C655): the note for this child and subject, read in the family's own session
// (row security keeps it to the account, and on a child's phone to that child). A call about no subject has none.
export async function memoryFor(db: Parameters<typeof readLearningMemory>[0], childId: string, subject: string): Promise<string | null> {
  return subject === 'general' ? null : readLearningMemory(db, childId, subject);
}

export type ToolScope = { childId: string; classLevel: number; board: string; language: 'en' | 'hi'; subject: string; schoolBooks: string[] };

export const isToolName = (v: unknown): v is ToolName => typeof v === 'string' && (TOOL_NAMES as readonly string[]).includes(v);

export async function searchBook(args: Record<string, unknown>, s: ToolScope) {
  const query = typeof args.query === 'string' ? args.query.slice(0, 200) : '';
  const found = query ? await bookPassages({ question: query, classLevel: s.classLevel, board: s.board, subject: s.subject, lang: s.language, subjects: [s.subject], schoolBooks: s.schoolBooks }) : [];
  return found.length ? { passages: found.slice(0, 3).map((p) => ({ title: p.title.slice(0, 200), text: p.text.slice(0, 1100) })) } : { passages: [], note: 'Nothing in their book matches. Say so if they ask what the book says.' };
}
