// What a child's question asks for, read without a model (prompt v22). The answer's shape follows the question: a topic is
// explained in the five steps, a short fact is answered shortly, a why or how is told in order, a sum is solved, and a
// request for the answer to homework gets a hint first. English, Hindi in Devanagari, and Hindi in Roman letters.
// Deterministic and pure: no database, no network. When unsure the intent is `explain`, the five steps of older prompts.

import { isMathsSum } from '@/lib/family/maths-solve';
import type { Depth, QuestionType } from './plan-shape';

export const INTENTS = ['explain', 'fact', 'why_how', 'problem', 'homework'] as const;
export type Intent = (typeof INTENTS)[number];

// `again`: a homework request in a chat where the child already asked for a homework answer, so the full steps follow.
export type AnswerShape = { intent: Intent; again: boolean };

type Memory = { turns: readonly { role: 'child' | 'tutor'; text: string }[] } | null | undefined;

// Word edges that also work for Devanagari, where the usual word boundary does not.
const edge = (body: string): RegExp => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${body})(?![\\p{L}\\p{M}\\p{N}])`, 'iu');

const HOMEWORK = edge(
  [
    '(?:answer|solve|do|finish|complete|write)\\s+(?:this|my|the|our)\\s+(?:homework|hw|worksheet|assignment|question|sum)',
    '(?:mera|meri|mere|hamara)\\s+(?:homework|hw|worksheet)\\s+(?:solve|kar|kardo|kar\\s*do|karwa)',
    'homework\\s+(?:answer|solution|solve|kar\\s*do|kardo|karwa|ka\\s+answer|ka\\s+jawab)',
    '(?:give|tell|show)\\s+(?:me\\s+)?(?:the\\s+)?answer',
    'just\\s+(?:the\\s+)?answer',
    'answer\\s+(?:this|to\\s+this)',
    '(?:what\\s+is|what\\s*s|whats)\\s+the\\s+answer\\s+(?:to|of|for)\\s+(?:this|my|the)',
    '(?:iska|iske|iski|isk[ae]|is\\s*ka|is\\s*sawal\\s*ka|sawal\\s*ka|question\\s*ka)\\s+(?:answer|jawab|jawaab|uttar)',
    '(?:answer|jawab|jawaab|uttar)\\s+(?:batao|bata\\s*do|bataiye|do|likh\\s*do|chahiye)',
    '(?:worksheet|homework|hw)\\s+(?:solve|kar|kardo|kar\\s*do)',
    '(?:होमवर्क|वर्कशीट)\\s+(?:का\\s+)?(?:उत्तर|जवाब|हल|कर\\s*दो|करो)',
    '(?:इसका|इसके|इस\\s+सवाल\\s+का)\\s+(?:उत्तर|जवाब)',
    '(?:उत्तर|जवाब)\\s+(?:बताओ|बताइए|बता\\s+दो|दो|लिखो|चाहिए)',
  ].join('|'),
);

// A fact asked by its own words: not a concept to unfold.
const FACT_NOUN = edge(
  [
    'capital\\s+of',
    'full\\s+form',
    'meaning\\s+of',
    'opposite\\s+of',
    'plural\\s+of',
    'synonym',
    'antonym',
    'national\\s+(?:animal|bird|flower|anthem|song|symbol|fruit|tree)',
    'founder\\s+of',
    'author\\s+of',
    'inventor\\s+of',
    'define',
    'definition\\s+of',
    'how\\s+(?:many|much|old|long|far|tall|big|fast)',
    'rajdhani',
    'ka\\s+(?:matlab|arth)',
    'ka\\s+full\\s+form',
    'kitn[aei]',
    'राजधानी',
    'का\\s+(?:मतलब|अर्थ)',
    'का\\s+पूरा\\s+नाम',
    'कितन[ाेी]',
    'परिभाषा',
  ].join('|'),
);
const FACT_START = /^\s*(?:please\s+|pls\s+)?(?:who|when|where|which|whom|whose|kaun|kon|kab|kahan|kahaan|kis|kisne|kiska|kiski|कौन|कब|कहाँ|कहां|किस|किसने|किसका|किसकी)(?![\p{L}\p{M}])/iu;

const WHY_HOW = edge(
  [
    'why',
    'how',
    'kyun',
    'kyu',
    'kyon',
    'kaise',
    'kaisa',
    'kaisi',
    'kese',
    'process\\s+of',
    'steps?\\s+(?:of|to|for)',
    'working\\s+of',
    'procedure',
    'difference\\s+between',
    'kya\\s+antar',
    'क्यों',
    'क्यूँ',
    'कैसे',
    'कैसा',
    'कैसी',
    'प्रक्रिया',
    'अंतर',
  ].join('|'),
);

const EXPLAIN = edge(
  [
    'explain',
    'describe',
    'teach\\s+me',
    'tell\\s+me\\s+about',
    'what\\s+(?:is|are|was|were)',
    'what\\s*s',
    'samjh?a+(?:o|iye|ie|na|do)?',
    'samajh?a+(?:o|iye|ie|na|do)?',
    'kya\\s+(?:hai|hota|hote|hoti|hain|he)',
    'समझाओ',
    'समझाइए',
    'समझा\\s+दो',
    'क्या\\s+(?:है|होता|होते|होती|हैं)',
    'के\\s+बारे\\s+में',
  ].join('|'),
);

// A sum asked in Roman-letter Hindi or Hindi: two numbers and a word that asks for a value, which isMathsSum's English cues miss.
const ASKS_VALUE = edge('batao|bata\\s*do|bataiye|nikalo|nikaalo|nikaliye|hal\\s*karo|gyat\\s*karo|kitn[aei]|बताओ|बताइए|निकालो|निकालिए|हल\\s*करो|ज्ञात\\s*करो|कितन[ाेी]');
const numbersIn = (t: string): number => (t.match(/[0-9०-९]+/g) ?? []).length;

const LONG = 220;
const SHORT_WORDS = 3;
const wordCount = (t: string): number => (t.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).length;

// The question text without the closing "(asked while reading: ...)" the server may add.
const own = (text: string): string => text.replace(/\s*\(asked while reading:[\s\S]*$/i, '').replace(/\n\nThe student attached files\.[\s\S]*$/, '').trim();

const askedHomeworkBefore = (memory: Memory): boolean => !!memory && memory.turns.some((m) => m.role === 'child' && HOMEWORK.test(m.text));

export function classifyIntent(text: string, ctx: { subject?: string | null; memory?: Memory } = {}): AnswerShape {
  const t = own(text).slice(0, 2000);
  const done = (intent: Intent, again = false): AnswerShape => ({ intent, again });
  if (t.length === 0) return done('explain');
  // The child asks for the answer to their own homework: a hint first; the same ask again in the chat brings every step.
  if (HOMEWORK.test(t) && t.length <= LONG * 2) return done('homework', askedHomeworkBefore(ctx.memory));
  if (isMathsSum(ctx.subject ?? null, t) || (numbersIn(t) >= 2 && ASKS_VALUE.test(t))) return done('problem');
  if (t.length > LONG) return done('explain');
  if (WHY_HOW.test(t) && !FACT_NOUN.test(t)) return done('why_how');
  if (FACT_NOUN.test(t) || FACT_START.test(t)) return done('fact');
  if (EXPLAIN.test(t)) return done('explain');
  // A bare word or a very short phrase with no cue: a fact, answered shortly.
  if (wordCount(t) <= SHORT_WORDS) return done('fact');
  return done('explain');
}

// The plan the answer of each intent is written to: how deep, and the question type the plan's visuals follow. Blocks come
// from plan-shape.ts only, so the phone draws nothing new.
export function planOf(intent: Intent): { depth: Depth; questionType: QuestionType } {
  switch (intent) {
    case 'fact':
      return { depth: 'short', questionType: 'definition' };
    case 'why_how':
      return { depth: 'medium', questionType: 'process' };
    case 'problem':
      return { depth: 'medium', questionType: 'problem' };
    case 'homework':
      return { depth: 'short', questionType: 'problem' };
    default:
      return { depth: 'medium', questionType: 'concept' };
  }
}

// An intent that is not the five steps: its answer is the plan's own blocks (the explanation, one visual, a check).
export const isShaped = (s: AnswerShape | null | undefined): s is AnswerShape => !!s && s.intent !== 'explain';
