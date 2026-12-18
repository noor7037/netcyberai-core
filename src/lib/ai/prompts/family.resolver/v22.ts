// Prompt v22 of the family.resolver profile: v21 with the answer shaped by what the child asked. Opt-in by name; v21 stays live
// and its output does not change. A tapped topic or chapter, a concept to explain and any question the classifier is unsure
// of keep v21's five steps exactly. The other four intents (src/lib/ai/teaching/intent.ts) get a shorter shape built only of
// blocks the phone already draws: the explanation, one picture sequence or visual, and one check.
//   fact       a short answer, one everyday example, one check question
//   why_how    the stages in order as a picture sequence, one simple comparison, one check question
//   problem    the worked steps, then one similar question to try
//   homework   a hint first; every step only when the child asks again
// The server (resolver.ts) reads the same intent, so it does not ask for the five-step block and skips the planning call.

import { resolverSystem as v21System, resolverUser as v21User, elaborationLang, type ResolverAsk } from './v21';
import { LANGUAGE_NAMES } from './v17';
import { defaultPlan } from '@/lib/ai/teaching/plan-shape';
import { planOf, type Intent } from '@/lib/ai/teaching/intent';

export const RESOLVER_PROMPT_VERSION = 'v22';
export type { ResolverAsk };

const SHAPE_HEAD = 'THE SHAPE OF THIS ANSWER FOLLOWS THE QUESTION. It is NOT the five-step framework: do not write definition, three levels, real life, try it and future steps. Use only the blocks named above. ';

export const FACT_LINE =
  `${SHAPE_HEAD}The student asked a short fact or a definition. In the "explanation" block give the answer first, in one or two plain sentences, then ONE everyday example from the student's own world in a sentence or two. Then ONE "check": a single question that tests the fact. Nothing more: no steps, no levels, no padding.`;

export const WHY_HOW_LINE =
  `${SHAPE_HEAD}The student asked why or how, or about a process. In the "explanation" block give a short title, the answer in one sentence, then the stages in the order they happen, each one short sentence, and ONE simple comparison with something the student knows ("it is like ..."). The one visual is those same stages drawn in order as a picture sequence (a steps block, or the timeline the plan names). Then ONE "check" question about the order or the reason. No levels, no future line.`;

export const PROBLEM_LINE =
  `${SHAPE_HEAD}The student gave a sum or a numerical. Do not teach the topic first. Work it in steps in order, each step one small operation with its reason, then the final answer with its unit. Then ONE "check": a similar question with different numbers for the student to try, whose choices include the right answer.`;

export const HOMEWORK_HINT_LINE =
  `${SHAPE_HEAD}The student asked for the answer to their own homework or worksheet question. Do NOT give the final answer and do not solve it. In the "explanation" block say in one warm sentence that you will help them find it, name the one idea the question uses, and give only the first step, as a hint. End the explanation by telling them that if they ask again you will show every step. Then ONE "check": a question about the next step, never the final answer.`;

export const HOMEWORK_AGAIN_LINE =
  `${SHAPE_HEAD}The student asked again for the answer to their homework or worksheet question, so now show every step. In the "explanation" block work the question step by step in order, each step with its reason, then state the final answer. Then ONE "check": a similar question with different numbers for the student to try.`;

export const intentLine = (intent: Intent, again: boolean): string | null => {
  switch (intent) {
    case 'fact':
      return FACT_LINE;
    case 'why_how':
      return WHY_HOW_LINE;
    case 'problem':
      return PROBLEM_LINE;
    case 'homework':
      return again ? HOMEWORK_AGAIN_LINE : HOMEWORK_HINT_LINE;
    default:
      return null;
  }
};

const languageLine = (a: ResolverAsk): string => {
  const lang = elaborationLang(a);
  return `Answer in the language of the question; Hindi written in Roman letters and Hinglish are Hindi, so write them in Devanagari, with English only for key school words.${lang && LANGUAGE_NAMES[lang] ? ` The answer language here is ${LANGUAGE_NAMES[lang]}.` : ''}`;
};

export const resolverSystem = (a: ResolverAsk): string => {
  const shape = a.shape;
  const intent = shape?.intent as Intent | undefined;
  const line = intent ? intentLine(intent, shape?.again === true) : null;
  // The five steps (and every case that is not a plain typed question) are v21, unchanged.
  if (!line || !a.question || a.sketch === true) return v21System(a);
  const keep = a.plan && a.plan.blocks[0] !== 'elaboration' ? a.plan : null;
  const { depth, questionType } = planOf(intent as Intent);
  const plan = keep ?? defaultPlan({ classLevel: a.classLevel, subject: a.subject, lang: a.language === 'hi' ? 'hi' : 'en', visualFirst: true, oneBoard: true }, depth, questionType);
  const base = v21System({ ...a, plan });
  const extra = `${line}\n${languageLine(a)}`;
  const at = base.indexOf('\nRules: ');
  return at < 0 ? `${base}\n${extra}` : `${base.slice(0, at)}\n${extra}${base.slice(at)}`;
};

export const resolverUser = v21User;
