// The eight areas a parent or a child sees (C660). Each is a set of the course's fifteen topic strands, so the parent's
// choice still lives in family.tech_settings.strands_off and nothing in the database changes.

import { STRAND_IDS } from './strands';
import type { Localized } from './types';

export type AreaId = 'computer' | 'coding' | 'ai' | 'internet' | 'safety' | 'data' | 'robots' | 'create';

export type Area = { id: AreaId; strands: readonly string[]; name: Localized; line: Localized };

export const AREAS: readonly Area[] = [
  { id: 'computer', strands: ['hw', 'os'], name: { en: 'Computers', hinglish: 'Computer', hi: 'कंप्यूटर' }, line: { en: 'What is inside, and how to use one with confidence', hinglish: 'Andar kya hai, aur use bharose se kaise chalayein', hi: 'अंदर क्या है, और उसे भरोसे से कैसे चलाएँ' } },
  { id: 'coding', strands: ['prog'], name: { en: 'Coding', hinglish: 'Coding', hi: 'कोडिंग' }, line: { en: 'Tell a computer what to do, from picture blocks to Python', hinglish: 'Computer ko batao kya karna hai, blocks se Python tak', hi: 'कंप्यूटर को बताओ क्या करना है, ब्लॉक से पाइथन तक' } },
  { id: 'ai', strands: ['ai'], name: { en: 'AI', hinglish: 'AI', hi: 'AI' }, line: { en: 'How machines learn, and when not to believe them', hinglish: 'Machine kaise seekhti hai, aur kab uski baat na maanein', hi: 'मशीन कैसे सीखती है, और कब उसकी बात न मानें' } },
  { id: 'internet', strands: ['web', 'net', 'cloud'], name: { en: 'Internet', hinglish: 'Internet', hi: 'इंटरनेट' }, line: { en: 'How messages, videos and websites reach a phone', hinglish: 'Message, video aur website phone tak kaise pahunchte hain', hi: 'मैसेज, वीडियो और वेबसाइट फ़ोन तक कैसे पहुँचते हैं' } },
  { id: 'safety', strands: ['cyber', 'cit'], name: { en: 'Online safety', hinglish: 'Online safety', hi: 'ऑनलाइन सुरक्षा' }, line: { en: 'Spot a scam, keep secrets safe, be kind online', hinglish: 'Scam pakdo, secrets safe rakho, online achhe bano', hi: 'ठगी पकड़ो, राज़ सुरक्षित रखो, ऑनलाइन अच्छे बनो' } },
  { id: 'data', strands: ['data', 'ds'], name: { en: 'Data', hinglish: 'Data', hi: 'डेटा' }, line: { en: 'Find the story hidden in numbers', hinglish: 'Numbers mein chhupi kahani dhoondho', hi: 'आँकड़ों में छिपी कहानी ढूँढो' } },
  { id: 'robots', strands: ['elec', 'robo'], name: { en: 'Robots and circuits', hinglish: 'Robot aur circuit', hi: 'रोबोट और सर्किट' }, line: { en: 'Bulbs, sensors and robots, all on the screen', hinglish: 'Bulb, sensor aur robot, sab screen par', hi: 'बल्ब, सेंसर और रोबोट, सब स्क्रीन पर' } },
  { id: 'create', strands: ['sw', 'career'], name: { en: 'Create and careers', hinglish: 'Banao aur careers', hi: 'बनाओ और करियर' }, line: { en: 'Make something of your own, and meet the jobs behind it', hinglish: 'Khud kuch banao, aur uske peeche ki jobs jaano', hi: 'खुद कुछ बनाओ, और उसके पीछे के काम जानो' } },
];

const AREA_OF = new Map(AREAS.flatMap((area) => area.strands.map((strand) => [strand, area.id] as const)));

export function areaOfStrand(strand: string): AreaId {
  return AREA_OF.get(strand) ?? 'computer';
}

export function areaById(id: unknown): Area | null {
  return AREAS.find((area) => area.id === id) ?? null;
}

// The areas still on: an area counts while any of its strands is on (a choice saved strand by strand before C660).
export function areasOn(strandsOff: readonly string[]): AreaId[] {
  return AREAS.filter((area) => area.strands.some((strand) => !strandsOff.includes(strand))).map((area) => area.id);
}

// What to store for a choice of areas. None chosen, or all of them, is "everything".
export function strandsOffFor(chosen: readonly AreaId[]): string[] {
  if (!chosen.length || chosen.length >= AREAS.length) return [];
  const on = new Set(AREAS.filter((area) => chosen.includes(area.id)).flatMap((area) => area.strands));
  return STRAND_IDS.filter((strand) => !on.has(strand)).sort();
}

// A tap on one card. From "everything", the first tap means only that area; after that a tap adds or removes one, and
// removing the last goes back to everything.
export function toggleArea(chosen: readonly AreaId[], id: AreaId): AreaId[] {
  if (!chosen.length || chosen.length >= AREAS.length) return [id];
  const next = chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id];
  return next.length >= AREAS.length ? [] : next;
}
