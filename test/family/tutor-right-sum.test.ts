// C725 (2 Jan 2027, found on the live tutor): "If f: R to R is given by f(x) = 2x + 3 … find its inverse" was answered with
// the working of a thief-and-policeman sum the same chat had held for six weeks, and nothing was on screen for 28 seconds.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openingScanner } from '@/lib/family/blocks';
import { followUpFrame, ownQuestion, teachingMove } from '@/lib/family/maths-moves';
import { asksAnother, MATHS_SOLVE_LINE, MATHS_TEACH_THEN_SOLVE_LINE, numbersIn, solvesAsked } from '@/lib/family/maths-solve';
import { generate, type ResolverEvent } from '@/lib/family/resolver';
import { WORKED_MARK } from '@/lib/family/tutor-shape';

const THIEF =
  "A thief runs away from a police station at a constant speed of 100 m/min. After 1 minute, a policeman sets off in chase of the thief. The policeman's initial speed is 100 m/min, and he increases his speed by 10 m/min every minute. When does he catch the thief?";
const SOLVED = `${WORKED_MARK}Problem: thief 100 m/min, policeman 1 minute later | Given: the speeds | Step 1: lead 100 × 1 = 100 m | Answer: 6 minutes, 600 m each`;
const chat = { summary: null, turns: [{ role: 'child' as const, text: THIEF }, { role: 'tutor' as const, text: SOLVED }] };
const INVERSE = 'If f: R to R is given by f(x) = 2x + 3, show that f is one-one and onto, and find its inverse.';
const frame = (q: string) => followUpFrame(q, chat, teachingMove(q, chat));

const thiefSolution = {
  type: 'worked_example' as const,
  problem: 'A thief runs at 100 m/min. 1 minute later a policeman chases him at 100 m/min, 10 m/min faster every minute.',
  given: ['Thief: 100 m every minute', 'Policeman: 10 m/min faster each minute'],
  find: ['When he catches the thief'],
  steps: [{ text: 'The thief is ahead.', expression: '100 × 1', result: '100' }],
  answer: '5 minutes',
};
const inverseSolution = {
  type: 'worked_example' as const,
  problem: 'f(x) = 2x + 3. Show f is one-one and onto, and find the inverse.',
  given: ['f(x) = 2x + 3'],
  find: ['The inverse of f'],
  steps: [{ text: 'Check with x = 1.', expression: '2 × 1 + 3', result: '5' }],
  answer: 'The inverse is (y − 3) ÷ 2',
};

describe('a new question is not put under the sum the chat was on', () => {
  it('the live question, and other whole questions, go out on their own', () => {
    for (const q of [
      INVERSE,
      'Ravi has 12 apples. He gives 5 to Meena. How many are left?',
      'A shop sells 5 pens for 40 rupees. What is the cost of 8 pens?',
      'A car covers 60 km in 2 hours. What is its speed?',
      'एक दुकानदार ने 250 रुपये में 5 किलो चावल बेचे, 1 किलो का दाम ज्ञात करो',
      'Solve 2x + 3 = 7',
      '24 ÷ 8 = ?',
      'Ek dukaan me 5 kg aam 200 rupaye ke hain, 1 kg ka daam nikalo',
    ])
      expect(frame(q), q).toBe('');
  });

  it('a reply, a change to the sum and a question about it still carry it', () => {
    for (const q of [
      'why 6 minutes?',
      'why is 100 × 1 = 100?',
      'please explain the second step of the solution slowly',
      'give me another sum like it to try on my own',
      'samajh nahi aaya',
      'pura samjhao',
      'what if the policeman starts 5 minutes later?',
      'and how far has he run after 3 minutes?',
      'how did you get the answer of this sum in step 1?',
      'how far does he run in the first 4 minutes?',
      'us sawal me 100 kyun liya aur 110 kyun nahi?',
      'इस सवाल में 100 क्यों लिया, 110 क्यों नहीं लिया?',
    ])
      expect(frame(q), q).toContain('policeman');
  });

  it('a chat left overnight is not told to a short new question, and is for a follow-up', () => {
    expect(ownQuestion('What is a prime number?', chat)).toBe(false);
    expect(ownQuestion('What is a prime number?', chat, true)).toBe(true);
    for (const q of ['why 6 minutes?', 'samajh nahi aaya', 'can you explain more?', 'aur kyun?', 'explain the second step', 'दूसरा चरण समझ में आ सके', 'is the policeman faster?']) expect(ownQuestion(q, chat, true), q).toBe(false);
    expect(ownQuestion('What is a prime number?', { summary: null, turns: [] }, true)).toBe(false);
  });
});

describe('a solution is shown only under the sum it solves', () => {
  it('reads the numbers of a text in both scripts and with Indian commas', () => {
    expect([...numbersIn('₹1,50,000 at १०% for 2.5 years')]).toEqual([150000, 10, 2.5]);
    expect([...numbersIn('(1,20)', false)]).toEqual([1, 20]);
  });

  it('tells the asked sum from another one, whatever language the solution is in', () => {
    expect(solvesAsked(thiefSolution, INVERSE)).toBe(false);
    expect(solvesAsked(inverseSolution, INVERSE)).toBe(true);
    expect(solvesAsked(thiefSolution, THIEF)).toBe(true);
    // Another sum about speed: the word is shared, the numbers are not.
    expect(solvesAsked(thiefSolution, 'A car covers 60 km in 2 hours. What is its speed?')).toBe(false);
    expect(solvesAsked({ problem: '5 किलो चावल का दाम 250 रुपये है। 1 किलो का दाम?' }, '5 kg of rice costs 250 rupees. Find the cost of 1 kg.')).toBe(true);
    expect(solvesAsked({ problem: '24 ÷ 6' }, '24 ÷ 6 = ?')).toBe(true);
    expect(solvesAsked({ problem: 'Interest on ₹150000 at 10%' }, 'Find the interest on 1,50,000 rupees at 10% for a year')).toBe(true);
  });

  it('a request for a similar sum is not held to the old numbers', () => {
    for (const q of [`Give me a similar sum to try myself, like this one: ${THIEF}`, `मुझे ऐसा ही एक सवाल दीजिए: ${THIEF}`, 'one more sum please']) expect(asksAnother(q), q).toBe(true);
    for (const q of [INVERSE, THIEF, '24 ÷ 6 = ?']) expect(asksAnother(q), q).toBe(false);
    expect(readFileSync('src/lib/family/resolver.ts', 'utf8')).toContain('!followUp && question && !asksAnother(question) ? { sum: question }');
  });

  it('the prompt asks for the sum in the message, with no story of its own in the table', () => {
    for (const line of [MATHS_SOLVE_LINE, MATHS_TEACH_THEN_SOLVE_LINE]) expect(line).not.toMatch(/thief|policeman|catch/i);
    expect(MATHS_TEACH_THEN_SOLVE_LINE).toContain("solves the sum in the student's message and no other");
  });
});

const elaboration = {
  type: 'elaboration',
  term: 'Inverse of a function',
  icon: '🔁',
  definition: { text: 'An inverse, {{name}}, "undoes" a function: it takes the answer back to the number you began with.', say: 'An inverse undoes a function.' },
  levels: { basic: 'It goes back.', intermediate: 'Swap the input and the output.', advanced: 'Only a one-one and onto function has one.', say: 'It goes back.' },
  real_life: { text: 'Locking and unlocking a door.', say: 'Locking and unlocking a door.' },
  try_it: { question: 'What undoes adding 3?', right: 'Taking away 3.', hint: 'Go back.', say: 'What undoes adding 3?' },
  future: { text: 'You will use it in coding.', say: 'You will use it in coding.' },
  checks: [{ question: 'What undoes doubling?', options: ['Halving', 'Adding'], answer: 0, right: 'Yes.', hint: 'Go back.' }],
};

async function answer(lines: object[], o: { sum?: string; safe?: (t: { user: string; assistant?: string }) => { safe: boolean } | null; known?: string | null; split?: number } = {}) {
  const events: ResolverEvent[] = [];
  const g = await generate(
    {
      ctx: { accountId: 'a', child: { childId: 'c', firstName: 'Asha', classLevel: 12, board: 'CBSE', language: 'en', style: 'en', stateCode: 'IN-DL', freeSubject: 'mathematics' }, childFirstNames: ['Asha'], parentEmail: '', day: '2027-01-02', refusalWords: (k: string) => k },
      line: null,
      known: o.known === undefined ? 'mathematics' : o.known,
      open: ['mathematics'],
      classSubjects: ['mathematics'],
      cacheable: false,
      promptVersion: 'v21',
      elaborate: true,
      solve: true,
      ...(o.sum ? { sum: o.sum } : {}),
      diagrams: [],
      text: {
        send: async (onDelta?: (t: string) => void) => {
          const all = lines.map((l) => `${JSON.stringify(l)}\n`).join('');
          const n = o.split ?? 7;
          for (let i = 0; i < all.length; i += n) onDelta?.(all.slice(i, i + n));
          return { result: { ok: true, text: '', tokensIn: 1, tokensOut: 1, provider: 'p', model: 'm' }, record: async () => undefined };
        },
      },
      moderation: { check: async (t: { user: string; assistant?: string }) => (o.safe ? o.safe(t) : { safe: true }), record: async () => undefined },
      asked: INVERSE,
      question: INVERSE,
      plan: null,
      teach: null,
    } as never,
    (e) => events.push(e),
  );
  return { g, events, kinds: events.map((e) => (e.t === 'block' ? e.block.type : e.t)) };
}

describe('the answer', () => {
  it('never shows the other sum, and says the solution is missing', async () => {
    const wrong = await answer([elaboration, thiefSolution], { sum: INVERSE });
    expect(wrong.g.kept.map((b) => b.type)).toEqual(['elaboration']);
    expect(wrong.g.rejected).toEqual(['worked_example']);
    const right = await answer([elaboration, thiefSolution, inverseSolution], { sum: INVERSE });
    expect(right.g.kept.map((b) => b.type)).toEqual(['elaboration', 'worked_example']);
    expect(JSON.stringify(right.g.kept)).not.toContain('thief');
    // A reply about the sum already in the chat has no sum of its own to hold the solution to.
    expect((await answer([elaboration, thiefSolution])).g.kept).toHaveLength(2);
  });

  it('gives its first sentence before the block is whole, once, with the name kept as the token the phone fills', async () => {
    const { kinds, events } = await answer([elaboration]);
    expect(kinds).toEqual(['opening', 'meta', 'elaboration']);
    const first = events[0] as { text: string };
    expect(first.text).toContain('"undoes" a function');
    expect(first.text).not.toMatch(/\{\{name\}\}|Asha/);
    // Waits for the subject the answer names.
    expect((await answer([{ type: 'subject', subject: 'mathematics' }, elaboration], { known: null })).kinds).toEqual(['opening', 'meta', 'elaboration']);
  });

  it('keeps the first sentence back when it is not passed by the safety check', async () => {
    const opening = (t: { assistant?: string }) => t.assistant?.startsWith('An inverse') && !t.assistant.includes('door');
    expect((await answer([elaboration], { safe: (t) => (opening(t) ? null : { safe: true }) })).kinds).toEqual(['meta', 'elaboration']);
    expect((await answer([elaboration], { safe: (t) => ({ safe: !opening(t) }) })).kinds).toEqual(['meta', 'elaboration']);
  });

  it('the scanner gives the sentence only from the five-step block, and only once', () => {
    const scan = openingScanner();
    const text = JSON.stringify(elaboration);
    expect([...text].map((c) => scan(c)).filter(Boolean)).toHaveLength(1);
    expect(openingScanner()(JSON.stringify({ type: 'key_points', definition: { text: 'No.' } }))).toBeNull();
    const long = openingScanner();
    expect(long('x'.repeat(6001))).toBeNull();
    expect(long(text)).toBeNull();
  });

  it('is drawn by the answer screen until a block comes, and a rested chat is not told to a new question', () => {
    const view = readFileSync('src/components/family/UnderstandView.tsx', 'utf8');
    expect(view).toContain("e.t === 'opening'");
    expect(view).toContain('opening && shown.length === 0');
    expect(readFileSync('src/app/api/family/understand/route.ts', 'utf8')).toContain('chat.rested && ownQuestion(input.text, chat.memory, true)');
  });
});
