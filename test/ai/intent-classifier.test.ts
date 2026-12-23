import { describe, expect, it } from 'vitest';
import { classifyIntent, isShaped, planOf, INTENTS, type Intent } from '@/lib/ai/teaching/intent';

// Prompt v22: what a question asks for, read without a model. English, Hindi in Devanagari and Hindi in Roman letters.
// Made-up questions only.

const turns = (...t: [('child' | 'tutor'), string][]) => ({ turns: t.map(([role, text]) => ({ role, text })) });

const CASES: [string, string, Intent, string?][] = [
  // explain: a concept to unfold, and the safe default
  ['en', 'What is photosynthesis?', 'explain'],
  ['en', 'Explain the water cycle', 'explain'],
  ['en', 'Tell me about the Mughal empire', 'explain'],
  ['en', 'Describe the structure of an atom', 'explain'],
  ['hinglish', 'fraction kya hota hai samjhao', 'explain'],
  ['hinglish', 'photosynthesis kya hai', 'explain'],
  ['hi', 'प्रकाश संश्लेषण क्या है', 'explain'],
  ['hi', 'लोकतंत्र के बारे में समझाओ', 'explain'],
  ['en', 'I like learning about the solar system and the planets in it very much', 'explain'],
  // fact: short fact or definition
  ['en', 'What is the capital of Rajasthan?', 'fact'],
  ['en', 'Who wrote the national anthem?', 'fact'],
  ['en', 'When did India become independent?', 'fact'],
  ['en', 'Where is the Thar desert?', 'fact'],
  ['en', 'Define a noun', 'fact'],
  ['en', 'Full form of CBSE', 'fact'],
  ['en', 'How many sides does a hexagon have?', 'fact'],
  ['en', 'Chlorophyll', 'fact'],
  ['hinglish', 'noun ka matlab', 'fact'],
  ['hinglish', 'bharat ki rajdhani kya hai', 'fact'],
  ['hinglish', 'kaun tha pehla prime minister', 'fact'],
  ['hi', 'भारत की राजधानी क्या है?', 'fact'],
  ['hi', 'कब हुआ था स्वतंत्रता संग्राम', 'fact'],
  ['hi', 'संज्ञा की परिभाषा', 'fact'],
  // why_how: a cause or a process
  ['en', 'Why do the seasons change?', 'why_how'],
  ['en', 'How does rain form?', 'why_how'],
  ['en', 'Explain how a plant makes food', 'why_how'],
  ['en', 'What is the difference between weather and climate?', 'why_how'],
  ['hinglish', 'din aur raat kyun hote hain', 'why_how'],
  ['hinglish', 'bijli kaise banti hai', 'why_how'],
  ['hi', 'पौधे अपना भोजन कैसे बनाते हैं?', 'why_how'],
  ['hi', 'आसमान नीला क्यों होता है', 'why_how'],
  // problem: a sum or a numerical
  ['en', 'A car goes 60 km in 2 hours. How far does it go in 5 hours?', 'problem', 'mathematics'],
  ['en', 'Find the area of a rectangle 8 cm by 5 cm', 'problem', 'mathematics'],
  ['en', 'Solve 3x + 5 = 20', 'problem', 'mathematics'],
  ['hinglish', 'ek rectangle ki lambai 8 cm aur chaudai 5 cm hai, uska area find karo', 'problem', 'mathematics'],
  ['hi', 'रीता के पास 25 आम हैं और 18 और मिले। कुल कितने आम हुए? find the total', 'problem', 'mathematics'],
  ['hinglish', 'ek rectangle ki lambai 8 cm aur chaudai 5 cm hai, uska area batao', 'problem', 'mathematics'],
  ['hi', 'एक आयत की लंबाई 8 सेमी और चौड़ाई 5 सेमी है, क्षेत्रफल निकालो', 'problem', 'mathematics'],
  // homework: the answer to the child's own question
  ['en', 'Solve my homework: find the perimeter of a square of side 9 cm', 'homework', 'mathematics'],
  ['en', 'Just give me the answer', 'homework'],
  ['en', 'Answer this question please', 'homework'],
  ['en', 'What is the answer to this worksheet question', 'homework'],
  ['hinglish', 'iska answer batao', 'homework'],
  ['hinglish', 'mera homework solve kar do', 'homework'],
  ['hinglish', 'answer bata do', 'homework'],
  ['hi', 'इसका उत्तर बताओ', 'homework'],
  ['hi', 'होमवर्क का जवाब चाहिए', 'homework'],
];

describe('classifyIntent', () => {
  it.each(CASES)('reads %s: "%s" as %s', (_lang, text, intent, subject) => {
    expect(classifyIntent(text, { subject: subject ?? null }).intent).toBe(intent);
  });

  it('has at least thirty cases across the three languages', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(30);
    for (const l of ['en', 'hinglish', 'hi']) expect(CASES.filter((c) => c[0] === l).length).toBeGreaterThanOrEqual(8);
    for (const i of INTENTS) expect(CASES.some((c) => c[2] === i)).toBe(true);
  });

  it('is unsure of an empty or long text and then explains', () => {
    expect(classifyIntent('', {}).intent).toBe('explain');
    expect(classifyIntent('   ', {}).intent).toBe('explain');
    expect(classifyIntent('tell me everything '.repeat(30), {}).intent).toBe('explain');
  });

  it('reads only the child\'s own words, not the chapter or the files that go with them', () => {
    expect(classifyIntent('What is the capital of Bihar? (asked while reading: Rivers of India)', {}).intent).toBe('fact');
    expect(classifyIntent('Why is the sky blue?\n\nThe student attached files. What they say:\nthe sum 4 + 5, find the total', {}).intent).toBe('why_how');
  });

  it('a homework ask is a hint the first time and brings every step when asked again in the chat', () => {
    expect(classifyIntent('iska answer batao', { memory: null })).toEqual({ intent: 'homework', again: false });
    expect(classifyIntent('iska answer batao', { memory: turns() })).toEqual({ intent: 'homework', again: false });
    const chat = turns(['child', 'iska answer batao: 8 + 5'], ['tutor', 'A hint: start with 8.']);
    expect(classifyIntent('iska answer batao', { memory: chat })).toEqual({ intent: 'homework', again: true });
    expect(classifyIntent('Give me the answer', { memory: chat })).toEqual({ intent: 'homework', again: true });
  });

  it('a sum with no number to find is not a problem, and a homework ask wins over a sum', () => {
    expect(classifyIntent('Why is 1/2 the same as 2/4?', { subject: 'mathematics' }).intent).toBe('why_how');
    expect(classifyIntent('Solve my homework: 12 + 30, find the total', { subject: 'mathematics' }).intent).toBe('homework');
  });

  it('gives each intent its own plan, with no block outside the plan checker', () => {
    expect(planOf('explain')).toEqual({ depth: 'medium', questionType: 'concept' });
    expect(planOf('fact').depth).toBe('short');
    expect(planOf('why_how').questionType).toBe('process');
    expect(planOf('problem').questionType).toBe('problem');
    expect(planOf('homework').depth).toBe('short');
  });

  it('is shaped for every intent but explain', () => {
    expect(isShaped(null)).toBe(false);
    expect(isShaped({ intent: 'explain', again: false })).toBe(false);
    for (const i of INTENTS.filter((x) => x !== 'explain')) expect(isShaped({ intent: i, again: false })).toBe(true);
  });
});
