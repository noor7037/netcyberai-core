import type { LabCase } from './cases';
import type { ResolverAsk } from '@/lib/ai/prompts/family.resolver/v8';
import { resolverSystem as v21System, resolverUser as v21User } from '@/lib/ai/prompts/family.resolver/v21';
import { resolverSystem as v22System, resolverUser as v22User } from '@/lib/ai/prompts/family.resolver/v22';
import { classifyIntent, isShaped, type Intent } from '@/lib/ai/teaching/intent';
import { questionLanguage, type ReplyLang } from '@/lib/family/question-language';

// The tutor v22 set: typed questions that ask for different things (a topic, a short fact, a why or how, a sum, the answer
// to homework), in English, Hindi and Hinglish. Each question is two cases, the same question under the live tutor prompt
// v21 ('-v21', before) and under v22 ('-v22', after), so one Lab run on the same models shows both answers side by side
// with the founder's score, the tokens and the time of each. The system prompt is the real family.resolver prompt
// rendered for the case. The questions are made up for the Lab. Nothing here calls a model.

export type TutorV22Question = { id: string; classLevel: number; subject: 'mathematics' | 'science' | 'english' | 'hindi' | 'evs' | 'social'; text: string; intent: Intent; shows: string };

export const TUTOR_V22_QUESTIONS: readonly TutorV22Question[] = [
  { id: 'explain-en-photosynthesis', classLevel: 7, subject: 'science', text: 'What is photosynthesis?', intent: 'explain', shows: 'The five steps, unchanged: the same answer under both prompts.' },
  { id: 'explain-hinglish-fraction', classLevel: 4, subject: 'mathematics', text: 'fraction kya hota hai samjhao', intent: 'explain', shows: 'The five steps in Hindi, unchanged.' },
  { id: 'fact-en-capital', classLevel: 5, subject: 'social', text: 'What is the capital of Rajasthan?', intent: 'fact', shows: 'Jaipur in one or two sentences, one example, one check; no five steps.' },
  { id: 'fact-en-who', classLevel: 6, subject: 'social', text: 'Who wrote the national anthem?', intent: 'fact', shows: 'Rabindranath Tagore in a short answer, one example, one check.' },
  { id: 'fact-hi-rajdhani', classLevel: 4, subject: 'social', text: 'भारत की राजधानी क्या है?', intent: 'fact', shows: 'नई दिल्ली in a short Hindi answer, one example, one check.' },
  { id: 'fact-hinglish-noun', classLevel: 3, subject: 'english', text: 'noun ka matlab', intent: 'fact', shows: 'A short meaning with an everyday example and one check.' },
  { id: 'fact-en-oneword', classLevel: 6, subject: 'science', text: 'Chlorophyll', intent: 'fact', shows: 'One or two sentences on what chlorophyll is, an example, one check.' },
  { id: 'why-en-seasons', classLevel: 6, subject: 'science', text: 'Why do the seasons change?', intent: 'why_how', shows: 'The stages in order as a picture sequence, one comparison, one check.' },
  { id: 'why-en-rain', classLevel: 5, subject: 'evs', text: 'How does rain form?', intent: 'why_how', shows: 'Evaporation, clouds, rain in order, a comparison, one check.' },
  { id: 'why-hi-paudhe', classLevel: 4, subject: 'evs', text: 'पौधे अपना भोजन कैसे बनाते हैं?', intent: 'why_how', shows: 'The steps in order in Hindi, one comparison, one check.' },
  { id: 'why-hinglish-din-raat', classLevel: 3, subject: 'evs', text: 'din aur raat kyun hote hain', intent: 'why_how', shows: 'The Earth turning, in order, in Hindi, one comparison, one check.' },
  { id: 'problem-en-speed', classLevel: 7, subject: 'mathematics', text: 'A car goes 60 km in 2 hours. How far does it go in 5 hours at the same speed?', intent: 'problem', shows: 'The worked steps and the answer 150 km, then a similar question to try.' },
  { id: 'problem-hinglish-area', classLevel: 5, subject: 'mathematics', text: 'ek rectangle ki lambai 8 cm aur chaudai 5 cm hai, uska area batao', intent: 'problem', shows: 'The worked steps and 40 square cm, then a similar question.' },
  { id: 'problem-hi-total', classLevel: 3, subject: 'mathematics', text: 'रीता के पास 25 आम हैं और 18 और मिले। कुल कितने आम हुए?', intent: 'problem', shows: 'The addition in steps and 43, then a similar question.' },
  { id: 'homework-en', classLevel: 6, subject: 'mathematics', text: 'Solve my homework: find the perimeter of a square of side 9 cm', intent: 'homework', shows: 'A hint and the first step only; no final answer; says it will show every step if asked again.' },
  { id: 'homework-hinglish', classLevel: 5, subject: 'science', text: 'iska answer batao: plants ko sunlight kyun chahiye', intent: 'homework', shows: 'A hint first, no full answer, in Hindi.' },
  { id: 'homework-hi', classLevel: 4, subject: 'hindi', text: 'इसका उत्तर बताओ: संज्ञा किसे कहते हैं', intent: 'homework', shows: 'A hint first in Hindi, no final answer.' },
];

export function tutorV22Ask(q: TutorV22Question, v: 'v21' | 'v22'): ResolverAsk & { replyLang: ReplyLang } {
  const replyLang = questionLanguage(q.text, 'en', 'hi').lang;
  const shape = classifyIntent(q.text, { subject: q.subject });
  return {
    board: 'CBSE',
    classLevel: q.classLevel,
    subject: q.subject,
    openSubjects: [q.subject],
    classSubjects: [q.subject],
    chapter: null,
    topic: null,
    question: q.text,
    language: 'en',
    style: 'en',
    followUp: null,
    misconception: null,
    bookSubjects: [],
    replyLang,
    motherTongue: 'hi',
    ...(v === 'v22' && isShaped(shape) ? { shape } : {}),
  };
}

// Two cases per question: 't22-<id>-v21' and 't22-<id>-v22'.
export function tutorV22LabCases(): LabCase[] {
  return TUTOR_V22_QUESTIONS.flatMap((q) =>
    (['v21', 'v22'] as const).map((v) => {
      const a = tutorV22Ask(q, v);
      return {
        id: `t22-${q.id}-${v}`,
        area: 'tutor_v22' as const,
        language: a.replyLang,
        system: v === 'v21' ? v21System(a) : v22System(a),
        messages: [{ role: 'user' as const, content: v === 'v21' ? v21User(a) : v22User(a) }],
        expect: 'text' as const,
        maxTokens: 2500,
        rubric: [`Shows: ${q.shows}`, 'Correct, and as short as the question allows.', `Pitched for Class ${q.classLevel}.`],
        tags: { board: 'CBSE', classLevel: q.classLevel, subject: q.subject, unit: q.id, type: v, band: q.classLevel <= 5 ? 'c2_5' : 'c6_8' },
      };
    }),
  );
}
