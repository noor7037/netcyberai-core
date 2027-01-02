// Maths tutoring (§8, 18 Nov 2026; order changed 19 Nov: the concept first, then the solution): a sum is SOLVED. A Class 3 child asked the thief-and-policeman sum and got a
// story, a wrong simulation and videos, with no working. For a maths question with quantities to find, the answer now
// opens with one worked_example block in its solution form (Given, To find, each step with its reason, the final answer,
// a quick check), then the "Did you understand?" quick replies; the elaboration, pictures, a simulation and videos may
// follow, never instead of it, and a simulation or video that is not about the sum is left out.
// Everything here is deterministic: the request line (the live prompt may still prefer the elaboration), the order, and
// the attachment guards. No model, no network.

const DIGITS = /[0-9०-९]+(?:[.,][0-9०-९]+)?/g;
// What a word problem asks for (English and Hindi), or a sum written out.
const FIND_CUE =
  /\b(how\s+(many|much|long|far|fast|old)|after\s+how|find|calculate|work\s+out|solve|evaluate|simplify|what\s+is\s+the\s+(total|sum|difference|product|value|speed|distance|time|area|perimeter|cost|price|profit|loss|average)|total\s+(distance|cost|time)|when\s+(will|do|does|would)|where\s+(will|do|does|would)|at\s+what\s+(time|speed|distance)|catch(es)?\s+(up|the)|overtake|meet)\b|कितन|ज्ञात|हल\s*कर|निकाल|गणना|कब\s|कहाँ|पकड़|मिलेंग|मिलेगा/i;
export const EXPRESSION = /[0-9०-९]\s*[-+×x*/÷^=]\s*[0-9०-९]/;

// A sum: a mathematics question with a number and something to find (or a sum written out), or, in any subject, a word
// problem with two quantities and something to find.
export function isMathsSum(subject: string | null | undefined, text: string): boolean {
  const t = text.slice(0, 2000);
  const numbers = (t.match(DIGITS) ?? []).length;
  // A "why is 1/2 the same as 2/4" is a concept to explain, not a sum to solve, unless it also asks to find something.
  const concept = /^\s*(why|how\s+does|how\s+do\s+we\s+know|explain|क्यों|समझा)/i.test(t);
  const asks = FIND_CUE.test(t) || (EXPRESSION.test(t) && !concept);
  if (subject === 'mathematics') return numbers >= 1 && asks;
  return numbers >= 2 && FIND_CUE.test(t);
}

// The request line added to the live prompt's system text for a sum (before its closing rules), in code, so the
// solution is asked for whatever the prompt version in Control says. The founder's copy for Control:
// docs/family-app/prompts/MATHS_SOLVE_ADDENDUM.md.
export const MATHS_SOLVE_LINE =
  'THIS QUESTION IS A MATHS SUM: SOLVE IT FIRST. Before any other block (after the subject line), write ONE JSON line, the solution, of this shape: ' +
  '{"type":"worked_example","problem":"the sum in one or two short lines","given":["each fact given, with its unit"],"find":["each quantity asked for"],' +
  '"steps":[{"text":"what this step does","why":"why we do it","expression":"plain arithmetic, for example 100 + 110 + 120","result":"its value"}],' +
  '"table":{"columns":["what changes","first amount","second amount"],"rows":[["1","its value","its value"]]},' +
  '"answer":"the final answer to EVERY part asked, with units","check":{"text":"a quick check that the answer is right","expression":"plain arithmetic","result":"its value"}}. ' +
  'Every expression is numbers with + - × ÷ ( ) only, and its result is exactly right: one wrong step drops the whole solution. ' +
  'Give 2 to 8 steps a child of this class can follow. Use "table" (optional, at most 12 rows) when a quantity changes step by step, such as a speed that grows each minute. ' +
  'When two things are asked, the answer gives both. The check shows the answer works (for example, the answer put back into the sum gives the numbers it started with). ' +
  'Only after the solution line, write the rest of the answer; its numbers agree with the solution, and a story or picture never replaces the working.';

// 19 Nov 2026 (founder): "You replaced the explanation with a bare solution. WRONG." A sum under the Elaboration Framework
// is taught first and solved second, in this order: the elaboration line (the CONCEPT the sum uses, with pictures, a
// simulation and videos that fit THIS sum's topic), then the solution line, Mathwise style. The quick replies under the
// solution ask "Samajh aaya? Ya dobara alag tareeke se samjhaun?".
export const MATHS_TEACH_THEN_SOLVE_LINE =
  'THIS QUESTION IS A SUM: TEACH THE CONCEPT, THEN SOLVE IT. After the subject line write TWO JSON lines, in this order. ' +
  'FIRST the elaboration line described above, teaching the CONCEPT this sum uses (for a sum about area: area; ' +
  'for a sum about percentages: percentages), with its examples, pictures, 3D terms and checks about THIS sum\'s topic only. It does not solve this sum. ' +
  'THEN the solution line, Mathwise style, of this shape: ' +
  '{"type":"worked_example","problem":"the sum in one or two short lines","given":["each fact given, with its unit"],"find":["each quantity asked for"],' +
  '"steps":[{"text":"what this step does","why":"why we do it","expression":"plain arithmetic, for example 100 + 110 + 120","result":"its value"}],' +
  '"table":{"columns":["what changes","first amount","second amount"],"rows":[["1","its value","its value"]]},' +
  '"answer":"the final answer to EVERY part asked, with units, stated clearly","check":{"text":"a quick check that the answer is right","expression":"plain arithmetic","result":"its value"}}. ' +
  'Each step is ONE small operation a child of this class can follow (numbered micro-steps, 3 to 10 of them); every expression is numbers with + - × ÷ ( ) only and its result is exactly right: one wrong step drops the whole solution. ' +
  'Use "table" (at most 12 rows) as the labelled figure of the working whenever a quantity changes step by step or two things are compared side by side. ' +
  'When two things are asked, the answer gives both. The two lines agree on every number. ' +
  'The solution line solves the sum in the student\'s message and no other, never one from earlier in the chat.';

export function withMathsSolve(system: string, solve: boolean, elaborate = false): string {
  if (!solve) return system;
  let base = system;
  let line = MATHS_SOLVE_LINE;
  if (elaborate) {
    // The elaboration's own "ONE line only" gives way to the two lines this sum needs.
    base = base.replace('(every field required, ONE line only)', '(every field required)');
    line = MATHS_TEACH_THEN_SOLVE_LINE;
  }
  const at = base.indexOf('\nRules: ');
  return at < 0 ? `${base}\n${line}` : `${base.slice(0, at)}\n${line}${base.slice(at)}`;
}

// ---- attachment guards ----------------------------------------------------------------------------------------------

// Words that say nothing about what a sum is about.
const GENERIC = new Set([
  'introduction', 'intro', 'basics', 'basic', 'explained', 'explain', 'explanation', 'lesson', 'class', 'grade', 'maths', 'math',
  'mathematics', 'problem', 'problems', 'question', 'questions', 'word', 'solve', 'solving', 'solved', 'example', 'examples',
  'video', 'learn', 'learning', 'easy', 'tutorial', 'part', 'chapter', 'total', 'each', 'with', 'from', 'that', 'this', 'what',
  'will', 'after', 'have', 'they', 'their', 'your', 'into', 'about', 'every', 'many', 'much', 'find', 'lab', 'simulation', 'game',
  'kids', 'children', 'concept', 'concepts', 'trick', 'tricks', 'tips', 'full', 'hindi', 'english',
]);
const contentWords = (s: string): string[] =>
  (s.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []).filter((x) => x.length >= 4 && !GENERIC.has(x));
const same = (a: string, b: string): boolean => a === b || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5));

// A simulation or video whose title shares a real word with the sum (an area model under a speed-and-distance sum shares none).
export function fitsSum(title: string, question: string): boolean {
  const asked = contentWords(question);
  return contentWords(title).some((t) => asked.some((q) => same(t, q)));
}

// The numbers a text states, in our digits: "१०" and "10.0" are both 10. `joined`: "1,50,000" is one number, not three.
export function numbersIn(text: string, joined = true): Set<number> {
  const plain = text.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
  return new Set(((joined ? plain.replace(/(\d),(?=\d{2,3}(?!\d))/g, (_, digit: string) => digit) : plain).match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
}
// Both readings of a comma: "(1,20)" is two numbers, "1,200" is one.
const anyNumberOf = (a: string, b: string): boolean => {
  const theirs = new Set([...numbersIn(b), ...numbersIn(b, false)]);
  return [...numbersIn(a), ...numbersIn(a, false)].some((n) => theirs.has(n));
};

// Two texts that each state two numbers or more and have none in common are two different sums, whatever words they share.
export const otherNumbers = (a: string, b: string): boolean => numbersIn(a).size >= 2 && numbersIn(b).size >= 2 && !anyNumberOf(a, b);

// A request for a new sum like the one before ("Give me a similar one"): its numbers are meant to be different.
export const asksAnother = (text: string): boolean =>
  /\b(similar|another|one\s+more|more\s+(sums?|questions?|examples?|practice)|like\s+(this|that|it)|aisa\s+hi|aise\s+hi|ek\s+aur)\b|ऐसा\s*ही|ऐसे\s*ही|इसके\s*जैस|एक\s*और/i.test(text);

// C725: whether a solution solves the sum the child asked. On 2 January a question about f(x) = 2x + 3 was given the working
// of a sum from the same chat weeks earlier. A solution restates its problem, so it shares a real word with the question,
// or, when it is written in another language, more than half the numbers of the one that states fewer.
export function solvesAsked(b: { problem: string; given?: readonly string[] }, asked: string): boolean {
  const stated = [b.problem, ...(b.given ?? [])].join(' ');
  if (otherNumbers(stated, asked)) return false;
  if (fitsSum(stated, asked)) return true;
  const mine = numbersIn(stated);
  const theirs = numbersIn(asked);
  return [...mine].filter((n) => theirs.has(n)).length * 2 > Math.min(mine.size, theirs.size);
}

// A video made for another class: a grade, class or year far from the child's, or an exam course above the child's class.
export function gradeFits(title: string, classLevel: number): boolean {
  if (classLevel < 9 && /\b(gcse|igcse|a[\s-]?level|sat|jee|neet|ks[34]|key\s+stage\s+[34])\b/i.test(title)) return false;
  for (const m of title.matchAll(/\b(?:grade|class|year|std|standard)\s*(\d{1,2})\b/gi)) if (Math.abs(Number(m[1]) - classLevel) > 1) return false;
  return true;
}

// ---- order ----------------------------------------------------------------------------------------------------------

// 19 Nov 2026 (founder): the concept first, then the solution. An answer with an elaboration and a worked example shows
// the elaboration, then the worked example straight after it, then the rest (the videos keep their own place, last,
// wherever the caller puts them). Any other answer keeps its order.
export function conceptThenSolution<B extends { type: string }>(list: readonly B[]): B[] {
  const at = list.findIndex((b) => b.type === 'elaboration');
  const solved = list.filter((b) => b.type === 'worked_example');
  if (at < 0 || solved.length === 0) return [...list];
  const rest = list.filter((b) => b.type !== 'worked_example' && b.type !== 'elaboration');
  return [list[at], ...solved, ...rest];
}

// ---- the quick replies under a solution ---------------------------------------------------------------------------

export const SOLVE_REPLIES = ['yes', 'differently', 'simpler', 'similar'] as const;
export type SolveReply = (typeof SOLVE_REPLIES)[number];
// The question each button sends into the same chat: the sum itself goes with it (cut to fit a tutor question).
export const SOLVE_PROBLEM_MAX = 300;
export const replyProblem = (problem: string): string => (problem.length > SOLVE_PROBLEM_MAX ? `${problem.slice(0, SOLVE_PROBLEM_MAX - 1).trimEnd()}…` : problem);
